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
