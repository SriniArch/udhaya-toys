export const ORDER_STATUSES = [
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED'
];

export const PAYMENT_STATUSES = ['UNPAID', 'PAID', 'REFUNDED'];

export function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLength);
}

export function slugify(text) {
  return sanitizeText(text, 120)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeIndianMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return digits.slice(2);
  }
  return null;
}

export function normalizePinCode(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (/^[1-9]\d{5}$/.test(digits)) {
    return digits;
  }
  return null;
}

export function formatPaiseToINR(paise) {
  const rupees = (Number(paise) || 0) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  }).format(rupees);
}

export function validateOrderPayload(body) {
  const errors = {};
  if (!body || typeof body !== 'object') {
    return { valid: false, errors: { body: 'Invalid request body' } };
  }

  const customerName = sanitizeText(body.customerName, 100);
  if (customerName.length < 2) {
    errors.customerName = 'Please enter your full name (at least 2 characters).';
  }

  const customerMobile = normalizeIndianMobile(body.customerMobile);
  if (!customerMobile) {
    errors.customerMobile = 'Please enter a valid 10-digit Indian mobile number.';
  }

  const customerEmail = sanitizeText(body.customerEmail || '', 150);
  if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    errors.customerEmail = 'Please enter a valid email address.';
  }

  const addressLine1 = sanitizeText(body.addressLine1, 200);
  if (addressLine1.length < 5) {
    errors.addressLine1 = 'Please enter your house/flat no., building, and street address.';
  }

  const addressLine2 = sanitizeText(body.addressLine2 || '', 200);
  const landmark = sanitizeText(body.landmark || '', 150);

  const city = sanitizeText(body.city, 80);
  if (city.length < 2) {
    errors.city = 'Please enter your city or town.';
  }

  const state = sanitizeText(body.state, 80);
  if (state.length < 2) {
    errors.state = 'Please enter your state.';
  }

  const pinCode = normalizePinCode(body.pinCode);
  if (!pinCode) {
    errors.pinCode = 'Please enter a valid 6-digit Indian PIN code.';
  }

  const customerNotes = sanitizeText(body.customerNotes || '', 500);
  const idempotencyKey = sanitizeText(body.idempotencyKey || '', 100);

  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.items = 'Your cart is empty.';
  } else if (body.items.length > 50) {
    errors.items = 'Too many distinct items in a single order.';
  }

  const normalizedItems = [];
  if (Array.isArray(body.items)) {
    const merged = new Map();
    for (const item of body.items) {
      const productId = Number(item?.productId);
      const quantity = Number(item?.quantity);
      if (!Number.isInteger(productId) || productId <= 0) {
        errors.items = 'Invalid product in cart.';
        break;
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        errors.items = 'Item quantity must be between 1 and 20.';
        break;
      }
      merged.set(productId, (merged.get(productId) || 0) + quantity);
    }
    for (const [productId, quantity] of merged.entries()) {
      if (quantity > 20) {
        errors.items = 'Maximum 20 units per product in a single order.';
        break;
      }
      normalizedItems.push({ productId, quantity });
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      customerName,
      customerMobile,
      customerEmail: customerEmail || null,
      addressLine1,
      addressLine2: addressLine2 || null,
      landmark: landmark || null,
      city,
      state,
      pinCode,
      customerNotes: customerNotes || null,
      idempotencyKey: idempotencyKey || null,
      items: normalizedItems
    }
  };
}

export function buildWhatsAppOrderMessage({
  orderReference,
  items,
  subtotalPaise,
  shippingPaise,
  totalPaise,
  customer,
  storeName
}) {
  const itemLines = items.map((item, index) => (
    `${index + 1}. ${item.productName}\n`
    + `   SKU: ${item.sku}\n`
    + `   Qty: ${item.quantity} × ${formatPaiseToINR(item.unitPricePaise)} = ${formatPaiseToINR(item.lineTotalPaise)}`
  ));

  const addressParts = [
    customer.addressLine1,
    customer.addressLine2,
    customer.landmark ? `Landmark: ${customer.landmark}` : null,
    `${customer.city}, ${customer.state} - ${customer.pinCode}`
  ].filter(Boolean);

  const shippingLabel = shippingPaise === 0 ? 'FREE' : formatPaiseToINR(shippingPaise);

  const lines = [
    `Hello ${storeName || 'Udhaya Wooden Toys'}!`,
    `I would like to place an order enquiry.`,
    '',
    `*Order Reference:* ${orderReference}`,
    '',
    '*Items Ordered:*',
    ...itemLines,
    '',
    `*Subtotal:* ${formatPaiseToINR(subtotalPaise)}`,
    `*Shipping:* ${shippingLabel}`,
    `*Total:* ${formatPaiseToINR(totalPaise)}`,
    '',
    '*Customer Details:*',
    `Name: ${customer.customerName}`,
    `Mobile: +91 ${customer.customerMobile}`,
    ...(customer.customerEmail ? [`Email: ${customer.customerEmail}`] : []),
    `Delivery Address: ${addressParts.join(', ')}`,
    ...(customer.customerNotes ? [`Notes: ${customer.customerNotes}`] : []),
    '',
    'Please confirm availability and share payment details.'
  ];

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber, message) {
  const cleanNumber = String(whatsappNumber || '').replace(/\D/g, '');
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

export function generateOrderReference() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randBytes = crypto.getRandomValues(new Uint8Array(5));
  let suffix = '';
  for (let i = 0; i < randBytes.length; i += 1) {
    suffix += chars[randBytes[i] % chars.length];
  }
  return `UWT-${y}${m}${d}-${suffix}`;
}
