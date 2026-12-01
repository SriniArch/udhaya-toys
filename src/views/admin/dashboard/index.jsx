import { ADMIN_ORDERS, ADMIN_PRODUCTS } from '@/constants/routes';
import { displayDate, displayMoney } from '@/helpers/utils';
import { useDocumentTitle } from '@/hooks';
import { fetchAdminDashboard } from '@/services/api';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../AdminLayout';

const Dashboard = () => {
  useDocumentTitle('Dashboard | Udhaya Toys Admin');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminDashboard()
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Failed to load dashboard.'));
  }, []);

  const summary = data?.summary || {};
  const recentOrders = data?.recentOrders || [];

  return (
    <AdminLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.4rem', flexWrap: 'wrap', gap: '1.2rem' }}>
        <h1 style={{ fontSize: '3.6rem', margin: 0 }}>Dashboard Overview</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to={ADMIN_ORDERS} className="button button-border button-border-gray button-small">
            Manage Orders
          </Link>
          <Link to={ADMIN_PRODUCTS} className="button button-earthy button-small">
            Manage Products
          </Link>
        </div>
      </div>

      {error && (
        <div className="wood-card" style={{ color: '#8f2d23', marginBottom: '2rem' }}>{error}</div>
      )}

      <div className="wood-stats-grid">
        <div className="wood-stat-card">
          <div className="wood-stat-label">Total Orders</div>
          <div className="wood-stat-value">{summary.totalOrders ?? '—'}</div>
        </div>
        <div className="wood-stat-card">
          <div className="wood-stat-label">Pending Confirmation</div>
          <div className="wood-stat-value" style={{ color: '#b86b43' }}>{summary.pendingOrders ?? '—'}</div>
        </div>
        <div className="wood-stat-card">
          <div className="wood-stat-label">Confirmed &amp; Active</div>
          <div className="wood-stat-value" style={{ color: '#557148' }}>{summary.confirmedOrders ?? '—'}</div>
        </div>
        <div className="wood-stat-card">
          <div className="wood-stat-label">Gross Sales (Non-Cancelled)</div>
          <div className="wood-stat-value">{summary.grossSalesPaise !== undefined ? displayMoney(summary.grossSalesPaise) : '—'}</div>
        </div>
        <div className="wood-stat-card">
          <div className="wood-stat-label">Paid Revenue</div>
          <div className="wood-stat-value">{summary.paidSalesPaise !== undefined ? displayMoney(summary.paidSalesPaise) : '—'}</div>
        </div>
        <div className="wood-stat-card">
          <div className="wood-stat-label">Low Stock Toys (≤ 5)</div>
          <div className="wood-stat-value">{summary.lowStockProducts ?? '—'}</div>
        </div>
      </div>

      <h2 style={{ fontSize: '2.6rem', marginBottom: '1.4rem' }}>Recent Orders</h2>
      <div className="wood-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Customer</th>
              <th>City</th>
              <th>Total</th>
              <th>Order Status</th>
              <th>Payment</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>
                  No orders yet. Orders placed via WhatsApp checkout will appear here.
                </td>
              </tr>
            ) : recentOrders.map((order) => (
              <tr key={order.id}>
                <td><strong>{order.orderReference}</strong></td>
                <td>
                  {order.customerName}
                  <div style={{ fontSize: '1.2rem', color: '#877567' }}>+91 {order.customerMobile}</div>
                </td>
                <td>{order.shippingCity}, {order.shippingPinCode}</td>
                <td><strong>{displayMoney(order.totalPaise)}</strong></td>
                <td>
                  <span className={`wood-status-badge status-${order.orderStatus}`}>
                    {order.orderStatus.replace(/_/g, ' ')}
                  </span>
                </td>
                <td>
                  <span className={`wood-status-badge status-${order.paymentStatus}`}>
                    {order.paymentStatus}
                  </span>
                </td>
                <td>{displayDate(order.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
