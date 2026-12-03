import { pool } from '../config/db.js';

export const UnifiedMedicationModel = {
  /**
   * Devuelve todo lo que se le dio / se le debía dar a un niño en una fecha,
   * unificando:
   *   - medication_doses (con receta)
   *   - nursing_interventions (sin receta, categoría medicamento_botiquin)
   *
   * Cada fila tiene:
   *   source: 'receta' | 'botiquin'
   *   id: id de la fila original (medication_doses.id o nursing_interventions.id)
   *   scheduled_time: HH:MM:SS
   *   name: nombre del medicamento / producto
   *   dose: texto de dosis
   *   status: 'pendiente' | 'administrada' | 'omitida' | 'rechazada' | 'aplicada'
   *   administered_at, administered_by_name
   *   notes
   */
  async listByChildDate(childId, date) {
    const [doses] = await pool.query(
      `SELECT md.id, 'receta' AS source, md.dose_date, md.scheduled_time,
              m.name, m.dose, m.dose_quantity, m.dose_unit,
              md.status, md.administered_at, md.notes,
              u.name AS administered_by_name
       FROM medication_doses md
       JOIN medications m ON m.id = md.medication_id
       LEFT JOIN users u ON u.id = md.administered_by
       WHERE md.child_id = ? AND md.dose_date = ?`,
      [childId, date]
    );

    const [interventions] = await pool.query(
      `SELECT ni.id, 'botiquin' AS source, ni.intervention_date AS dose_date,
              ni.intervention_time AS scheduled_time,
              COALESCE(ni.product_name, ni.category) AS name,
              ni.dose, NULL AS dose_quantity, NULL AS dose_unit,
              'aplicada' AS status,
              TIMESTAMP(ni.intervention_date, ni.intervention_time) AS administered_at,
              ni.notes,
              u.name AS administered_by_name
       FROM nursing_interventions ni
       LEFT JOIN users u ON u.id = ni.administered_by
       WHERE ni.child_id = ?
         AND ni.intervention_date = ?
         AND ni.category IN ('medicamento_botiquin','sintomatico','curacion','frio_calor','otro')`,
      [childId, date]
    );

    const unified = [...doses, ...interventions].sort((a, b) => {
      const ta = String(a.scheduled_time || '00:00:00');
      const tb = String(b.scheduled_time || '00:00:00');
      return ta.localeCompare(tb);
    });

    // Normalizamos campos para el front
    return unified.map(r => ({
      ...r,
      scheduled_time: r.scheduled_time ? String(r.scheduled_time).slice(0, 5) : null,
      dose_display: r.dose_quantity
        ? `${r.dose_quantity} ${r.dose_unit || ''}`.trim()
        : (r.dose || '—'),
    }));
  },

  /**
   * Todo lo del salón en una fecha: agrupa por niño.
   * Para el pase del cuidador.
   */
  async listByClassroomDate(classroomId, date) {
    const [doses] = await pool.query(
      `SELECT md.id, 'receta' AS source, md.child_id, ch.first_name, ch.last_name,
              md.dose_date, md.scheduled_time,
              m.name, m.dose, m.dose_quantity, m.dose_unit,
              md.status, md.administered_at, md.notes
       FROM medication_doses md
       JOIN medications m ON m.id = md.medication_id
       JOIN children ch ON ch.id = md.child_id
       JOIN classroom_students cs
         ON cs.child_id = md.child_id AND cs.unassigned_at IS NULL
       WHERE cs.classroom_id = ? AND md.dose_date = ?`,
      [classroomId, date]
    );

    const [interventions] = await pool.query(
      `SELECT ni.id, 'botiquin' AS source, ni.child_id, ch.first_name, ch.last_name,
              ni.intervention_date AS dose_date, ni.intervention_time AS scheduled_time,
              COALESCE(ni.product_name, ni.category) AS name,
              ni.dose, NULL AS dose_quantity, NULL AS dose_unit,
              'aplicada' AS status,
              TIMESTAMP(ni.intervention_date, ni.intervention_time) AS administered_at,
              ni.notes
       FROM nursing_interventions ni
       JOIN children ch ON ch.id = ni.child_id
       JOIN classroom_students cs
         ON cs.child_id = ni.child_id AND cs.unassigned_at IS NULL
       WHERE cs.classroom_id = ? AND ni.intervention_date = ?`,
      [classroomId, date]
    );

    const byChild = new Map();
    const push = (r) => {
      if (!byChild.has(r.child_id)) {
        byChild.set(r.child_id, {
          child_id: r.child_id,
          first_name: r.first_name,
          last_name: r.last_name,
          items: [],
        });
      }
      byChild.get(r.child_id).items.push({
        ...r,
        scheduled_time: r.scheduled_time ? String(r.scheduled_time).slice(0, 5) : null,
        dose_display: r.dose_quantity
          ? `${r.dose_quantity} ${r.dose_unit || ''}`.trim()
          : (r.dose || '—'),
      });
    };

    for (const d of doses) push(d);
    for (const i of interventions) push(i);

    // Ordenar items por hora dentro de cada niño
    for (const g of byChild.values()) {
      g.items.sort((a, b) => (a.scheduled_time || '').localeCompare(b.scheduled_time || ''));
    }

    // Ordenar niños por apellido
    return [...byChild.values()].sort((a, b) =>
      `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`)
    );
  },
};