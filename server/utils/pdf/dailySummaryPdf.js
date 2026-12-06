// utils/pdf/dailySummaryPdf.js
import PDFDocument from 'pdfkit';
import { DailySummaryModel } from '../../models/dailySummary.js';

export async function buildDailySummaryPdf({ childId, date }) {
  const summary = await DailySummaryModel.forParent(childId, date);
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  const buffers = [];

  doc.on('data', buffers.push.bind(buffers));
  const pdfPromise = new Promise((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(buffers)));
  });

  // --- CABECERA ---
  doc.fontSize(22).fillColor('#3d9785').text('Towalbk', { align: 'center' });
  doc.fontSize(14).fillColor('#333333').text('Resumen Diario del Menor', { align: 'center' });
  doc.moveDown();
  
  if (!summary) {
    doc.fontSize(12).fillColor('#000').text(`Niño ID: ${childId}`);
    doc.text(`Fecha buscada: ${date}`);
    doc.moveDown(2);
    doc.fontSize(14).fillColor('#b91c1c').text('No hubo registro de entrada para este día.', { align: 'center' });
    doc.end();
    return pdfPromise;
  }

  doc.fontSize(12).fillColor('#000000').text(`Niño: ${summary.child.first_name} ${summary.child.last_name}`);
  doc.text(`Fecha: ${date}`);
  doc.moveDown();

  // --- ASISTENCIA ---
  if (summary.sections.attendance) {
    doc.fontSize(14).fillColor('#3d9785').text('Asistencia');
    doc.fontSize(10).fillColor('#000000').text(`Estado: ${summary.sections.attendance.status}`);
    doc.moveDown();
  }

  // --- JORNADA ---
  if (summary.sections.checkin) {
    doc.fontSize(14).fillColor('#3d9785').text('Registro de Jornada');
    doc.fontSize(10).fillColor('#000000');
    const c = summary.sections.checkin;
    doc.text(`• Entrada: ${new Date(c.checked_in_at).toLocaleTimeString('es-MX')}`);
    if (c.checked_out_at) {
      doc.text(`• Salida: ${new Date(c.checked_out_at).toLocaleTimeString('es-MX')}`);
    }
    doc.moveDown();
  }

  // --- ALIMENTACIÓN ---
  if (summary.sections.meals && summary.sections.meals.length > 0) {
    doc.fontSize(14).fillColor('#3d9785').text('Alimentación');
    doc.fontSize(10).fillColor('#000000');
    summary.sections.meals.forEach(m => {
      doc.text(`• ${m.meal_name}: ${m.ate ? 'Comió' : 'No comió'} ${m.ate_full ? '(Todo)' : '(Poco)'} ${m.asked_extra ? '+ Extra' : ''}`);
    });
    doc.moveDown();
  }

  // --- ACTIVIDADES ---
  if (summary.sections.activities && summary.sections.activities.length > 0) {
    doc.fontSize(14).fillColor('#3d9785').text('Actividades');
    doc.fontSize(10).fillColor('#000000');
    summary.sections.activities.forEach(a => {
      doc.text(`• ${a.title} (${a.type_name}): ${a.participated ? 'Participó' : 'No participó'}`);
    });
    doc.moveDown();
  }

  // --- MEDICAMENTOS ---
  if (summary.sections.doses && summary.sections.doses.length > 0) {
    doc.fontSize(14).fillColor('#3d9785').text('Medicamentos');
    doc.fontSize(10).fillColor('#000000');
    summary.sections.doses.forEach(d => {
      doc.text(`• ${d.scheduled_time} - ${d.medication_name}: ${d.status}`);
    });
    doc.moveDown();
  }

  // --- INCIDENTES ---
  if (summary.sections.incidents && summary.sections.incidents.length > 0) {
    doc.fontSize(14).fillColor('#b91c1c').text('Incidentes / Enfermería');
    doc.fontSize(10).fillColor('#000000');
    summary.sections.incidents.forEach(i => {
      doc.text(`• ${i.incident_type} (${i.severity}): ${i.description}`);
    });
    doc.moveDown();
  }

  doc.fontSize(8).fillColor('#888888').text('Generado automáticamente por Towalbk', 50, doc.page.height - 50, { align: 'center' });
  doc.end();
  return pdfPromise;
}