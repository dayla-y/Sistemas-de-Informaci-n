import { pool } from '../config/db.js';

export const CheckoutModel = {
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

  async authorizeCheckout({
    childId, pickedUpBy, pickedUpByIdNumber, checkedOutByUserId,
    isAuthorized, notes,
    pickupMethod = 'manual',
    pickupToken = null,
    pickupAuthorized = true,
    pickupAuthorizedPersonId = null,
  }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [[inside]] = await conn.query(
        `SELECT id, checked_in_at FROM checkins
         WHERE child_id = ? AND checked_out_at IS NULL
         ORDER BY checked_in_at DESC LIMIT 1
         FOR UPDATE`,
        [childId]
      );
      if (!inside) throw Object.assign(new Error('El menor no está dentro'), { status: 409 });
      if (!isAuthorized) throw Object.assign(new Error('No autorizado'), { status: 403 });

      await conn.query(
        `UPDATE checkins
         SET checked_out_at = NOW(), 
             checked_out_by = ?, 
             picked_up_by = ?, 
             pickup_method = ?,
             pickup_token = ?,
             pickup_authorized = ?,
             pickup_authorized_person_id = ?,
             notes = COALESCE(notes, ?)
         WHERE id = ?`,
        [
          checkedOutByUserId, pickedUpBy, 
          pickupMethod, pickupToken, pickupAuthorized ? 1 : 0, pickupAuthorizedPersonId,
          notes || null, inside.id
        ]
      );
      
      const checkinDate = new Date(inside.checked_in_at);
      const date = checkinDate.toISOString().slice(0, 10);
      
      const [r] = await conn.query(
        `INSERT INTO daily_summary_pdfs
          (child_id, checkin_id, summary_date, status, requested_by)
        VALUES (?, ?, ?, 'pendiente', ?)
        ON DUPLICATE KEY UPDATE 
          status = 'pendiente', 
          requested_by = VALUES(requested_by)`,
        [childId, inside.id, date, checkedOutByUserId]
      );

      let pdfId = r.insertId;
      if (pdfId === 0) {
        const [[existing]] = await conn.query(
          'SELECT id FROM daily_summary_pdfs WHERE checkin_id = ?',
          [inside.id]
        );
        pdfId = existing.id;
      }
      
      await conn.commit();
      return { checkinId: inside.id, childId, date, pdfId: pdfId };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  },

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
      ORDER BY d.generated_at DESC
    `;
    const [rows] = await pool.query(sql, params);
    return rows;
  },
};