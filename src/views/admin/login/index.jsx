import { ADMIN_DASHBOARD, HOME } from '@/constants/routes';
import { useDocumentTitle } from '@/hooks';
import { fetchAdminMe, getAdminGoogleLoginUrl } from '@/services/api';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';

const OAUTH_ERROR_MESSAGES = {
  access_denied: 'Google sign-in was cancelled or denied.',
  unauthorized: 'This Google account is not authorized for store administration.',
  email_unverified: 'Your Google account email must be verified to sign in.',
  invalid_state: 'Sign-in session expired or did not match. Please try again.',
  invalid_callback: 'Invalid sign-in response from Google. Please try again.',
  token_exchange_failed: 'Could not complete sign-in with Google. Please try again.',
  userinfo_failed: 'Could not fetch your Google profile details. Please try again.',
  oauth_not_configured: 'Google authentication is not configured on the server.',
  rate_limited: 'Too many sign-in attempts. Please try again in 15 minutes.'
};

const AdminLoginPage = () => {
  useDocumentTitle('Admin Sign In | Udhaya Wooden Toys');
  const history = useHistory();
  const location = useLocation();
  const [checking, setChecking] = useState(true);

  const error = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const code = params.get('error');
    if (!code) return '';
    return OAUTH_ERROR_MESSAGES[code] || 'Sign-in failed. Please try again.';
  }, [location.search]);

  useEffect(() => {
    let mounted = true;
    fetchAdminMe()
      .then(() => {
        if (mounted) history.replace(ADMIN_DASHBOARD);
      })
      .catch(() => {
        if (mounted) setChecking(false);
      });
    return () => {
      mounted = false;
    };
  }, [history]);

  return (
    <div className="wood-admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2.4rem' }}>
      <div className="wood-card" style={{ width: '100%', maxWidth: '44rem' }}>
        <h1 style={{ fontSize: '3.4rem', margin: '0 0 0.6rem' }}>Store Admin</h1>
        <p style={{ fontSize: '1.45rem', color: '#6d594b', marginBottom: '2.4rem' }}>
          Sign in with your authorized Google account to manage orders, inventory, and store settings.
        </p>

        {error && (
          <div
            role="alert"
            style={{
              background: '#f8e2df',
              color: '#8f2d23',
              padding: '1.1rem 1.4rem',
              borderRadius: '10px',
              marginBottom: '1.6rem',
              fontSize: '1.35rem'
            }}
          >
            {error}
          </div>
        )}

        <a
          href={getAdminGoogleLoginUrl()}
          className="button button-earthy"
          aria-disabled={checking}
          style={{
            width: '100%',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            textDecoration: 'none',
            opacity: checking ? 0.7 : 1,
            pointerEvents: checking ? 'none' : 'auto'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#ffffff"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          <span>{checking ? 'Checking Session...' : 'Sign in with Google'}</span>
        </a>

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
