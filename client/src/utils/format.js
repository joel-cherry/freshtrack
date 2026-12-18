export function capitalize(text = '') {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Expiry dates are stored as UTC midnight, so format them in UTC to avoid off-by-one days. */
export function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** 'YYYY-MM-DD' for <input type="date"> */
export function toDateInput(iso) {
  return iso ? new Date(iso).toISOString().slice(0, 10) : '';
}

export function todayInput(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function describeExpiry(days) {
  if (days < -1) return `Expired ${-days} days ago`;
  if (days === -1) return 'Expired yesterday';
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Expires tomorrow';
  return `Expires in ${days} days`;
}

// A lowercase "l" is easy to misread as "1" or "I".
export const unitLabel = (unit) => (unit === 'l' ? 'L' : unit);

export function formatQuantity(quantity, unit) {
  const n = Number.isInteger(quantity) ? quantity : Number(quantity.toFixed(2));
  return unit === 'pcs' ? `${n} ${n === 1 ? 'piece' : 'pieces'}` : `${n} ${unitLabel(unit)}`;
}
