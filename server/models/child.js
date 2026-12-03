import { pool } from '../config/db.js';

export const ChildModel = {
  async create({ first_name, last_name, birth_date, gender, allergies, medical_notes, created_by }) {
    const [r] = await pool.query(
      `INSERT INTO children (first_name, last_name, birth_date, gender, allergies, medical_notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [first_name, last_name, birth_date, gender, allergies || null, medical_notes || null, created_by]
    );
    return { id: r.insertId };
  },

  async listAll() {
    const [rows] = await pool.query(
      `SELECT id, first_name, last_name, birth_date, gender, status
       FROM children ORDER BY last_name, first_name`
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM children WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
  },

  async update(id, fields) {
    const allowed = ['first_name', 'last_name', 'birth_date', 'gender', 'allergies', 'medical_notes'];
    const keys = Object.keys(fields).filter(k => allowed.includes(k));
    if (!keys.length) return null;
    const set = keys.map(k => `${k} = ?`).join(', ');
    const values = keys.map(k => fields[k]);
    await pool.query(`UPDATE children SET ${set} WHERE id = ?`, [...values, id]);
    return { id };
  },

  async discharge(id, reason, userId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      
      const [[child]] = await conn.query(
        "SELECT status FROM children WHERE id = ? FOR UPDATE", [id]
      );
      if (!child) throw new Error('Niño no encontrado');
      if (child.status === 'baja') throw new Error('El niño ya está dado de baja');

      await conn.query("UPDATE children SET status = 'baja' WHERE id = ?", [id]);
      await conn.query(
        'INSERT INTO child_discharges (child_id, reason, discharged_by) VALUES (?, ?, ?)',
        [id, reason, userId]
      );
      await conn.commit();
    } catch (e) { 
      await conn.rollback(); 
      throw e; 
    } finally { 
      conn.release(); 
    }
  },
  async authorizeCheckout({
    childId, pickedUpBy, pickedUpByIdNumber, checkedOutByUserId,
    isAuthorized, notes,
    pickupMethod, pickupToken, pickupAuthorized, pickupAuthorizedPersonId,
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
        [checkedOutByUserId, pickedUpBy, pickupMethod || 'manual',
        pickupToken || null, pickupAuthorized ? 1 : 0,
        pickupAuthorizedPersonId || null, notes || null, inside.id]
      );

      const date = inside.checked_in_at.toISOString().slice(0, 10);
      const [r] = await conn.query(
        `INSERT INTO daily_summary_pdfs
          (child_id, checkin_id, summary_date, status, requested_by)
        VALUES (?, ?, ?, 'pendiente', ?)`,
        [childId, inside.id, date, checkedOutByUserId]
      );

      await conn.commit();
      return { checkinId: inside.id, childId, date, pdfId: r.insertId };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  },
};