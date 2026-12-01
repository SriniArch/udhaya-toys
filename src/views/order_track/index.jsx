import { SHOP } from '@/constants/routes';
import { displayDate, displayMoney } from '@/helpers/utils';
import { useDocumentTitle, useScrollTop } from '@/hooks';
import { fetchOrderByReference } from '@/services/api';
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

const OrderTrackPage = () => {
  const { reference } = useParams();
  useDocumentTitle(`Order ${reference} | Udhaya Wooden Toys`);
  useScrollTop();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchOrderByReference(reference)
      .then((res) => {
        setOrder(res.order);
        setError('');
      })
      .catch((err) => setError(err.message || 'Order not found.'))
      .finally(() => setLoading(false));
  }, [reference]);

  return (
    <main className="content">
      <div style={{ maxWidth: '76rem', margin: '0 auto', padding: '0 2.4rem' }}>
        {loading && <div className="wood-card">Loading order status...</div>}
        {error && !loading && (
          <div className="wood-card text-center">
            <h2>Order Not Found</h2>
            <p style={{ fontSize: '1.5rem', color: '#6d594b' }}>{error}</p>
            <Link to={SHOP} className="button button-earthy">Return to Shop</Link>
          </div>
        )}
        {order && !loading && (
          <div className="wood-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
              <div>
                <h1 style={{ fontSize: '3.4rem', margin: '0 0 0.4rem' }}>{order.orderReference}</h1>
                <p style={{ fontSize: '1.4rem', color: '#877567', margin: 0 }}>
                  Placed on {displayDate(order.createdAt)} · Destination: {order.shippingCity}, {order.shippingState}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                <span className={`wood-status-badge status-${order.orderStatus}`}>
                  {order.orderStatus.replace(/_/g, ' ')}
                </span>
                <span className={`wood-status-badge status-${order.paymentStatus}`}>
                  {order.paymentStatus}
                </span>
              </div>
            </div>

            {order.shippingTrackingNumber && (
              <div style={{ background: '#fbf7f0', border: '1px solid #e4d7c5', borderRadius: '10px', padding: '1.4rem', marginBottom: '2rem', fontSize: '1.4rem' }}>
                <strong>Tracking:</strong> {order.shippingProvider ? `${order.shippingProvider} — ` : ''}{order.shippingTrackingNumber}
              </div>
            )}

            <h3 style={{ fontSize: '2.2rem', marginBottom: '1rem' }}>Items</h3>
            {order.items.map((item) => (
              <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.8rem 0', borderBottom: '1px solid #f0e6d8', fontSize: '1.45rem' }}>
                <span>{item.productName} ({item.sku}) × {item.quantity}</span>
                <strong>{displayMoney(item.lineTotalPaise)}</strong>
              </div>
            ))}

            <div style={{ marginTop: '1.6rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span>
                <span>{displayMoney(order.subtotalPaise)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Shipping</span>
                <span>{order.shippingPaise === 0 ? 'FREE' : displayMoney(order.shippingPaise)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.8rem', marginTop: '0.6rem' }}>
                <span>Total</span>
                <span>{displayMoney(order.totalPaise)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};

export default OrderTrackPage;
