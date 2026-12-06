import { pool } from '../config/db.js';

export const StaffActivityReportModel = {
  async build({ from, to, userId, role }) {
    let userFilter = '';
    const params = [from, to];

    if (userId) { userFilter += ' AND u.id = ?'; params.push(userId); }
    if (role)   { userFilter += ' AND u.role = ?'; params.push(role); }

    const query = `
      SELECT * FROM (
        SELECT 
          c.checked_in_at AS created_at, 
          'Check-in' AS action_type, 
          u.name AS user_name, 
          u.role AS user_role,
          CONCAT('Entrada de ', ch.first_name, ' ', ch.last_name) AS description
        FROM checkins c
        JOIN users u ON u.id = c.checked_in_by
        JOIN children ch ON ch.id = c.child_id
        WHERE DATE(c.checked_in_at) BETWEEN ? AND ? ${userFilter}

        UNION ALL

        SELECT 
          a.created_at, 
          'Asistencia', 
          u.name, 
          u.role,
          CONCAT('Asistencia: ', a.status, ' (', ch.first_name, ')')
        FROM attendance a
        JOIN users u ON u.id = a.registered_by
        JOIN children ch ON ch.id = a.child_id
        WHERE DATE(a.created_at) BETWEEN ? AND ? ${userFilter}

        UNION ALL

        SELECT 
          mr.registered_at, 
          'Alimentación', 
          u.name, 
          u.role,
          CONCAT('Comida: ', IF(mr.ate, 'Comió', 'No comió'), ' (', ch.first_name, ')')
        FROM meal_records mr
        JOIN users u ON u.id = mr.registered_by
        JOIN children ch ON ch.id = mr.child_id
        WHERE DATE(mr.registered_at) BETWEEN ? AND ? ${userFilter}
      ) AS logs
      ORDER BY created_at DESC
    `;

    const allParams = [...params, ...params, ...params];

    const [rows] = await pool.query(query, allParams);
    return { actions: rows };
  }
};