-- Asistencia del día por salón
SELECT a.attendance_date, c.first_name, c.last_name, a.status,
       a.notified_in_advance, a.report_to_authority
FROM attendance a
JOIN children c ON c.id = a.child_id
WHERE a.classroom_id = ? AND a.attendance_date = CURDATE();

-- Justificantes restantes de un niño en el ciclo activo
SELECT sc.max_justifications_per_year - COALESCE(v.approved_count,0) AS remaining
FROM school_cycles sc
LEFT JOIN v_justification_counts v
  ON v.cycle_id = sc.id AND v.child_id = ?
WHERE sc.is_active = 1;

-- Actividades del día para un salón
SELECT a.title, at.name AS tipo, a.start_time, a.end_time, a.status
FROM activities a
JOIN activity_types at ON at.id = a.activity_type_id
WHERE a.classroom_id = ? AND a.scheduled_date = CURDATE()
ORDER BY a.start_time;

-- Participación de un menor en actividades
SELECT a.scheduled_date, a.title, ap.participated, ap.notes
FROM activity_participation ap
JOIN activities a ON a.id = ap.activity_id
WHERE ap.child_id = ?
ORDER BY a.scheduled_date DESC;