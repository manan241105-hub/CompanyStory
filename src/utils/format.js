export const LAKH = 100000;
export const CRORE = 10000000;

export function toRupees(value, unit = 'rupees') {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const factor = { rupees: 1, lakh: LAKH, lakhs: LAKH, crore: CRORE, crores: CRORE }[String(unit).toLowerCase()];
  if (!factor) return null;
  // Shift the decimal exponent without rounding reported amounts for display.
  const [coefficient, exponent = '0'] = String(value).split('e');
  const converted = Number(coefficient + 'e' + (+exponent + Math.log10(factor)));
  return Number.isFinite(converted) ? converted : null;
}

export function number(value, digits = 2) {
  return Number.isFinite(value) ? new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits }).format(value) : 'Unavailable';
}

export function shortMoney(value) {
  if (!Number.isFinite(value)) return 'Unavailable';
  const magnitude = Math.abs(value);
  const [factor, suffix] = magnitude >= CRORE ? [CRORE, ' Cr'] : magnitude >= LAKH ? [LAKH, ' L'] : [1, ''];
  return (value < 0 ? '−' : '') + '₹' + number(magnitude / factor, 2) + suffix;
}
export function percent(value) {
  return Number.isFinite(value) ? value.toFixed(2) + '%' : 'Unavailable';
}

export function money(value, unit) {
  if (!Number.isFinite(value)) return 'Unavailable';
  const scale = unit || (Math.abs(value) >= CRORE ? 'crore' : Math.abs(value) >= LAKH ? 'lakh' : 'rupees');
  const factor = scale === 'crore' ? CRORE : scale === 'lakh' ? LAKH : 1;
  return `${value < 0 ? '−' : ''}₹${number(Math.abs(value) / factor, scale === 'crore' ? 7 : scale === 'lakh' ? 5 : 2)}${scale === 'rupees' ? '' : ' ' + scale}`;
}

// Parse calendar dates without local-time conversion or JavaScript's rollover.
export function parseDate(value) {
  if (typeof value !== 'string') return null;
  let y, m, d;
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) [, y, m, d] = match;
  else {
    match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    if (!match) return null;
    [, d, m, y] = match;
  }
  const date = new Date(Date.UTC(+y, +m - 1, +d));
  if (date.getUTCFullYear() !== +y || date.getUTCMonth() !== +m - 1 || date.getUTCDate() !== +d) return null;
  return `${y}-${m}-${d}`;
}

export function displayDate(value) {
  const iso = parseDate(value);
  if (!iso) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
}

export function yearStart(value) {
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})$/.exec(value);
  return match && (+match[1] + 1) % 100 === +match[2] ? +match[1] : null;
}
export const yearLabel = y => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
export const margin = (profit, revenue) => Number.isFinite(profit) && Number.isFinite(revenue) && revenue > 0 ? profit / revenue * 100 : null;
export function growth(current, previous) {
  return Number.isFinite(current) && Number.isFinite(previous) && previous > 0 ? (current - previous) / previous * 100 : null;
}
