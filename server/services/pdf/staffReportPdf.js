import PDFDocument from 'pdfkit';
import { StaffActivityReportModel } from '../../models/staffActivityReport.js';

export async function buildStaffReportPdf({ from, to, userId, role, res }) {
  const data = await StaffActivityReportModel.build({ from, to, userId, role });

  const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
  const buffers = [];

  doc.on('data', buffers.push.bind(buffers));
  doc.on('end', () => {
    const pdfData = Buffer.concat(buffers);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="bitacora_${from}_${to}.pdf"`);
    res.send(pdfData);
  });

  // --- CABECERA ---
  doc.fontSize(20).fillColor('#1e40af').text('Towalbk - Bitácora de Operaciones', { align: 'center' });
  doc.fontSize(10).fillColor('#666').text(`Rango: ${from} al ${to} · Generado: ${new Date().toLocaleString('es-MX')}`, { align: 'center' });
  doc.moveDown(1.5);

  // --- TABLA ---
  if (data.actions.length === 0) {
    doc.fontSize(12).fillColor('#000').text('No hay actividad registrada en este rango de fechas.', { align: 'center' });
  } else {
    const y = doc.y;
    doc.fontSize(10).fillColor('#000').font('Helvetica-Bold');
    doc.text('Fecha/Hora', 40, y);
    doc.text('Usuario', 180, y);
    doc.text('Rol', 320, y);
    doc.text('Acción', 420, y);
    doc.text('Descripción', 520, y);
    
    doc.moveDown(0.5);
    doc.font('Helvetica').fontSize(9);
    
    // Línea separadora
    doc.moveTo(40, doc.y).lineTo(800, doc.y).stroke();
    doc.moveDown(0.5);

    // Recorremos las acciones
    data.actions.forEach(action => {
      // Evitar que se salga de la página
      if (doc.y > 550) {
        doc.addPage();
        doc.fontSize(9).font('Helvetica');
      }

      const currentY = doc.y;
      const dateStr = new Date(action.created_at).toLocaleString('es-MX');
      
      doc.text(dateStr, 40, currentY, { width: 130 });
      doc.text(action.user_name, 180, currentY, { width: 130 });
      doc.text(action.user_role, 320, currentY, { width: 90 });
      doc.text(action.action_type, 420, currentY, { width: 90 });
      doc.text(action.description, 520, currentY, { width: 250 });

      doc.moveDown(0.5);
    });
  }

  doc.end();
}