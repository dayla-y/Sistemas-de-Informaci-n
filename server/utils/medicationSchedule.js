export function parseScheduleTimes(scheduleTimes) {
  if (!scheduleTimes) return [];
  return scheduleTimes
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => {
      const [h, m] = s.split(':').map(Number);
      if (Number.isNaN(h) || Number.isNaN(m)) return null;
      return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00`;
    })
    .filter(Boolean);
}

/** Genera array de fechas ISO entre start y end (inclusive) */
export function datesBetween(startISO, endISO) {
  const out = [];
  if (!startISO) return out;
  const start = new Date(startISO);
  const end = endISO ? new Date(endISO) : new Date(start);
  let cur = new Date(start);
  while (cur <= end) {
    out.push(cur.toISOString().slice(0, 10));
    cur = new Date(cur.getTime() + 24 * 60 * 60 * 1000);
  }
  return out;
}