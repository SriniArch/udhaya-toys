import { displayMoney } from '@/helpers/utils';
import { useDocumentTitle, useScrollTop } from '@/hooks';
import { fetchPublicSettings } from '@/services/api';
import React, { useEffect, useState } from 'react';

const ShippingReturnsPage = () => {
  useDocumentTitle('Shipping & Returns | Udhaya Wooden Toys', {
    description: 'Pan-India shipping timelines, free shipping threshold, and hassle-free returns policy for Udhaya Wooden Toys.'
  });
  useScrollTop();

  const [settings, setSettings] = useState({
    shippingChargePaise: 9900,
    freeShippingThresholdPaise: 149900
  });

  useEffect(() => {
    fetchPublicSettings()
      .then((res) => {
        if (res?.settings) setSettings(res.settings);
      })
      .catch(() => {});
  }, []);

  return (
    <main className="content">
      <div style={{ padding: '0 2.4rem' }}>
        <article className="wood-prose">
          <span className="wood-pill" style={{ marginBottom: '1.2rem' }}>Store Policies</span>
          <h1>Shipping &amp; Returns</h1>

          <h2>Pan-India Shipping</h2>
          <ul>
            <li>
              <strong>Shipping Charge:</strong> Flat {displayMoney(settings.shippingChargePaise)} across India,
              and <strong>FREE shipping</strong> on orders of {displayMoney(settings.freeShippingThresholdPaise)} or above.
            </li>
            <li>
              <strong>Dispatch Time:</strong> Confirmed orders are carefully packed in plastic-free honeycomb
              wrap and dispatched within 1–2 business days.
            </li>
            <li>
              <strong>Delivery Estimate:</strong> 3–5 business days for metro cities and 5–7 business days
              for other PIN codes across India.
            </li>
          </ul>

          <h2>How WhatsApp Order Confirmation Works</h2>
          <p>
            When you place an order on our website, it is saved with status
            {' '}<strong>Pending Confirmation</strong>. Once you send the prefilled WhatsApp message,
            our team confirms stock availability and shares UPI / bank payment details. Inventory is
            reserved only after confirmation.
          </p>

          <h2>Returns &amp; Replacements</h2>
          <ul>
            <li>
              If your toy arrives damaged in transit or with a manufacturing defect, please share an
              unboxing photo on WhatsApp within 48 hours of delivery for a free replacement or full refund.
            </li>
            <li>
              Unused items in original packaging can be returned within 7 days of delivery.
            </li>
            <li>
              Because natural wood has unique grain patterns and slight tonal variations, subtle
              differences in wood grain are a hallmark of authentic handcrafted timber.
            </li>
          </ul>
        </article>
      </div>
    </main>
  );
};

export default ShippingReturnsPage;
