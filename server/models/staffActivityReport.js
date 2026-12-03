import { pool } from '../config/db.js';

export const StaffActivityReportModel = {
  async build({ from, to, userId, classroomId, role }) {
    // Construimos un fragmento reutilizable para el filtro por aula
    const classroomFilterCheckins = classroomId
      ? `AND EXISTS (
           SELECT 1 FROM classroom_students cs
           WHERE cs.child_id = c.child_id
             AND cs.unassigned_at IS NULL
             AND cs.classroom_id = ?
         )`
      : '';
    const classroomFilterDoses = classroomId
      ? `AND EXISTS (
           SELECT 1 FROM classroom_students cs
           WHERE cs.child_id = md.child_id
             AND cs.unassigned_at IS NULL
             AND cs.classroom_id = ?
         )`
      : '';
    const classroomFilterEvents = classroomId
      ? `AND EXISTS (
           SELECT 1 FROM classroom_students cs
           WHERE cs.child_id = me.child_id
             AND cs.unassigned_at IS NULL
             AND cs.classroom_id = ?
         )`
      : '';

    const userParams = [from, to];
    const userFilter = [];
    if (userId) { userFilter.push('u.id = ?');   userParams.push(userId); }
    if (role)   { userFilter.push('u.role = ?'); userParams.push(role); }

    const [users] = await pool.query(
      `SELECT u.id, u.name, u.email, u.role
       FROM users u
       ${userFilter.length ? 'WHERE ' + userFilter.join(' AND ') : ''}
       ORDER BY u.name`,
      userFilter.length ? userParams.slice(2) : []
    );

    const userIds = users.map(u => u.id);
    if (!userIds.length) return { users: [], actions: [], summary: [], alerts: [] };

    // 1) Check-ins (filtro por aula vía classroom_students)
    const checkinParams = [from, to, ...userIds];
    if (classroomId) checkinParams.push(classroomId);
    const [checkins] = await pool.query(
      `SELECT c.id, c.child_id, ch.first_name, ch.last_name,
              c.checked_in_by AS user_id, c.checked_in_at AS at,
              c.has_visible_injuries
       FROM checkins c
       JOIN children ch ON ch.id = c.child_id
       WHERE DATE(c.checked_in_at) BETWEEN ? AND ?
         AND c.checked_in_by IN (?)
         ${classroomFilterCheckins}`,
      checkinParams
    );

    // 2) Asistencias (tiene classroom_id directo)
    const attendanceParams = [from, to, ...userIds];
    if (classroomId) attendanceParams.push(classroomId);
    const [attendance] = await pool.query(
      `SELECT a.id, a.child_id, ch.first_name, ch.last_name,
              a.registered_by AS user_id, a.created_at AS at,
              a.status, a.report_to_authority
       FROM attendance a
       JOIN children ch ON ch.id = a.child_id
       WHERE a.attendance_date BETWEEN ? AND ?
         AND a.registered_by IN (?)
         ${classroomId ? 'AND a.classroom_id = ?' : ''}`,
      attendanceParams
    );

    // 3) Comidas (tiene classroom_id directo)
    const mealParams = [from, to, ...userIds];
    if (classroomId) mealParams.push(classroomId);
    const [meals] = await pool.query(
      `SELECT mr.id, mr.child_id, ch.first_name, ch.last_name,
              mr.registered_by AS user_id, mr.registered_at AS at,
              mr.ate, mr.ate_full, mr.asked_extra, mr.extra_served
       FROM meal_records mr
       JOIN children ch ON ch.id = mr.child_id
       WHERE mr.meal_date BETWEEN ? AND ?
         AND mr.registered_by IN (?)
         ${classroomId ? 'AND mr.classroom_id = ?' : ''}`,
      mealParams
    );

    // 4) Dosis (filtro por aula vía classroom_students)
    const doseParams = [from, to, ...userIds];
    if (classroomId) doseParams.push(classroomId);
    const [doses] = await pool.query(
      `SELECT md.id, md.child_id, ch.first_name, ch.last_name,
              md.administered_by AS user_id, md.administered_at AS at,
              md.status, m.name AS medication_name
       FROM medication_doses md
       JOIN medications m ON m.id = md.medication_id
       JOIN children ch ON ch.id = md.child_id
       WHERE md.dose_date BETWEEN ? AND ?
         AND md.administered_by IN (?)
         ${classroomFilterDoses}`,
      doseParams
    );

    // 5) Eventos adversos (filtro por aula)
    const eventParams = [from, to, ...userIds];
    if (classroomId) eventParams.push(classroomId);
    const [events] = await pool.query(
      `SELECT me.id, me.child_id, ch.first_name, ch.last_name,
              me.created_by AS user_id, me.created_at AS at,
              me.event_type, me.severity, me.reported_to_nursing
       FROM medication_events me
       JOIN children ch ON ch.id = me.child_id
       WHERE DATE(me.created_at) BETWEEN ? AND ?
         AND me.created_by IN (?)
         ${classroomFilterEvents}`,
      eventParams
    );

    // 6) Reportes a enfermería creados (tiene classroom_id directo)
    const ncParams = [from, to, ...userIds];
    if (classroomId) ncParams.push(classroomId);
    const [nursingCreated] = await pool.query(
      `SELECT nr.id, nr.child_id, ch.first_name, ch.last_name,
              nr.created_by AS user_id, nr.created_at AS at,
              nr.severity, nr.source
       FROM nursing_reports nr
       JOIN children ch ON ch.id = nr.child_id
       WHERE DATE(nr.created_at) BETWEEN ? AND ?
         AND nr.created_by IN (?)
         ${classroomId ? 'AND nr.classroom_id = ?' : ''}`,
      ncParams
    );

    // 7) Reportes a enfermería atendidos (filtro por aula vía niño)
    const naParams = [from, to, ...userIds];
    if (classroomId) naParams.push(classroomId);
    const [nursingAttended] = await pool.query(
      `SELECT nr.id, nr.child_id, ch.first_name, ch.last_name,
              nr.attended_by AS user_id, nr.attended_at AS at,
              nr.status
       FROM nursing_reports nr
       JOIN children ch ON ch.id = nr.child_id
       WHERE DATE(nr.attended_at) BETWEEN ? AND ?
         AND nr.attended_by IN (?)
         ${classroomId ? `AND EXISTS (
             SELECT 1 FROM classroom_students cs
             WHERE cs.child_id = nr.child_id
               AND cs.unassigned_at IS NULL
               AND cs.classroom_id = ?
           )` : ''}`,
      naParams
    );

    // 8) Justificantes (filtro por aula vía niño)
    const jParams = [from, to, ...userIds];
    if (classroomId) jParams.push(classroomId);
    const [justifications] = await pool.query(
      `SELECT j.id, j.child_id, ch.first_name, ch.last_name,
              j.reviewed_by AS user_id, j.reviewed_at AS at,
              j.status
       FROM justifications j
       JOIN children ch ON ch.id = j.child_id
       WHERE DATE(j.reviewed_at) BETWEEN ? AND ?
         AND j.reviewed_by IN (?)
         ${classroomId ? `AND EXISTS (
             SELECT 1 FROM classroom_students cs
             WHERE cs.child_id = j.child_id
               AND cs.unassigned_at IS NULL
               AND cs.classroom_id = ?
           )` : ''}`,
      jParams
    );

    // 9) Actividades creadas (tiene classroom_id directo)
    const acParams = [from, to, ...userIds];
    if (classroomId) acParams.push(classroomId);
    const [activitiesCreated] = await pool.query(
      `SELECT a.id, a.classroom_id, c.code AS classroom_code,
              a.created_by AS user_id, a.created_at AS at, a.title
       FROM activities a
       JOIN classrooms c ON c.id = a.classroom_id
       WHERE DATE(a.created_at) BETWEEN ? AND ?
         AND a.created_by IN (?)
         ${classroomId ? 'AND a.classroom_id = ?' : ''}`,
      acParams
    );

    // 10) Participaciones (filtro por aula vía actividad)
    const pParams = [from, to, ...userIds];
    if (classroomId) pParams.push(classroomId);
    const [participations] = await pool.query(
      `SELECT ap.id, ap.activity_id, ap.child_id,
              ch.first_name, ch.last_name,
              ap.registered_by AS user_id, ap.registered_at AS at,
              ap.participated
       FROM activity_participation ap
       JOIN activities a ON a.id = ap.activity_id
       JOIN children ch ON ch.id = ap.child_id
       WHERE DATE(ap.registered_at) BETWEEN ? AND ?
         AND ap.registered_by IN (?)
         ${classroomId ? 'AND a.classroom_id = ?' : ''}`,
      pParams
    );

    // 11) Inventario (tiene classroom_id directo)
    const invParams = [from, to, ...userIds];
    if (classroomId) invParams.push(classroomId);
    const [inventory] = await pool.query(
      `SELECT csi.classroom_id, c.code AS classroom_code,
              csi.updated_by AS user_id, csi.updated_at AS at,
              st.name AS supply_name, csi.quantity, csi.min_quantity
       FROM classroom_supply_inventory csi
       JOIN classrooms c ON c.id = csi.classroom_id
       JOIN supply_types st ON st.id = csi.supply_type_id
       WHERE DATE(csi.updated_at) BETWEEN ? AND ?
         AND csi.updated_by IN (?)
         ${classroomId ? 'AND csi.classroom_id = ?' : ''}`,
      invParams
    );

    // === Unificar ===
    const actions = [];
    const push = (type, rows, mapper) => {
      for (const r of rows) {
        actions.push({
          type, user_id: r.user_id, child_id: r.child_id ?? null,
          at: r.at, detail: mapper(r), raw: r,
        });
      }
    };

    push('checkin', checkins, r => `Check-in ${r.first_name} ${r.last_name}${r.has_visible_injuries ? ' (lesiones)' : ''}`);
    push('attendance', attendance, r => `Asistencia: ${r.status}${r.report_to_authority ? ' + reporte autoridad' : ''}`);
    push('meal', meals, r => `Comida: ${r.ate ? 'comió' : 'no comió'}${r.asked_extra ? (r.extra_served ? ' + extra' : ' pidió extra') : ''}`);
    push('dose', doses, r => `Dosis ${r.status}: ${r.medication_name}`);
    push('med_event', events, r => `Evento ${r.event_type} (${r.severity})${r.reported_to_nursing ? ' → enfermería' : ''}`);
    push('nursing_created', nursingCreated, r => `Reporte enfermería creado (${r.source}, ${r.severity})`);
    push('nursing_attended', nursingAttended, r => `Reporte enfermería atendido (${r.status})`);
    push('justification', justifications, r => `Justificante ${r.status}`);
    push('activity_created', activitiesCreated, r => `Actividad creada: ${r.title}`);
    push('participation', participations, r => `Participación: ${r.participated ? 'sí' : 'no'} (${r.first_name} ${r.last_name})`);
    push('inventory', inventory, r => `Inventario: ${r.supply_name} = ${r.quantity}/${r.min_quantity}`);

    actions.sort((a, b) => new Date(a.at) - new Date(b.at));

    const summaryMap = new Map();
    for (const a of actions) {
      if (!summaryMap.has(a.user_id)) {
        summaryMap.set(a.user_id, { user_id: a.user_id, counts: {} });
      }
      const s = summaryMap.get(a.user_id);
      s.counts[a.type] = (s.counts[a.type] || 0) + 1;
    }
    const summary = [...summaryMap.values()];

    const alerts = [];
    for (const d of doses) {
      if (d.status === 'rechazada') alerts.push({ level: 'warning', text: `Dosis rechazada: ${d.medication_name} (${d.first_name} ${d.last_name})` });
      if (d.status === 'omitida')   alerts.push({ level: 'warning', text: `Dosis omitida: ${d.medication_name} (${d.first_name} ${d.last_name})` });
    }
    for (const e of events) {
      if (e.severity === 'grave') alerts.push({ level: 'danger', text: `Evento grave: ${e.event_type} (${e.first_name} ${e.last_name})` });
    }
    for (const a of attendance) {
      if (a.report_to_authority) alerts.push({ level: 'danger', text: `Reporte a autoridad por falta sin aviso (${a.first_name} ${a.last_name})` });
    }
    for (const n of nursingCreated) {
      if (n.severity === 'grave') alerts.push({ level: 'danger', text: `Reporte enfermería grave (${n.first_name} ${n.last_name})` });
    }
    for (const i of inventory) {
      if (i.quantity <= i.min_quantity) alerts.push({ level: 'info', text: `Insumo bajo: ${i.supply_name} en ${i.classroom_code}` });
    }

    return { users, actions, summary, alerts };
  },
};