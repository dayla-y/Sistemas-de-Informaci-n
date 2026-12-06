import PDFDocument from 'pdfkit';
import { DailySummaryModel } from '../../models/dailySummary.js';

export async function buildDailySummaryPdf({ childId, date }) {
  // Asegurarnos de que la fecha no tenga desfase
  const searchDate = date || new Date().toLocaleDateString('en-CA'); // 'en-CA' da formato YYYY-MM-DD local
  
  const summary = await DailySummaryModel.forParent(childId, searchDate);
  if (!summary) throw new Error('No hay datos para esta fecha');

  const doc = new PDFDocument({ margin: 50 });
  const buffers = [];

  doc.on('data', buffers.push.bind(buffers));
  const pdfPromise = new Promise((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(buffers)));
  });

  // --- CABECERA ---
  doc.fontSize(20).fillColor('#1e40af').text('Towalbk - Resumen Diario', { align: 'center' });
  doc.moveDown();
  
  doc.fontSize(12).fillColor('#000000').text(`Niño: ${summary.child.first_name} ${summary.child.last_name}`);
  doc.text(`Fecha: ${searchDate}`);
  doc.moveDown();

  let hasData = false;

  // --- ALERTAS ---
  if (summary.alerts && summary.alerts.length > 0) {
    hasData = true;
    doc.fontSize(14).fillColor('#b91c1c').text('Alertas del día');
    doc.moveDown(0.5);
    summary.alerts.forEach(a => {
      doc.fontSize(10).fillColor(a.level === 'danger' ? '#b91c1c' : '#92400e')
         .text(`• ${a.text}`);
    });
    doc.moveDown();
  }

  // --- ASISTENCIA ---
  if (summary.sections.attendance) {
    hasData = true;
    doc.fontSize(14).fillColor('#1e40af').text('Asistencia');
    doc.fontSize(10).fillColor('#000000').text(`Estado: ${summary.sections.attendance.status}`);
    doc.moveDown();
  }

  // --- ALIMENTACIÓN ---
  if (summary.sections.meals && summary.sections.meals.length > 0) {
    hasData = true;
    doc.fontSize(14).fillColor('#1e40af').text('Alimentación');
    summary.sections.meals.forEach(m => {
      doc.fontSize(10).fillColor('#000000').text(`• ${m.meal_name}: ${m.ate ? 'Comió' : 'No comió'} ${m.ate_full ? '(Todo)' : '(Poco)'} ${m.asked_extra ? '+ Extra' : ''}`);
    });
    doc.moveDown();
  }

  // --- MEDICAMENTOS ---
  if (summary.sections.medications && summary.sections.medications.doses.length > 0) {
    hasData = true;
    doc.fontSize(14).fillColor('#1e40af').text('Medicamentos');
    summary.sections.medications.doses.forEach(d => {
      doc.fontSize(10).fillColor('#000000').text(`• ${d.scheduled_time} - ${d.medication_name}: ${d.status}`);
    });
    doc.moveDown();
  }

  // --- ACTIVIDADES ---
  if (summary.sections.activities && summary.sections.activities.length > 0) {
    hasData = true;
    doc.fontSize(14).fillColor('#1e40af').text('Actividades');
    summary.sections.activities.forEach(a => {
      doc.fontSize(10).fillColor('#000000').text(`• ${a.title} (${a.type_name}): ${a.participated ? 'Participó' : 'No participó'}`);
    });
    doc.moveDown();
  }

  if (!hasData) {
    doc.fontSize(12).fillColor('#888888').text('No se registraron actividades, comidas ni eventos para este día.', { align: 'center' });
  }

  // --- PIE DE PÁGINA ---
  doc.fontSize(8).fillColor('#666666').text('Generado automáticamente por Towalbk', 50, doc.page.height - 50, { align: 'center' });

  doc.end();
  return pdfPromise;
}