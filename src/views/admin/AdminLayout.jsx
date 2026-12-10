import {
  ADMIN_DASHBOARD,
  ADMIN_LOGIN,
  ADMIN_ORDERS,
  ADMIN_PRODUCTS,
  ADMIN_SETTINGS,
  HOME
} from '@/constants/routes';
import { adminLogout, fetchAdminMe } from '@/services/api';
import PropType from 'prop-types';
import React, { useEffect, useState } from 'react';
import { Link, NavLink, useHistory } from 'react-router-dom';

const AdminLayout = ({ children }) => {
  const history = useHistory();
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchAdminMe()
      .then((res) => {
        if (mounted) {
          setAdmin(res.admin);
          setChecking(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setChecking(false);
          history.replace(ADMIN_LOGIN);
        }
      });
    return () => {
      mounted = false;
    };
  }, [history]);

  const handleLogout = async () => {
    try {
      await adminLogout();
    } catch {
      // ignore
    }
    history.replace(ADMIN_LOGIN);
  };

  if (checking) {
    return (
      <div className="wood-admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontSize: '1.6rem' }}>Verifying admin session...</p>
      </div>
    );
  }

  if (!admin) return null;

  return (
    <div className="wood-admin-shell">
      <header className="wood-admin-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '2.4rem', flexWrap: 'wrap' }}>
          <Link to={ADMIN_DASHBOARD} style={{ display: 'inline-flex', alignItems: 'center', gap: '1rem', fontFamily: 'Cormorant Garamond, serif', fontSize: '2.2rem', fontWeight: 700 }}>
            <span className="brand-badge" style={{ width: '3.2rem', height: '3.2rem' }}>
              <img src="/assets/logo.jpg" alt="Udhaya Toys logo" />
            </span>
            <span>Udhaya Toys Admin</span>
          </Link>
          <nav style={{ display: 'flex', gap: '1.8rem', flexWrap: 'wrap' }}>
            <NavLink activeClassName="is-active" to={ADMIN_DASHBOARD}>Dashboard</NavLink>
            <NavLink activeClassName="is-active" to={ADMIN_ORDERS}>Orders</NavLink>
            <NavLink activeClassName="is-active" to={ADMIN_PRODUCTS}>Products</NavLink>
            <NavLink activeClassName="is-active" to={ADMIN_SETTINGS}>Settings</NavLink>
          </nav>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.4rem' }}>
          <span style={{ fontSize: '1.3rem', color: '#d7c7b5' }}>{admin.email}</span>
          <Link to={HOME} style={{ fontSize: '1.3rem' }}>Storefront ↗</Link>
          <button
            type="button"
            onClick={handleLogout}
            className="button button-small"
            style={{ background: '#b86b43', borderColor: '#b86b43' }}
          >
            Sign Out
          </button>
        </div>
      </header>
      <main className="wood-admin-main">
        {children}
      </main>
    </div>
  );
};

AdminLayout.propTypes = {
  children: PropType.node.isRequired
};

export default AdminLayout;
