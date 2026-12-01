import { displayActionMessage, displayDate, displayMoney } from '@/helpers/utils';
import { useDocumentTitle } from '@/hooks';
import { fetchAdminOrders, updateAdminOrder } from '@/services/api';
import React, { useEffect, useState } from 'react';
import AdminLayout from '../AdminLayout';

const ORDER_STATUSES = [
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED'
];

const PAYMENT_STATUSES = ['UNPAID', 'PAID', 'REFUNDED'];

const AdminOrdersPage = () => {
  useDocumentTitle('Orders | Udhaya Toys Admin');
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminOrders({ status: statusFilter, search, limit: 100 });
      setOrders(res.orders || []);
    } catch (err) {
      displayActionMessage(err.message || 'Failed to load orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const handleUpdateOrder = async (orderId, updates) => {
    setSavingId(orderId);
    try {
      const res = await updateAdminOrder(orderId, updates);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(res.order);
      }
      displayActionMessage('Order updated.', 'success');
    } catch (err) {
      displayActionMessage(err.message || 'Could not update order.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AdminLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.2rem', flexWrap: 'wrap', gap: '1.2rem' }}>
        <h1 style={{ fontSize: '3.6rem', margin: 0 }}>Order Management</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadOrders();
          }}
          style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}
        >
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '0.9rem 1.2rem', borderRadius: '10px', border: '1px solid #e4d7c5', fontSize: '1.35rem' }}
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Search ref, name, mobile, PIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: '0.9rem 1.2rem', borderRadius: '10px', border: '1px solid #e4d7c5', fontSize: '1.35rem', minWidth: '24rem' }}
          />
          <button type="submit" className="button button-small button-earthy">Search</button>
        </form>
      </div>

      <div className="wood-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Order Status</th>
              <th>Payment</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>Loading orders...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>No orders found.</td></tr>
            ) : orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <strong>{order.orderReference}</strong>
                  <div style={{ fontSize: '1.2rem', color: '#877567' }}>{displayDate(order.createdAt)}</div>
                </td>
                <td>
                  <strong>{order.customerName}</strong>
                  <div style={{ fontSize: '1.2rem', color: '#6d594b' }}>+91 {order.customerMobile}</div>
                  <div style={{ fontSize: '1.2rem', color: '#877567' }}>{order.shippingCity}, {order.shippingPinCode}</div>
                </td>
                <td>{order.items.reduce((s, i) => s + i.quantity, 0)} pcs</td>
                <td><strong>{displayMoney(order.totalPaise)}</strong></td>
                <td>
                  <select
                    disabled={savingId === order.id}
                    value={order.orderStatus}
                    onChange={(e) => handleUpdateOrder(order.id, { orderStatus: e.target.value })}
                    style={{ padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #e4d7c5', fontSize: '1.25rem' }}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    disabled={savingId === order.id}
                    value={order.paymentStatus}
                    onChange={(e) => handleUpdateOrder(order.id, { paymentStatus: e.target.value })}
                    style={{ padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #e4d7c5', fontSize: '1.25rem' }}
                  >
                    {PAYMENT_STATUSES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    className="button button-border button-border-gray button-small"
                    onClick={() => setSelectedOrder(order)}
                  >
                    Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="wood-card" style={{ marginTop: '2.8rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.6rem' }}>
            <h2 style={{ margin: 0, fontSize: '2.8rem' }}>
              Order {selectedOrder.orderReference}
            </h2>
            <button
              type="button"
              className="button button-border button-border-gray button-small"
              onClick={() => setSelectedOrder(null)}
            >
              Close
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(26rem, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
            <div>
              <h4 style={{ marginTop: 0 }}>Customer &amp; Delivery</h4>
              <p style={{ fontSize: '1.4rem', lineHeight: 1.6 }}>
                <strong>{selectedOrder.customerName}</strong><br />
                Mobile: +91 {selectedOrder.customerMobile}<br />
                {selectedOrder.customerEmail && <>Email: {selectedOrder.customerEmail}<br /></>}
                {selectedOrder.shippingAddressLine1}<br />
                {selectedOrder.shippingAddressLine2 && <>{selectedOrder.shippingAddressLine2}<br /></>}
                {selectedOrder.shippingLandmark && <>Landmark: {selectedOrder.shippingLandmark}<br /></>}
                {selectedOrder.shippingCity}, {selectedOrder.shippingState} — {selectedOrder.shippingPinCode}
              </p>
              {selectedOrder.customerNotes && (
                <p style={{ fontSize: '1.35rem', color: '#6e4b32' }}>
                  <strong>Customer Note:</strong> {selectedOrder.customerNotes}
                </p>
              )}
            </div>

            <div>
              <h4 style={{ marginTop: 0 }}>Quick Actions</h4>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.4rem' }}>
                {selectedOrder.orderStatus === 'PENDING_CONFIRMATION' && (
                  <button
                    type="button"
                    disabled={savingId === selectedOrder.id}
                    className="button button-earthy button-small"
                    onClick={() => handleUpdateOrder(selectedOrder.id, { orderStatus: 'CONFIRMED' })}
                  >
                    Confirm Order &amp; Reserve Stock
                  </button>
                )}
                {selectedOrder.orderStatus !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={savingId === selectedOrder.id}
                    className="button button-border button-border-gray button-small"
                    onClick={() => handleUpdateOrder(selectedOrder.id, { orderStatus: 'CANCELLED' })}
                  >
                    Cancel Order
                  </button>
                )}
              </div>
              <p style={{ fontSize: '1.3rem', color: '#877567' }}>
                Inventory Reserved: <strong>{selectedOrder.inventoryReserved ? 'Yes' : 'No (pending confirmation)'}</strong>
              </p>
            </div>
          </div>

          <h4>Order Items</h4>
          {selectedOrder.items.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.8rem 0', borderBottom: '1px solid #f0e6d8', fontSize: '1.45rem' }}>
              <span>{item.productName} (SKU: {item.sku}) × {item.quantity}</span>
              <strong>{displayMoney(item.lineTotalPaise)}</strong>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.45rem', marginTop: '1rem' }}>
            <span>Subtotal: {displayMoney(selectedOrder.subtotalPaise)}</span>
            <span>Shipping: {displayMoney(selectedOrder.shippingPaise)}</span>
            <strong>Total: {displayMoney(selectedOrder.totalPaise)}</strong>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminOrdersPage;
