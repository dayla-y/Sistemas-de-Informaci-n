import { StaffActivityReportModel } from '../../models/staffActivityReport.js';
import {
  createDoc, sectionTitle, kv, bullet, table, footer,
  badgeText, fmtDate, fmtDateTime, COLORS, pipeToResponse,
} from '../../utils/pdf/helpers.js';

const TYPE_LABELS = {
  checkin:          'Check-in',
  attendance:       'Asistencia',
  meal:             'Comida',
  dose:             'Dosis',
  med_event:        'Evento medicamento',
  nursing_created:  'Reporte enfermería (creado)',
  nursing_attended: 'Reporte enfermería (atendido)',
  justification:    'Justificante',
  activity_created: 'Actividad creada',
  participation:    'Participación',
  inventory:        'Inventario',
};

export async function buildStaffReportPdf({
  from, to, userId, classroomId, role, res,
}) {
  const data = await StaffActivityReportModel.build({ from, to, userId, classroomId, role });
    const { users, actions, summary, alerts } = data;

  const filterDesc = [
    `Rango: ${fmtDate(from)} → ${fmtDate(to)}`,
    role ? `Rol: ${role}` : null,
    userId ? `Usuario ID: ${userId}` : null,
    classroomId ? `Salón ID: ${classroomId}` : null,
  ].filter(Boolean).join(' · ');

  const doc = createDoc({
    title: 'Reporte de operación del personal',
    subtitle: `${filterDesc} · Generado: ${fmtDateTime(new Date())}`,
  });

  

  // === ALERTAS ===
  if (alerts.length) {
    sectionTitle(doc, 'Alertas operativas');
    for (const a of alerts) {
      const prefix = a.level === 'danger' ? '🚨 ' : a.level === 'warning' ? '⚠️ ' : 'ℹ️ ';
      badgeText(doc, `${prefix}${a.text}`, a.level);
    }
  }

  // === RESUMEN POR USUARIO ===
  sectionTitle(doc, 'Resumen por usuario');
  if (!summary.length) {
    doc.fillColor(COLORS.muted).text('Sin actividad en el rango seleccionado.').fillColor('#000');
  } else {
    const rows = summary.map(s => {
      const u = users.find(x => x.id === s.user_id);
      const total = Object.values(s.counts).reduce((a, b) => a + b, 0);
      return {
        nombre: u?.name || `Usuario ${s.user_id}`,
        rol: u?.role || '—',
        total,
        detalle: Object.entries(s.counts)
          .map(([k, v]) => `${TYPE_LABELS[k] || k}: ${v}`)
          .join(' · '),
      };
    });
    table(doc, [
      { header: 'Usuario', key: 'nombre', width: 140 },
      { header: 'Rol', key: 'rol', width: 80 },
      { header: 'Acciones', key: 'total', width: 60, align: 'right' },
      { header: 'Desglose', key: 'detalle', width: 260 },
    ], rows);
  }

  // === DETALLE CRONOLÓGICO ===
  sectionTitle(doc, 'Detalle cronológico de acciones');
  if (!actions.length) {
    doc.fillColor(COLORS.muted).text('Sin acciones registradas.').fillColor('#000');
  } else {
    const rows = actions.map(a => {
      const u = users.find(x => x.id === a.user_id);
      return {
        fecha: fmtDateTime(a.at),
        usuario: u?.name || a.user_id,
        tipo: TYPE_LABELS[a.type] || a.type,
        detalle: a.detail,
      };
    });
    table(doc, [
      { header: 'Fecha', key: 'fecha', width: 120 },
      { header: 'Usuario', key: 'usuario', width: 110 },
      { header: 'Tipo', key: 'tipo', width: 110 },
      { header: 'Detalle', key: 'detalle', width: 200 },
    ], rows);
  }

  // === CONTEO POR TIPO ===
  sectionTitle(doc, 'Conteo global por tipo de acción');
  const typeCount = {};
  for (const a of actions) typeCount[a.type] = (typeCount[a.type] || 0) + 1;
  const typeRows = Object.entries(typeCount).map(([k, v]) => ({
    tipo: TYPE_LABELS[k] || k,
    total: v,
  }));
  table(doc, [
    { header: 'Tipo de acción', key: 'tipo', width: 220 },
    { header: 'Total', key: 'total', width: 80, align: 'right' },
  ], typeRows);

  footer(doc, `Towalbk · Reporte administrativo · ${fmtDate(from)} → ${fmtDate(to)}`);

  pipeToResponse(doc, res, `reporte_personal_${from}_${to}.pdf`);
}