import { StaffActivityReportModel } from '../../models/staffActivityReport.js';
import { createDoc, sectionTitle, table, footer, fmtDate, fmtDateTime, pipeToResponse } from '../../utils/pdf/helpers.js';

export async function buildStaffReportPdf({ from, to, userId, role, res }) {
  const data = await StaffActivityReportModel.build({ from, to, userId, role });
  const { actions } = data;

  const doc = createDoc({
    title: 'Bitácora de Operación y Auditoría',
    subtitle: `Rango: ${fmtDate(from)} → ${fmtDate(to)} · Generado: ${fmtDateTime(new Date())}`,
  });

  sectionTitle(doc, 'Registro Cronológico de Acciones');

  if (actions.length === 0) {
    doc.fillColor('#6b7280').text('No hay registros en este rango de fechas.').fillColor('#000');
  } else {
    const rows = actions.map(a => ({
      fecha: fmtDateTime(a.created_at),
      usuario: `${a.user_name} (${a.user_role})`,
      accion: a.action_type.toUpperCase(),
      detalle: a.description,
    }));

    table(doc, [
      { header: 'Fecha/Hora', key: 'fecha', width: 110 },
      { header: 'Usuario', key: 'usuario', width: 120 },
      { header: 'Acción', key: 'accion', width: 80 },
      { header: 'Descripción del suceso', key: 'detalle', width: 300 },
    ], rows);
  }

  footer(doc, `Towalbk · Reporte de Auditoría · ${fmtDate(from)} → ${fmtDate(to)}`);
  pipeToResponse(doc, res, `auditoria_${from}_${to}.pdf`);
}