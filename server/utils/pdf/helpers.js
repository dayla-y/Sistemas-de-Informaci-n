import PDFDocument from 'pdfkit';

export const COLORS = {
  primary:   '#559da4',
  danger:    '#991b1b',
  warning:   '#92400e',
  ok:        '#065f46',
  muted:     '#6b7280',
  border:    '#e5e7eb',
  headerBg:  '#f3f4f6',
};

export function createDoc({ title, subtitle }) {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 40,
    info: { Title: title, Author: 'Towalbk' },
  });

  // Encabezado
  doc
    .fillColor(COLORS.primary)
    .fontSize(18)
    .text(title, { align: 'left' });

  if (subtitle) {
    doc
      .moveDown(0.2)
      .fillColor(COLORS.muted)
      .fontSize(10)
      .text(subtitle, { align: 'left' });
  }

  doc.moveDown(0.8);
  doc.fillColor('#000');
  return doc;
}

export function sectionTitle(doc, text) {
  doc
    .moveDown(0.6)
    .fillColor(COLORS.primary)
    .fontSize(13)
    .text(text.toUpperCase(), { underline: false });
  doc
    .moveDown(0.2)
    .strokeColor(COLORS.primary)
    .lineWidth(1)
    .moveTo(doc.x, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .stroke();
  doc.moveDown(0.4).fillColor('#000').fontSize(10);
}

export function kv(doc, label, value) {
  if (value === null || value === undefined || value === '') return;
  doc
    .font('Helvetica-Bold').text(`${label}: `, { continued: true })
    .font('Helvetica').text(String(value));
}

export function bullet(doc, text) {
  doc.font('Helvetica').text(`• ${text}`, { indent: 8 });
}

export function badgeText(doc, text, level) {
  const color =
    level === 'danger'  ? COLORS.danger  :
    level === 'warning' ? COLORS.warning :
    level === 'ok'      ? COLORS.ok      :
    COLORS.muted;
  doc.fillColor(color).font('Helvetica-Bold').text(text).fillColor('#000').font('Helvetica');
}

/**
 * Tabla simple. columns: [{ header, key, width, align? }]
 * rows: array de objetos
 */
export function table(doc, columns, rows) {
  const startX = doc.x;
  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const totalW = columns.reduce((s, c) => s + (c.width || 0), 0) || pageWidth;
  const scale = pageWidth / totalW;
  const colW = columns.map(c => (c.width || 0) * scale);

  const rowHeight = 18;
  const drawRow = (cells, { bold = false, bg = null } = {}) => {
    const y = doc.y;
    if (bg) {
      doc.save().rect(startX, y, pageWidth, rowHeight).fill(bg).restore();
    }
    doc.fillColor('#000').font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9);
    let x = startX;
    for (let i = 0; i < columns.length; i++) {
      const c = columns[i];
      doc.text(String(cells[i] ?? ''), x + 3, y + 4, {
        width: colW[i] - 6,
        align: c.align || 'left',
        ellipsis: true,
      });
      x += colW[i];
    }
    doc.y = y + rowHeight;
    doc
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .moveTo(startX, doc.y)
      .lineTo(startX + pageWidth, doc.y)
      .stroke();
  };

  // Header
  drawRow(columns.map(c => c.header), { bold: true, bg: COLORS.headerBg });

  // Filas
  for (const r of rows) {
    if (doc.y + rowHeight > doc.page.height - doc.page.margins.bottom - 40) {
      doc.addPage();
      drawRow(columns.map(c => c.header), { bold: true, bg: COLORS.headerBg });
    }
    drawRow(columns.map(c => (typeof c.render === 'function' ? c.render(r) : r[c.key])));
  }
}

export function footer(doc, text) {
  const bottom = doc.page.height - doc.page.margins.bottom + 10;
  doc
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text(text, doc.page.margins.left, bottom, {
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
      align: 'center',
    });
}

export function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('es-MX', {
    year: 'numeric', month: 'short', day: '2-digit',
  });
}

export function fmtTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleTimeString('es-MX', {
    hour: '2-digit', minute: '2-digit',
  });
}

export function fmtDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('es-MX');
}

/** Envía el PDF al response HTTP con nombre de archivo */
export function pipeToResponse(doc, res, filename) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  doc.pipe(res);
  doc.end();
}