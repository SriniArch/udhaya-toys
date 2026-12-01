import { calculateTotalPaise, displayActionMessage, displayMoney } from '@/helpers/utils';
import { useDocumentTitle, useScrollTop } from '@/hooks';
import { addQtyItem, clearBasket, minusQtyItem, removeFromBasket } from '@/redux/actions/basketActions';
import { createOrder, fetchPublicSettings } from '@/services/api';
import { SHOP } from '@/constants/routes';
import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal', 'Chandigarh', 'Puducherry', 'Jammu and Kashmir'
];

const CheckoutPage = () => {
  useDocumentTitle('Checkout & WhatsApp Order | Udhaya Wooden Toys');
  useScrollTop();

  const basket = useSelector((state) => state.basket);
  const dispatch = useDispatch();

  const [settings, setSettings] = useState({
    storeName: 'Udhaya Wooden Toys',
    shippingChargePaise: 9900,
    freeShippingThresholdPaise: 149900
  });
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [form, setForm] = useState({
    customerName: '',
    customerMobile: '',
    customerEmail: '',
    addressLine1: '',
    addressLine2: '',
    landmark: '',
    city: '',
    state: 'Karnataka',
    pinCode: '',
    customerNotes: ''
  });

  useEffect(() => {
    fetchPublicSettings()
      .then((res) => {
        if (res?.settings) setSettings(res.settings);
      })
      .catch(() => {});
  }, []);

  const subtotalPaise = useMemo(() => calculateTotalPaise(basket), [basket]);
  const shippingPaise = subtotalPaise === 0
    ? 0
    : subtotalPaise >= (settings.freeShippingThresholdPaise ?? 149900)
      ? 0
      : (settings.shippingChargePaise ?? 9900);
  const totalPaise = subtotalPaise + shippingPaise;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (basket.length === 0 || submitting) return;

    setSubmitting(true);
    setServerError('');
    setFieldErrors({});

    try {
      const result = await createOrder({
        ...form,
        idempotencyKey,
        items: basket.map((item) => ({
          productId: item.id,
          quantity: item.quantity || 1
        }))
      });

      setConfirmedOrder(result);
      dispatch(clearBasket());
      setIdempotencyKey(makeIdempotencyKey());
      displayActionMessage('Order enquiry saved! Please send the WhatsApp message to complete.', 'success');

      if (result.whatsappUrl) {
        window.open(result.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setServerError(err.message || 'Could not submit your order. Please check your details.');
      if (err.details) {
        setFieldErrors(err.details);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="content">
        <div style={{ maxWidth: '76rem', margin: '0 auto', padding: '0 2.4rem' }}>
          <div className="wood-card">
            <span className="wood-pill" style={{ marginBottom: '1.2rem' }}>
              Status: Pending Confirmation ({confirmedOrder.orderReference})
            </span>
            <h1 style={{ fontSize: '3.6rem', margin: '0 0 1rem' }}>
              One Final Step: Send Your WhatsApp Enquiry
            </h1>
            <p style={{ fontSize: '1.55rem', lineHeight: 1.65, color: '#5c493c' }}>
              Your order reference <strong>{confirmedOrder.orderReference}</strong> has been saved.
              Please note: <strong>your order is not confirmed until you send the pre-filled WhatsApp message</strong> to our team and we verify stock &amp; share payment details.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.2rem', margin: '2.4rem 0' }}>
              <a
                href={confirmedOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="button button-whatsapp"
                style={{ textDecoration: 'none' }}
              >
                Open WhatsApp &amp; Send Order Message
              </a>
              <Link
                to={`/order/${confirmedOrder.orderReference}`}
                className="button button-border button-border-gray"
              >
                View Order Status
              </Link>
              <Link to={SHOP} className="button button-border button-border-gray">
                Continue Shopping
              </Link>
            </div>

            <div style={{ background: '#fbf7f0', border: '1px solid #e4d7c5', borderRadius: '12px', padding: '1.8rem' }}>
              <h3 style={{ marginTop: 0, fontSize: '2rem' }}>Order Summary</h3>
              {confirmedOrder.items.map((item) => (
                <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0', fontSize: '1.4rem' }}>
                  <span>{item.productName} ({item.sku}) × {item.quantity}</span>
                  <strong>{displayMoney(item.lineTotalPaise)}</strong>
                </div>
              ))}
              <hr style={{ border: 'none', borderTop: '1px solid #e4d7c5', margin: '1rem 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.4rem', marginBottom: '0.4rem' }}>
                <span>Subtotal</span>
                <span>{displayMoney(confirmedOrder.subtotalPaise)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.4rem', marginBottom: '0.8rem' }}>
                <span>Shipping</span>
                <span>{confirmedOrder.shippingPaise === 0 ? 'FREE' : displayMoney(confirmedOrder.shippingPaise)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.7rem', fontWeight: 700 }}>
                <span>Total</span>
                <span>{displayMoney(confirmedOrder.totalPaise)}</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="content">
      <div style={{ maxWidth: '120rem', margin: '0 auto', padding: '0 2.4rem' }}>
        <h1 style={{ fontSize: '4rem', margin: '0 0 0.6rem' }}>Complete Your Order via WhatsApp</h1>
        <p style={{ fontSize: '1.5rem', color: '#6d594b', marginBottom: '3rem' }}>
          No online card payment required right now. Submit your delivery details to generate an order reference and send your order directly to us on WhatsApp.
        </p>

        {basket.length === 0 ? (
          <div className="wood-card text-center" style={{ padding: '5rem 2rem' }}>
            <h2 style={{ marginTop: 0 }}>Your cart is empty</h2>
            <p style={{ fontSize: '1.5rem', color: '#6d594b' }}>
              Add handcrafted wooden toys to your cart before checking out.
            </p>
            <Link to={SHOP} className="button button-earthy">
              Browse Wooden Toys
            </Link>
          </div>
        ) : (
          <div className="wood-checkout-grid">
            <form className="wood-card" onSubmit={handleSubmit} noValidate>
              <h2 style={{ fontSize: '2.6rem', marginTop: 0, marginBottom: '2rem' }}>
                Customer &amp; Delivery Details
              </h2>

              {serverError && (
                <div style={{ background: '#f8e2df', color: '#8f2d23', padding: '1.2rem 1.4rem', borderRadius: '10px', marginBottom: '1.8rem', fontSize: '1.4rem' }}>
                  {serverError}
                </div>
              )}

              <div className="wood-form-grid">
                <div className="wood-field">
                  <label htmlFor="customerName">Full Name *</label>
                  <input
                    id="customerName"
                    name="customerName"
                    type="text"
                    required
                    value={form.customerName}
                    onChange={handleChange}
                    placeholder="e.g. Ananya Krishnan"
                  />
                  {fieldErrors.customerName && <span className="wood-error">{fieldErrors.customerName}</span>}
                </div>

                <div className="wood-field">
                  <label htmlFor="customerMobile">Mobile Number (WhatsApp) *</label>
                  <input
                    id="customerMobile"
                    name="customerMobile"
                    type="tel"
                    required
                    value={form.customerMobile}
                    onChange={handleChange}
                    placeholder="10-digit mobile e.g. 9876543210"
                  />
                  {fieldErrors.customerMobile && <span className="wood-error">{fieldErrors.customerMobile}</span>}
                </div>

                <div className="wood-field wood-col-span-2">
                  <label htmlFor="customerEmail">Email Address (optional)</label>
                  <input
                    id="customerEmail"
                    name="customerEmail"
                    type="email"
                    value={form.customerEmail}
                    onChange={handleChange}
                    placeholder="For order updates"
                  />
                  {fieldErrors.customerEmail && <span className="wood-error">{fieldErrors.customerEmail}</span>}
                </div>

                <div className="wood-field wood-col-span-2">
                  <label htmlFor="addressLine1">Address Line 1 (Flat / House No., Street) *</label>
                  <input
                    id="addressLine1"
                    name="addressLine1"
                    type="text"
                    required
                    value={form.addressLine1}
                    onChange={handleChange}
                    placeholder="e.g. 14, 2nd Cross, Indiranagar"
                  />
                  {fieldErrors.addressLine1 && <span className="wood-error">{fieldErrors.addressLine1}</span>}
                </div>

                <div className="wood-field">
                  <label htmlFor="addressLine2">Address Line 2 (Area / Locality)</label>
                  <input
                    id="addressLine2"
                    name="addressLine2"
                    type="text"
                    value={form.addressLine2}
                    onChange={handleChange}
                    placeholder="Apartment or locality"
                  />
                </div>

                <div className="wood-field">
                  <label htmlFor="landmark">Landmark (optional)</label>
                  <input
                    id="landmark"
                    name="landmark"
                    type="text"
                    value={form.landmark}
                    onChange={handleChange}
                    placeholder="Near park, temple, etc."
                  />
                </div>

                <div className="wood-field">
                  <label htmlFor="city">City / Town *</label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    required
                    value={form.city}
                    onChange={handleChange}
                    placeholder="e.g. Bengaluru"
                  />
                  {fieldErrors.city && <span className="wood-error">{fieldErrors.city}</span>}
                </div>

                <div className="wood-field">
                  <label htmlFor="state">State *</label>
                  <select
                    id="state"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  {fieldErrors.state && <span className="wood-error">{fieldErrors.state}</span>}
                </div>

                <div className="wood-field">
                  <label htmlFor="pinCode">PIN Code *</label>
                  <input
                    id="pinCode"
                    name="pinCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={form.pinCode}
                    onChange={handleChange}
                    placeholder="6-digit PIN e.g. 560038"
                  />
                  {fieldErrors.pinCode && <span className="wood-error">{fieldErrors.pinCode}</span>}
                </div>

                <div className="wood-field wood-col-span-2">
                  <label htmlFor="customerNotes">Gift Note / Delivery Instructions (optional)</label>
                  <textarea
                    id="customerNotes"
                    name="customerNotes"
                    rows={3}
                    value={form.customerNotes}
                    onChange={handleChange}
                    placeholder="Any gift message or delivery preference"
                  />
                </div>
              </div>

              <div style={{ marginTop: '2.4rem' }}>
                <button
                  type="submit"
                  disabled={submitting}
                  className="button button-whatsapp"
                  style={{ width: '100%' }}
                >
                  {submitting ? 'Creating Order Reference...' : 'Place Order & Open WhatsApp'}
                </button>
                <p style={{ fontSize: '1.25rem', color: '#877567', marginTop: '1rem', textAlign: 'center' }}>
                  You will be redirected to WhatsApp with your prefilled order summary. Please send the message in WhatsApp to complete your enquiry.
                </p>
              </div>
            </form>

            <aside className="wood-card">
              <h2 style={{ fontSize: '2.4rem', marginTop: 0, marginBottom: '1.6rem' }}>
                Order Summary
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem', marginBottom: '2rem' }}>
                {basket.map((item) => (
                  <div key={item.id} style={{ display: 'flex', gap: '1.2rem', alignItems: 'center', borderBottom: '1px solid #f0e6d8', paddingBottom: '1.2rem' }}>
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{ width: '6.4rem', height: '6.4rem', objectFit: 'cover', borderRadius: '10px', background: '#fbf7f0' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '1.45rem' }}>{item.name}</div>
                      <div style={{ fontSize: '1.2rem', color: '#877567' }}>SKU: {item.sku}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginTop: '0.6rem' }}>
                        <button
                          type="button"
                          onClick={() => dispatch(minusQtyItem(item.id))}
                          style={{ padding: '0.2rem 0.8rem', borderRadius: '6px', border: '1px solid #e4d7c5', background: '#fff', cursor: 'pointer' }}
                        >
                          −
                        </button>
                        <span style={{ fontSize: '1.35rem', fontWeight: 600 }}>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => dispatch(addQtyItem(item.id))}
                          style={{ padding: '0.2rem 0.8rem', borderRadius: '6px', border: '1px solid #e4d7c5', background: '#fff', cursor: 'pointer' }}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => dispatch(removeFromBasket(item.id))}
                          style={{ marginLeft: 'auto', border: 'none', background: 'transparent', color: '#b94a3e', fontSize: '1.25rem', cursor: 'pointer' }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1.45rem' }}>
                      {displayMoney((item.pricePaise || 0) * (item.quantity || 1))}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.45rem', marginBottom: '0.8rem' }}>
                <span>Subtotal</span>
                <span>{displayMoney(subtotalPaise)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.45rem', marginBottom: '1rem' }}>
                <span>Shipping</span>
                <span>{shippingPaise === 0 ? 'FREE' : displayMoney(shippingPaise)}</span>
              </div>
              {shippingPaise > 0 && settings.freeShippingThresholdPaise > 0 && (
                <p style={{ fontSize: '1.25rem', color: '#557148', margin: '0 0 1rem' }}>
                  Free shipping on orders above {displayMoney(settings.freeShippingThresholdPaise)}
                </p>
              )}
              <hr style={{ border: 'none', borderTop: '1px solid #e4d7c5', margin: '1.2rem 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.9rem', fontWeight: 700 }}>
                <span>Estimated Total</span>
                <span>{displayMoney(totalPaise)}</span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
};

export default CheckoutPage;
