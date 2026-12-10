import { useDocumentTitle, useScrollTop } from '@/hooks';
import { fetchPublicSettings } from '@/services/api';
import React, { useEffect, useState } from 'react';

const ContactPage = () => {
  useDocumentTitle('Contact Us | Udhaya Wooden Toys', {
    description: 'Get in touch with Udhaya Wooden Toys for orders, bulk school Montessori enquiries, or custom wooden toy gifting in India.'
  });
  useScrollTop();

  const [settings, setSettings] = useState({
    storeName: 'Udhaya Wooden Toys',
    whatsappNumber: '919994243899',
    contactEmail: 'udhayawoodentoys@gmail.com',
    supportPhone: '+91 99942 43899',
    storeAddress: 'Udhaya Toys, No.328.Rajakkamangalam Road, Chettikulam Nagercoil -629002.'
  });

  useEffect(() => {
    fetchPublicSettings()
      .then((res) => {
        if (res?.settings) setSettings(res.settings);
      })
      .catch(() => {});
  }, []);

  const whatsappUrl = `https://wa.me/${String(settings.whatsappNumber || '').replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${settings.storeName}, I have an enquiry about your wooden toys.`)}`;

  return (
    <main className="content">
      <div style={{ padding: '0 2.4rem' }}>
        <article className="wood-prose">
          <span className="wood-pill" style={{ marginBottom: '1.2rem' }}>Get in Touch</span>
          <h1>Contact {settings.storeName}</h1>
          <p>
            Have a question about age suitability, Montessori preschool bulk orders, or custom
            return gifts? Reach us directly on WhatsApp or write to our studio team.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(22rem, 1fr))', gap: '2rem', margin: '2.8rem 0' }}>
            <div style={{ background: '#fbf7f0', border: '1px solid #e4d7c5', borderRadius: '14px', padding: '2rem' }}>
              <h3 style={{ marginTop: 0, fontSize: '2.2rem' }}>WhatsApp Support</h3>
              <p style={{ fontSize: '1.45rem' }}>Mon – Sat, 10:00 AM to 6:30 PM IST</p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="button button-whatsapp"
                style={{ textDecoration: 'none', display: 'inline-block' }}
              >
                Chat on WhatsApp
              </a>
            </div>

            <div style={{ background: '#fbf7f0', border: '1px solid #e4d7c5', borderRadius: '14px', padding: '2rem' }}>
              <h3 style={{ marginTop: 0, fontSize: '2.2rem' }}>Studio &amp; Email</h3>
              <p style={{ fontSize: '1.45rem', marginBottom: '0.6rem' }}>
                <strong>Email:</strong> {settings.contactEmail}
              </p>
              <p style={{ fontSize: '1.45rem', marginBottom: '0.6rem' }}>
                <strong>Phone:</strong> {settings.supportPhone}
              </p>
              <p style={{ fontSize: '1.4rem', margin: 0 }}>
                <strong>Address:</strong> {settings.storeAddress}
              </p>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
};

export default ContactPage;
