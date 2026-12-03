import { DailySummaryModel } from '../../models/dailySummary.js';
import { ChildModel } from '../../models/child.js';
import {
  createDoc, sectionTitle, kv, bullet, table, footer,
  badgeText, fmtDate, fmtTime, fmtDateTime, COLORS, pipeToResponse,
} from '../../utils/pdf/helpers.js';

export async function buildDailySummaryPdf({ childId, date, res }) {
  const child = await ChildModel.findById(childId);
  if (!child) throw Object.assign(new Error('Niño no encontrado'), { status: 404 });

  const summary = await DailySummaryModel.forParent(childId, date);
  if (!summary) throw Object.assign(new Error('Sin datos para esa fecha'), { status: 404 });

  const { alerts, sections } = summary;
  const { attendance, checkin, meals, medications, activities, nursing, supplies } = sections;

  const doc = createDoc({
    title: `Resumen diario — ${child.first_name} ${child.last_name}`,
    subtitle: `Fecha: ${fmtDate(date)} · Generado: ${fmtDateTime(new Date())}`,
  });

  // === ALERTAS ===
  if (alerts?.length) {
    sectionTitle(doc, 'Alertas del día');
    for (const a of alerts) {
      const prefix = a.level === 'danger' ? '🚨 ' : a.level === 'warning' ? '⚠️ ' : 'ℹ️ ';
      doc.fontSize(10);
      badgeText(doc, `${prefix}${a.text}`, a.level);
    }
  }

  // === ASISTENCIA ===
  sectionTitle(doc, 'Asistencia');
  if (attendance) {
    kv(doc, 'Estado', attendance.status);
    if (attendance.checkin_at)  kv(doc, 'Entrada', fmtTime(attendance.checkin_at));
    if (attendance.checkout_at) kv(doc, 'Salida',  fmtTime(attendance.checkout_at));
    if (attendance.notified_in_advance) {
      kv(doc, 'Aviso previo', `Sí (${attendance.notification_method || 'n/d'})`);
    }
    if (attendance.minutes_late) kv(doc, 'Minutos de retraso', attendance.minutes_late);
    if (attendance.report_to_authority) {
      badgeText(doc, 'Se registró reporte a la autoridad por falta sin aviso.', 'danger');
    }
  } else {
    doc.fillColor(COLORS.muted).text('Sin registro de asistencia.').fillColor('#000');
  }

  // === RECEPCIÓN ===
  sectionTitle(doc, 'Recepción');
  if (checkin) {
    kv(doc, 'Entregó', `${checkin.dropped_off_by} (${checkin.dropped_off_relationship})`);
    if (checkin.picked_up_by) kv(doc, 'Recogió', checkin.picked_up_by);
    kv(doc, 'Lesiones visibles', checkin.has_visible_injuries ? 'Sí' : 'No');
    if (checkin.has_visible_injuries && checkin.injuries?.length) {
      for (const inj of checkin.injuries) {
        bullet(doc, `${inj.body_zone}: ${inj.injury_type} (${inj.severity})${inj.description ? ' — ' + inj.description : ''}`);
      }
    }
    if (checkin.supplies?.length) {
      doc.moveDown(0.2).font('Helvetica-Bold').text('Insumos entregados:');
      doc.font('Helvetica');
      for (const s of checkin.supplies) {
        bullet(doc, `${s.name}: ${s.quantity_delivered} ${s.is_sufficient ? '(suficiente)' : '(insuficiente)'}`);
      }
    }
  } else {
    doc.fillColor(COLORS.muted).text('Sin check-in registrado.').fillColor('#000');
  }

  // === ALIMENTACIÓN ===
  sectionTitle(doc, 'Alimentación');
  if (meals?.length) {
    table(doc, [
      { header: 'Comida', key: 'meal_name', width: 120 },
      { header: 'Lugar',  key: 'location',  width: 80 },
      { header: 'Comió',  render: m => m.ate ? 'Sí' : 'No', width: 60 },
      { header: 'Ración completa', render: m => m.ate ? (m.ate_full ? 'Sí' : 'No') : '—', width: 90 },
      { header: 'Extra', render: m =>
          m.asked_extra ? (m.extra_served ? `Sí (+${m.extra_quantity || 1})` : 'Pidió, no se dio') : '—', width: 100 },
      { header: 'Notas', render: m => m.notes || '—', width: 140 },
    ], meals);
  } else {
    doc.fillColor(COLORS.muted).text('Sin comidas registradas.').fillColor('#000');
  }

  // === MEDICAMENTOS ===
  if (medications?.doses?.length || medications?.events?.length) {
    sectionTitle(doc, 'Medicamentos');
    if (medications.doses?.length) {
      table(doc, [
        { header: 'Hora', key: 'scheduled_time', width: 60 },
        { header: 'Medicamento', key: 'medication_name', width: 140 },
        { header: 'Dosis', render: d =>
            d.dose_quantity ? `${d.dose_quantity} ${d.dose_unit || ''}` : (d.dose || '—'), width: 80 },
        { header: 'Estado', key: 'status', width: 80 },
        { header: 'Administrado', render: d => d.administered_at ? fmtDateTime(d.administered_at) : '—', width: 140 },
      ], medications.doses);
    }
    if (medications.events?.length) {
      doc.moveDown(0.3).font('Helvetica-Bold').text('Eventos adversos:');
      for (const e of medications.events) {
        badgeText(
          doc,
          `• ${e.event_type} (${e.severity}) — ${e.medication_name}${e.description ? ': ' + e.description : ''}`,
          e.severity === 'grave' ? 'danger' : 'warning'
        );
      }
    }
  }

  // === ACTIVIDADES ===
  sectionTitle(doc, 'Actividades');
  if (activities?.length) {
    table(doc, [
      { header: 'Actividad', key: 'title', width: 180 },
      { header: 'Tipo', key: 'type_name', width: 120 },
      { header: 'Participó', render: a => a.participated ? 'Sí' : 'No', width: 80 },
      { header: 'Notas', render: a => a.notes || '—', width: 140 },
    ], activities);
  } else {
    doc.fillColor(COLORS.muted).text('Sin actividades registradas.').fillColor('#000');
  }

  // === ENFERMERÍA ===
  if (nursing?.length) {
    sectionTitle(doc, 'Enfermería');
    for (const n of nursing) {
      badgeText(
        doc,
        `• ${n.symptoms} (${n.severity}) — ${n.status}` +
          (n.parents_pickup_required ? ' · Padres deben recoger' : ''),
        n.severity === 'grave' ? 'danger' : n.severity === 'moderada' ? 'warning' : 'ok'
      );
    }
  }

  // === INSUMOS BAJOS ===
  if (supplies?.length) {
    sectionTitle(doc, 'Insumos por reponer');
    for (const s of supplies) {
      bullet(doc, `${s.name}: ${s.quantity}/${s.min_quantity} — traer más`);
    }
  }

  footer(doc, `Towalbk · Resumen diario · ${fmtDate(date)}`);

return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}


