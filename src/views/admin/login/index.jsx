import { ADMIN_DASHBOARD, HOME } from '@/constants/routes';
import { useDocumentTitle } from '@/hooks';
import { adminLogin, fetchAdminMe } from '@/services/api';
import React, { useEffect, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';

const AdminLoginPage = () => {
  useDocumentTitle('Admin Sign In | Udhaya Wooden Toys');
  const history = useHistory();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminMe()
      .then(() => history.replace(ADMIN_DASHBOARD))
      .catch(() => {});
  }, [history]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminLogin(email, password);
      history.replace(ADMIN_DASHBOARD);
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wood-admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2.4rem' }}>
      <div className="wood-card" style={{ width: '100%', maxWidth: '44rem' }}>
        <h1 style={{ fontSize: '3.4rem', margin: '0 0 0.6rem' }}>Store Admin</h1>
        <p style={{ fontSize: '1.45rem', color: '#6d594b', marginBottom: '2.4rem' }}>
          Sign in with your administrator credentials to manage orders, inventory, and store settings.
        </p>

        {error && (
          <div style={{ background: '#f8e2df', color: '#8f2d23', padding: '1.1rem 1.4rem', borderRadius: '10px', marginBottom: '1.6rem', fontSize: '1.35rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.6rem' }}>
          <div className="wood-field">
            <label htmlFor="admin-email">Email</label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@udhayatoys.in"
            />
          </div>
          <div className="wood-field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="button button-earthy"
            style={{ width: '100%' }}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <Link to={HOME} style={{ fontSize: '1.35rem', color: '#6e4b32' }}>
            ← Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
