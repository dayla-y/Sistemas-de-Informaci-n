// models/staffActivityReport.js
import { pool } from '../config/db.js';

export const StaffActivityReportModel = {
  async build({ from, to, userId, role }) {
    let userFilter = '';
    const params = [from, to];

    if (userId) { userFilter += ' AND u.id = ?'; params.push(userId); }
    if (role)   { userFilter += ' AND u.role = ?'; params.push(role); }

    const query = `
      SELECT 
        c.checked_in_at AS action_date, 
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
        a.created_at AS action_date, 
        'Asistencia' AS action_type, 
        u.name AS user_name, 
        u.role AS user_role,
        CONCAT('Asistencia: ', a.status, ' (', ch.first_name, ')') AS description
      FROM attendance a
      JOIN users u ON u.id = a.registered_by
      JOIN children ch ON ch.id = a.child_id
      WHERE DATE(a.created_at) BETWEEN ? AND ? ${userFilter}

      UNION ALL

      SELECT 
        mr.registered_at AS action_date, 
        'Alimentación' AS action_type, 
        u.name AS user_name, 
        u.role AS user_role,
        CONCAT('Comida: ', IF(mr.ate, 'Comió', 'No comió'), ' (', ch.first_name, ')') AS description
      FROM meal_records mr
      JOIN users u ON u.id = mr.registered_by
      JOIN children ch ON ch.id = mr.child_id
      WHERE DATE(mr.registered_at) BETWEEN ? AND ? ${userFilter}

      ORDER BY action_date DESC
    `;

    const allParams = [...params, ...params, ...params];

    const [rows] = await pool.query(query, allParams);
    return { actions: rows };
  }
};