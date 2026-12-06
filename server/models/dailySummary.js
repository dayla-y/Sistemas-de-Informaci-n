import { pool } from '../config/db.js';

export const DailySummaryModel = {
  async forParent(childId, date) {
    const [child] = await pool.query(
      'SELECT id, first_name, last_name, birth_date FROM children WHERE id = ?',
      [childId]
    );
    if (!child.length) return null;

    const [
      attendance,
      checkin,
      meals,
      doses,
      medEvents,
      activities,
      nursing,
      supplies
    ] = await Promise.all([
      this._attendance(childId, date),
      this._checkin(childId, date),
      this._meals(childId, date),
      this._doses(childId, date),
      this._medEvents(childId, date),
      this._activities(childId, date),
      this._nursing(childId, date),
      this._supplies(childId)
    ]);

    const alerts = this._buildAlerts({
      attendance, checkin, meals, doses, medEvents, nursing, supplies,
    });

    return {
      child: child[0],
      date,
      alerts,
      sections: {
        attendance,
        checkin,
        meals,
        medications: { doses, events: medEvents },
        activities,
        nursing,
        supplies
      },
    };
  },

  async _attendance(childId, date) {
    const [rows] = await pool.query(
      `SELECT status, notified_in_advance, notification_method,
              checkin_at, checkout_at, minutes_late,
              report_to_authority, notes
       FROM attendance
       WHERE child_id = ? AND attendance_date = ?`,
      [childId, date]
    );
    return rows[0] || null;
  },

  async _checkin(childId, date) {
    const [rows] = await pool.query(
      `SELECT c.id, c.checked_in_at, c.checked_out_at,
              c.dropped_off_by, c.dropped_off_relationship,
              c.picked_up_by, c.has_visible_injuries, c.injuries_notes
       FROM checkins c
       WHERE c.child_id = ? AND DATE(CONVERT_TZ(c.checked_in_at, '+00:00', '-06:00')) = ?
      ORDER BY c.checked_in_at DESC LIMIT 1`,
      [childId, date]
    );
    if (!rows.length) return null;
    const checkin = rows[0];

    const [injuries] = await pool.query(
      'SELECT body_zone, injury_type, severity, description FROM checkin_injuries WHERE checkin_id = ?',
      [checkin.id]
    );
    return { ...checkin, injuries };
  },

  async _meals(childId, date) {
    const [rows] = await pool.query(
      `SELECT mr.meal_date, ms.meal_name, 
              mr.ate, mr.ate_full, mr.asked_extra, mr.extra_served,
              mr.extra_quantity, mr.notes
       FROM meal_records mr
       JOIN meal_schedules ms ON ms.id = mr.meal_schedule_id
       WHERE mr.child_id = ? AND mr.meal_date = ?
       ORDER BY ms.start_time`,
      [childId, date]
    );
    return rows;
  },

  async _doses(childId, date) {
    const [rows] = await pool.query(
      `SELECT md.scheduled_time, md.status, md.administered_at, md.notes,
              m.name AS medication_name, m.dose, m.dose_quantity, m.dose_unit
       FROM medication_doses md
       JOIN medications m ON m.id = md.medication_id
       WHERE md.child_id = ? AND md.dose_date = ?
       ORDER BY md.scheduled_time`,
      [childId, date]
    );
    return rows;
  },

  async _medEvents(childId, date) {
    const [rows] = await pool.query(
      `SELECT me.event_type, me.severity, me.description, me.created_at,
              m.name AS medication_name
       FROM medication_events me
       JOIN medication_doses md ON md.id = me.dose_id
       JOIN medications m ON m.id = md.medication_id
       WHERE me.child_id = ? AND DATE(me.created_at) = ?
       ORDER BY me.created_at`,
      [childId, date]
    );
    return rows;
  },

  async _activities(childId, date) {
    const [rows] = await pool.query(
      `SELECT a.title, at.name AS type_name, a.scheduled_date,
              ap.participated, ap.notes
      FROM activity_participation ap
      JOIN activities a ON a.id = ap.activity_id
      JOIN activity_types at ON at.id = a.activity_type_id
      WHERE ap.child_id = ? AND DATE(CONVERT_TZ(a.created_at, '+00:00', '-06:00')) = ?`,
      [childId, date]
    );
    return rows;
  },

  async _nursing(childId, date) {
    const [rows] = await pool.query(
      `SELECT symptoms, severity, status, attention_notes,
              parents_notified, parents_pickup_required, created_at
       FROM nursing_reports
       WHERE child_id = ? AND DATE(created_at) = ?
       ORDER BY created_at`,
      [childId, date]
    );
    return rows;
  },

  async _supplies(childId) {
    const [rows] = await pool.query(
      `SELECT st.name, csi.quantity, csi.min_quantity
       FROM classroom_supply_inventory csi
       JOIN supply_types st ON st.id = csi.supply_type_id
       JOIN classroom_students cs
         ON cs.classroom_id = csi.classroom_id AND cs.unassigned_at IS NULL
       WHERE cs.child_id = ? AND csi.quantity <= csi.min_quantity`,
      [childId]
    );
    return rows;
  },

  _buildAlerts({ attendance, checkin, meals, doses, medEvents, nursing, supplies }) {
    const alerts = [];

    if (checkin?.has_visible_injuries && checkin.injuries?.length) {
      alerts.push({ level: 'warning', text: `Lesiones visibles al recibir: ${checkin.injuries.map(i => `${i.body_zone} (${i.injury_type})`).join(', ')}` });
    }
    if (attendance?.report_to_authority) {
      alerts.push({ level: 'danger', text: 'Se registró reporte a la autoridad por falta sin aviso.' });
    }
    if (attendance?.status === 'salida_tarde') {
      alerts.push({ level: 'warning', text: `Salida tarde (${attendance.minutes_late || 0} min después de las 16:00).` });
    }
    for (const e of medEvents || []) {
      alerts.push({ level: e.severity === 'grave' ? 'danger' : 'warning', text: `Evento adverso (${e.event_type}): ${e.medication_name}` });
    }
    for (const d of doses || []) {
      if (d.status === 'rechazada') {
        alerts.push({ level: 'warning', text: `Rechazó el medicamento ${d.medication_name} (${d.scheduled_time}).` });
      }
    }
    for (const n of nursing || []) {
      if (n.parents_pickup_required) {
        alerts.push({ level: 'danger', text: 'Enfermería solicitó que los padres recojan al menor.' });
      }
    }
    for (const s of supplies || []) {
      alerts.push({ level: 'info', text: `Insumo bajo en el salón: ${s.name} (${s.quantity}/${s.min_quantity}).` });
    }
    if (meals?.some(m => m.ate === 0)) {
      alerts.push({ level: 'info', text: 'No comió en al menos una comida del día.' });
    }
    return alerts;
  },
};