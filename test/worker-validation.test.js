import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatPaiseToINR,
  normalizeIndianMobile,
  normalizePinCode,
  validateOrderPayload
} from '../worker/lib/validation.js';

describe('Order validation & WhatsApp message builder', () => {
  it('validates Indian mobile numbers and PIN codes', () => {
    expect(normalizeIndianMobile('9876543210')).toBe('9876543210');
    expect(normalizeIndianMobile('+91 98765 43210')).toBe('9876543210');
    expect(normalizeIndianMobile('1234567890')).toBeNull();
    expect(normalizePinCode('560038')).toBe('560038');
    expect(normalizePinCode('060038')).toBeNull();
  });

  it('validates and merges duplicate order items', () => {
    const res = validateOrderPayload({
      customerName: 'Ananya Krishnan',
      customerMobile: '+91 98765 43210',
      addressLine1: '14, 2nd Cross, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560038',
      items: [
        { productId: 1, quantity: 1 },
        { productId: 1, quantity: 2 }
      ]
    });
    expect(res.valid).toBe(true);
    expect(res.data.customerMobile).toBe('9876543210');
    expect(res.data.items).toEqual([{ productId: 1, quantity: 3 }]);
  });

  it('formats paise into INR and builds encoded WhatsApp order URL', () => {
    expect(formatPaiseToINR(149900)).toContain('1,499');

    const message = buildWhatsAppOrderMessage({
      orderReference: 'UWT-20261201-AB12C',
      items: [
        {
          productName: 'Kaveri 7-Piece Rainbow Stacking Arch',
          sku: 'UWT-STR-001',
          quantity: 1,
          unitPricePaise: 149900,
          lineTotalPaise: 149900
        }
      ],
      subtotalPaise: 149900,
      shippingPaise: 0,
      totalPaise: 149900,
      customer: {
        customerName: 'Ananya Krishnan',
        customerMobile: '9876543210',
        addressLine1: '14, 2nd Cross',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560038'
      },
      storeName: 'Udhaya Wooden Toys'
    });

    expect(message).toContain('UWT-20261201-AB12C');
    expect(message).toContain('UWT-STR-001');
    expect(message).toContain('FREE');
    expect(message).toContain('Ananya Krishnan');

    const url = buildWhatsAppUrl('919876543210', message);
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(message);
  });
});
