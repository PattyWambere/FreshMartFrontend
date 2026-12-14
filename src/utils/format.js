export const POINT_VALUE_RWF = 50;

export function formatRwf(amount) {
  const num = Number(amount) || 0;
  return `${new Intl.NumberFormat('en-RW').format(Math.round(num))} RWF`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleString('en-RW', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

export function calculateCartTotals(cartItems, redeemPoints = 0, availablePoints = 0) {
  const subtotal = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const safePoints = Math.max(0, Math.floor(Number(redeemPoints) || 0));
  const maxForSubtotal = Math.floor(subtotal / POINT_VALUE_RWF);
  const appliedPoints = Math.min(safePoints, availablePoints, maxForSubtotal);
  const discount = appliedPoints * POINT_VALUE_RWF;
  const total = Math.max(0, subtotal - discount);
  return { subtotal, appliedPoints, discount, total };
}
