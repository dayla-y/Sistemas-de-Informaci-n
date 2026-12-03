import { pool } from '../config/db.js';

const normalize = (s) => (s || '').trim().toLowerCase();

export const PickupModel = {
  // === Restricciones de acercamiento ===
  async listRestrainingOrders(childId, { activeOnly = true } = {}) {
    const where = ['child_id = ?'];
    const params = [childId];
    if (activeOnly) where.push('is_active = 1');
    const [rows] = await pool.query(
      `SELECT * FROM restraining_orders
       WHERE ${where.join(' AND ')}
       ORDER BY valid_from DESC`,
      params
    );
    return rows;
  },

  async createRestrainingOrder({
    child_id, restricted_person_name, restricted_person_id,
    relationship, order_number, order_issued_by, order_date,
    valid_from, valid_to, notes, created_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO restraining_orders
        (child_id, restricted_person_name, restricted_person_id,
         relationship, order_number, order_issued_by, order_date,
         valid_from, valid_to, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, restricted_person_name, restricted_person_id || null,
       relationship || null, order_number, order_issued_by, order_date,
       valid_from, valid_to || null, notes || null, created_by]
    );
    return { id: r.insertId };
  },

  async deactivateRestrainingOrder(id, childId) {
    await pool.query(
      'UPDATE restraining_orders SET is_active = 0 WHERE id = ? AND child_id = ?',
      [id, childId]
    );
  },

  /** ¿Hay restricción activa para esta persona (por nombre o ID)? */
  async findRestrainingOrderForPerson(childId, { name, idNumber }, atDate = new Date()) {
    const [rows] = await pool.query(
      `SELECT * FROM restraining_orders
       WHERE child_id = ? AND is_active = 1
         AND valid_from <= ?
         AND (valid_to IS NULL OR valid_to >= ?)`,
      [childId, atDate, atDate]
    );
    const targetName = normalize(name);
    const targetId = normalize(idNumber);
    for (const r of rows) {
      const sameName = targetName && normalize(r.restricted_person_name) === targetName;
      const sameId = targetId && r.restricted_person_id &&
                     normalize(r.restricted_person_id) === targetId;
      if (sameName || sameId) return r;
    }
    return null;
  },

  // === Validación de personas autorizadas ===
  /**
   * Valida si una persona puede recoger al menor.
   * Devuelve { allowed, reason, authorizedPerson, restrainingOrder, checkin }
   */
  async validatePickup({ childId, personName, personIdNumber, token }) {
    const conn = await pool.getConnection();
    try {
      // 1) ¿El niño está dentro?
      const [[checkin]] = await conn.query(
        `SELECT id, checked_in_at FROM checkins
         WHERE child_id = ? AND checked_out_at IS NULL
         ORDER BY checked_in_at DESC LIMIT 1`,
        [childId]
      );
      if (!checkin) {
        return {
          allowed: false,
          reason: 'El menor no está dentro de la guardería',
          result: 'rechazado_no_esta_dentro',
        };
      }

      // 2) ¿Hay restricción activa para esta persona?
      const ro = await this.findRestrainingOrderForPerson(
        childId,
        { name: personName, idNumber: personIdNumber }
      );
      if (ro) {
        return {
          allowed: false,
          reason: `Restricción de acercamiento activa (orden ${ro.order_number})`,
          result: 'rechazado_restriccion',
          restrainingOrder: ro,
          checkin,
        };
      }

      // 3) ¿Está en la lista de autorizados?
      const [authorized] = await conn.query(
        `SELECT * FROM authorized_persons
         WHERE child_id = ? AND active = 1`,
        [childId]
      );

      const targetName = normalize(personName);
      const targetId = normalize(personIdNumber);

      // Coincidencia por nombre o por id_number
      let match = null;
      for (const a of authorized) {
        const sameName = targetName && normalize(a.full_name) === targetName;
        const sameId = targetId && a.id_number && normalize(a.id_number) === targetId;
        if (sameName || sameId) { match = a; break; }
      }

      if (!match) {
        return {
          allowed: false,
          reason: 'La persona no está autorizada para recoger a este menor',
          result: 'rechazado_no_autorizado',
          checkin,
        };
      }

      return {
        allowed: true,
        reason: null,
        result: 'autorizado',
        authorizedPerson: match,
        checkin,
      };
    } finally {
      conn.release();
    }
  },

  // === Log de intentos ===
  async logAttempt({
    child_id, checkin_id, method, token,
    person_name, person_id_number,
    result, reason,
    matched_authorized_person_id,
    matched_restraining_order_id,
    created_by,
  }) {
    const [r] = await pool.query(
      `INSERT INTO pickup_attempts
        (child_id, checkin_id, method, token,
         person_name, person_id_number,
         result, reason,
         matched_authorized_person_id,
         matched_restraining_order_id,
         created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [child_id, checkin_id || null, method, token || null,
       person_name || null, person_id_number || null,
       result, reason || null,
       matched_authorized_person_id || null,
       matched_restraining_order_id || null,
       created_by || null]
    );
    return { id: r.insertId };
  },

  async listAttempts(childId, { from, to } = {}) {
    const where = ['child_id = ?'];
    const params = [childId];
    if (from) { where.push('created_at >= ?'); params.push(from); }
    if (to)   { where.push('created_at <= ?'); params.push(to); }
    const [rows] = await pool.query(
      `SELECT * FROM pickup_attempts
       WHERE ${where.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    );
    return rows;
  },
};