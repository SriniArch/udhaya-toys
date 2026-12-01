import { displayActionMessage } from '@/helpers/utils';
import { useDocumentTitle } from '@/hooks';
import { fetchAdminSettings, updateAdminSettings } from '@/services/api';
import React, { useEffect, useState } from 'react';
import AdminLayout from '../AdminLayout';

const AdminSettingsPage = () => {
  useDocumentTitle('Store Settings | Udhaya Toys Admin');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    storeName: '',
    whatsappNumber: '',
    contactEmail: '',
    supportPhone: '',
    shippingChargeRupees: '99',
    freeShippingThresholdRupees: '1499',
    storeAddress: ''
  });

  useEffect(() => {
    fetchAdminSettings()
      .then((res) => {
        const s = res.settings || {};
        setForm({
          storeName: s.storeName || '',
          whatsappNumber: s.whatsappNumber || '',
          contactEmail: s.contactEmail || '',
          supportPhone: s.supportPhone || '',
          shippingChargeRupees: String((s.shippingChargePaise ?? 9900) / 100),
          freeShippingThresholdRupees: String((s.freeShippingThresholdPaise ?? 149900) / 100),
          storeAddress: s.storeAddress || ''
        });
      })
      .catch((err) => displayActionMessage(err.message || 'Failed to load settings.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateAdminSettings({
        storeName: form.storeName,
        whatsappNumber: form.whatsappNumber,
        contactEmail: form.contactEmail,
        supportPhone: form.supportPhone,
        shippingChargePaise: Math.round(Number(form.shippingChargeRupees || 0) * 100),
        freeShippingThresholdPaise: Math.round(Number(form.freeShippingThresholdRupees || 0) * 100),
        storeAddress: form.storeAddress
      });
      displayActionMessage('Store settings saved.', 'success');
    } catch (err) {
      displayActionMessage(err.message || 'Could not save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <h1 style={{ fontSize: '3.6rem', margin: '0 0 2.2rem' }}>Store Settings</h1>

      {loading ? (
        <div className="wood-card">Loading settings...</div>
      ) : (
        <form className="wood-card" style={{ maxWidth: '76rem' }} onSubmit={handleSubmit}>
          <div className="wood-form-grid">
            <div className="wood-field">
              <label htmlFor="storeName">Store Name *</label>
              <input
                id="storeName"
                type="text"
                required
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              />
            </div>

            <div className="wood-field">
              <label htmlFor="whatsappNumber">WhatsApp Business Number (with 91) *</label>
              <input
                id="whatsappNumber"
                type="text"
                required
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                placeholder="919876543210"
              />
            </div>

            <div className="wood-field">
              <label htmlFor="contactEmail">Contact Email *</label>
              <input
                id="contactEmail"
                type="email"
                required
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              />
            </div>

            <div className="wood-field">
              <label htmlFor="supportPhone">Support Phone</label>
              <input
                id="supportPhone"
                type="text"
                value={form.supportPhone}
                onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
              />
            </div>

            <div className="wood-field">
              <label htmlFor="shippingChargeRupees">Flat Shipping Charge (₹)</label>
              <input
                id="shippingChargeRupees"
                type="number"
                min="0"
                step="1"
                required
                value={form.shippingChargeRupees}
                onChange={(e) => setForm({ ...form, shippingChargeRupees: e.target.value })}
              />
            </div>

            <div className="wood-field">
              <label htmlFor="freeShippingThresholdRupees">Free Shipping Threshold (₹)</label>
              <input
                id="freeShippingThresholdRupees"
                type="number"
                min="0"
                step="1"
                required
                value={form.freeShippingThresholdRupees}
                onChange={(e) => setForm({ ...form, freeShippingThresholdRupees: e.target.value })}
              />
            </div>

            <div className="wood-field wood-col-span-2">
              <label htmlFor="storeAddress">Store Address</label>
              <textarea
                id="storeAddress"
                rows={3}
                value={form.storeAddress}
                onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
              />
            </div>
          </div>

          <div style={{ marginTop: '2.2rem' }}>
            <button type="submit" disabled={saving} className="button button-earthy">
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
};

export default AdminSettingsPage;
