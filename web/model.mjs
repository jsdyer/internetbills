export const money = (n) =>
  n == null
    ? '—'
    : (n / 100).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });
export function compare(value, quantity, price) {
  if (!value.trim() || !Number.isFinite(+value) || +value < 0 || +value > 1e8)
    return null;
  const cents = Math.round((+value + Number.EPSILON) * 100);
  return {
    annual: cents * 12,
    delta: price == null ? null : cents - price,
    unit:
      +quantity > 0 && Number.isFinite(+quantity) ? cents / +quantity : null,
  };
}

// Scope the reference to the current study and service level. Missing prices
// cannot be pinned. Never carry personal charges or speeds in a shared URL.
export function referencePrice(rows, region, year) {
  const row = rows.find(r => r[3] === region && r[2] === year);
  return Number.isFinite(row?.[4]) ? { region, year, price: row[4] } : null;
}

export function closestYear(rows, region, year) {
  const matches = rows
    .filter(r => r[3] === region && Number.isFinite(r[4]))
    .map(r => r[2]);
  matches.sort((a, b) => Math.abs(a - year) - Math.abs(b - year) || b - a);
  return matches[0];
}
