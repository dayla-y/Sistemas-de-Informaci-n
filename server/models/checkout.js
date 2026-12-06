import { pool } from '../config/db.js';

export const CheckoutModel = {
  /** ¿El menor está actualmente dentro de la guardería? */
  async isInside(childId) {
    const [rows] = await pool.query(
      `SELECT id, checked_in_at, checked_out_at
       FROM checkins
       WHERE child_id = ? AND checked_out_at IS NULL
       ORDER BY checked_in_at DESC LIMIT 1`,
      [childId]
    );
    return rows[0] || null;
  },

  /**
   * Registra la salida de forma atómica.
   * - Verifica que el menor esté dentro.
   * - Verifica que quien recoge esté autorizado (o sea tutor).
   * - Marca checked_out_at.
   * - Crea el registro de snapshot del PDF (status = 'pending').
   * Devuelve { checkinId, childId, date, pdfId }.
   */
  async authorizeCheckout({
    childId, pickedUpBy, pickedUpByIdNumber, checkedOutByUserId,
    isAuthorized, notes,
  }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // 1) Debe estar dentro
      const [[inside]] = await conn.query(
        `SELECT id, checked_in_at FROM checkins
         WHERE child_id = ? AND checked_out_at IS NULL
         ORDER BY checked_in_at DESC LIMIT 1
         FOR UPDATE`,
        [childId]
      );
      if (!inside) {
        throw Object.assign(new Error('El menor no está dentro de la guardería'), { status: 409 });
      }

      // 2) Quien recoge debe estar autorizado
      if (!isAuthorized) {
        throw Object.assign(new Error('La persona que recoge no está autorizada'), { status: 403 });
      }

      // 3) Marcar salida
      await conn.query(
        `UPDATE checkins
         SET checked_out_at = NOW(), checked_out_by = ?, picked_up_by = ?,
             pickup_method = ?, pickup_token = ?, pickup_authorized = ?,
             pickup_authorized_person_id = ?, notes = COALESCE(notes, ?)
         WHERE id = ?`,
        [checkedOutByUserId, pickedUpBy, pickupMethod || 'manual',
         pickupToken || null, pickupAuthorized ? 1 : 0,
         pickupAuthorizedPersonId || null, notes || null, inside.id]
      );
      const fechaMexico = new Intl.DateTimeFormat('en-CA', { 
        timeZone: 'America/Mexico_City' 
      }).format(new Date());
      
      const [r] = await conn.query(
        `INSERT INTO daily_summary_pdfs
          (child_id, checkin_id, summary_date, status, requested_by)
        VALUES (?, ?, ?, 'pendiente', ?)
        ON DUPLICATE KEY UPDATE status = 'pendiente'`,
        [childId, inside.id, fechaMexico, checkedOutByUserId]
      );

      let pdfId = r.insertId;
      if (pdfId === 0) {
        const [[existing]] = await conn.query(
          'SELECT id FROM daily_summary_pdfs WHERE checkin_id = ?', [inside.id]
        );
        pdfId = existing.id;
      }
      
      await conn.commit();
      return { checkinId: inside.id, childId, date: fechaMexico, pdfId };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  },

  /** Marca el PDF como generado (con ruta en disco) o fallido. */
  async markPdfGenerated(pdfId, { filePath, fileSize }) {
    await pool.query(
      `UPDATE daily_summary_pdfs
       SET status = 'generado', file_path = ?, file_size = ?, generated_at = NOW()
       WHERE id = ?`,
      [filePath, fileSize || null, pdfId]
    );
  },

  async markPdfFailed(pdfId, errorMessage) {
    await pool.query(
      `UPDATE daily_summary_pdfs
       SET status = 'fallido', error_message = ?
       WHERE id = ?`,
      [errorMessage, pdfId]
    );
  },

  /** Busca el PDF de un niño para una fecha (el último generado). */
  async findPdf(childId, date) {
    const [rows] = await pool.query(
      `SELECT * FROM daily_summary_pdfs
       WHERE child_id = ? AND summary_date = ? AND status = 'generado'
       ORDER BY generated_at DESC LIMIT 1`,
      [childId, date]
    );
    return rows[0] || null;
  },
  
    async listPdfs({ from, to, childId }) {
    const where = ["d.status = 'generado'"]; 
    const params = [];
    
    if (from) { where.push('DATE_FORMAT(d.summary_date, "%Y-%m-%d") >= ?'); params.push(from); }
    if (to) { where.push('DATE_FORMAT(d.summary_date, "%Y-%m-%d") <= ?'); params.push(to); }
    if (childId) { where.push('d.child_id = ?'); params.push(childId); }

    const sql = `
      SELECT d.*, ch.first_name, ch.last_name
      FROM daily_summary_pdfs d
      JOIN children ch ON ch.id = d.child_id
      WHERE ${where.join(' AND ')}
      GROUP BY d.child_id, d.summary_date  -- <-- ESTO EVITA DUPLICADOS DEL MISMO DÍA
      ORDER BY d.generated_at DESC
    `;
    const [rows] = await pool.query(sql, params);
    return rows;
  },
};