export const displayDate = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

/**
 * Formats integer paise (100 paise = ₹1) into INR currency string.
 */
export const displayMoney = (paise) => {
  const rupees = (Number(paise) || 0) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  }).format(rupees);
};

export const calculateTotalPaise = (basket) => {
  if (!Array.isArray(basket) || basket.length === 0) return 0;
  return basket.reduce((sum, item) => sum + ((item.pricePaise || 0) * (item.quantity || 1)), 0);
};

export const displayActionMessage = (msg, status = 'info') => {
  if (typeof document === 'undefined') return;
  const div = document.createElement('div');
  const span = document.createElement('span');

  div.className = `toast ${
    status === 'info'
      ? 'toast-info'
      : status === 'success'
        ? 'toast-success'
        : 'toast-error'
  }`;
  span.className = 'toast-msg';
  span.textContent = msg;
  div.appendChild(span);

  const existing = document.querySelector('.toast');
  if (existing) {
    document.body.removeChild(existing);
  }
  document.body.appendChild(div);

  setTimeout(() => {
    try {
      if (div.parentNode) document.body.removeChild(div);
    } catch {
      // ignore
    }
  }, 3200);
};
