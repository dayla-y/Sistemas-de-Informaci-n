export function mondayOf(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  return d;
}

export function toISODate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function weeksBetween(startISO, endISO) {
  const out = [];
  let cur = mondayOf(startISO);
  const end = mondayOf(endISO);
  while (cur <= end) {
    out.push(toISODate(cur));
    cur = new Date(cur.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
  return out;
}

export function daysDiff(aISO, bISO) {
  const a = new Date(aISO); const b = new Date(bISO);
  return Math.round((a - b) / (1000 * 60 * 60 * 24));
}