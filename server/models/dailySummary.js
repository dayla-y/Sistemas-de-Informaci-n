import { pool } from '../config/db.js';

export const DailySummaryModel = {
  async forParent(childId, date) {
    const [checkinRows] = await pool.query(
      `SELECT id, checked_in_at, checked_out_at 
       FROM checkins 
       WHERE child_id = ? AND DATE(checked_in_at) = ?
       ORDER BY checked_in_at DESC LIMIT 1`,
      [childId, date]
    );
    
    if (!checkinRows.length) return null; 
    const checkin = checkinRows[0];

    const [child] = await pool.query(
      'SELECT id, first_name, last_name, birth_date FROM children WHERE id = ?',
      [childId]
    );

    const [attendance] = await pool.query(
      `SELECT status FROM attendance WHERE child_id = ? AND attendance_date = ? LIMIT 1`,
      [childId, date]
    );

    // 2. Buscamos las comidas usando el rango de tiempo del check-in
    // (Así evitamos el error de las zonas horarias)
    const [meals] = await pool.query(
      `SELECT ms.meal_name, mr.ate, mr.ate_full, mr.asked_extra, mr.extra_served
       FROM meal_records mr
       JOIN meal_schedules ms ON ms.id = mr.meal_schedule_id
       WHERE mr.child_id = ? AND mr.meal_date = ?
       ORDER BY ms.start_time`,
      [childId, date]
    );

    // 3. Buscamos las actividades registradas hoy para este niño
    const [activities] = await pool.query(
      `SELECT a.title, at.name AS type_name, ap.participated
       FROM activity_participation ap
       JOIN activities a ON a.id = ap.activity_id
       JOIN activity_types at ON at.id = a.activity_type_id
       WHERE ap.child_id = ? AND DATE(ap.registered_at) = ?
       ORDER BY a.start_time`,
      [childId, date]
    );

    // 4. Buscamos los medicamentos
    const [doses] = await pool.query(
      `SELECT md.scheduled_time, md.status, m.name AS medication_name
       FROM medication_doses md
       JOIN medications m ON m.id = md.medication_id
       WHERE md.child_id = ? AND md.dose_date = ?
       ORDER BY md.scheduled_time`,
      [childId, date]
    );

    // 5. Buscamos incidentes
    const [incidents] = await pool.query(
      `SELECT incident_type, severity, description 
       FROM incidents 
       WHERE child_id = ? AND DATE(created_at) = ?`,
      [childId, date]
    );

    return {
      child: child[0],
      date,
      sections: {
        attendance: attendance[0] || { status: 'Sin registro' },
        checkin: checkin,
        meals,
        activities,
        doses,
        incidents
      },
    };
  },
};