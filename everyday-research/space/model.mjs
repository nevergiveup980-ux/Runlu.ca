export function analyze({ a, o, h, s, m, t, r, f, c, p, ds, dm, dt, y }) {
  if (![a, o, h, s, m, t, r, f, c, p, ds, dm, dt, y].every(n => Number.isFinite(n) && n >= 0) ||
      a === 0 || o > a || f > o || ds > s || dm > m || dt > t ||
      !Number.isInteger(y) || y < 1 || y > 20) return null;

  const ratio = o / a;
  const original = h * 12 * ratio;
  const allocation = h * 12 * (f / a);
  const cash = 12 * ds + dm;
  const net = cash * y + p - c;
  const hours = dt / 60 * 52;
  const totalhours = hours * y;
  const result = {
    ratio, original, allocation, cash, net, space: allocation * y,
    hours, totalhours, annualtimevalue: hours * r, timevalue: totalhours * r,
    payback: p >= c ? 0 : cash > 0 ? (c - p) / cash * 12 : null,
    remaining: o - f, housing_cash: 0,
  };
  return Object.values(result).every(n => n === null || Number.isFinite(n)) ? result : null;
}

export const recordLimit = 100;
export const categories = ['household', 'clothing', 'books', 'tools', 'electronics', 'keepsakes', 'other'];
export const decisions = ['keep', 'move', 'repair', 'sell', 'donate', 'recycle', 'defer'];
export const statuses = ['pending', 'completed'];
export const fields = ['name', 'quantity', 'category', 'room', 'last', 'footprint', 'practical',
  'emotional', 'resale', 'decision', 'status', 'outcome'];
export const textLimits = { name: 120, room: 80, last: 80, practical: 240, emotional: 240, outcome: 240 };

export function normalizeRecord(record) {
  if (!record || typeof record !== 'object') return null;
  for (const [field, limit] of Object.entries(textLimits)) {
    if (typeof record[field] !== 'string' || record[field].length > limit) return null;
  }
  if (!record.name.trim() || !Number.isSafeInteger(record.quantity) || record.quantity < 1 ||
      !categories.includes(record.category) || !decisions.includes(record.decision) || !statuses.includes(record.status) ||
      !(record.footprint === null || (Number.isFinite(record.footprint) && record.footprint >= 0)) ||
      !(record.resale === null || (Number.isFinite(record.resale) && record.resale >= 0)) ||
      (record.status === 'completed' && !record.outcome.trim())) return null;
  return Object.fromEntries(fields.map(key => [key, record[key]]));
}

export function csvCell(value) {
  const text = String(value);
  // Spreadsheet applications can ignore initial whitespace before a formula.
  const safe = /^[\s\uFEFF]*[=+@-]|^[\s\uFEFF]*[\u0000-\u001f\u007f]/u.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function csv(rows) {
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
