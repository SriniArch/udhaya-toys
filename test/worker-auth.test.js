import { afterEach, describe, expect, it, vi } from 'vitest';
import { signSessionToken, verifySessionToken } from '../worker/lib/crypto.js';
import { handleAuthRoutes } from '../worker/routes/auth.js';

const SECRET = 'test-session-secret-at-least-32-chars-long';

function createMockDb({ adminRow = null, rateLimitRow = null } = {}) {
  const insertedAdmins = [];
  const updatedLogins = [];

  return {
    insertedAdmins,
    updatedLogins,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (sql.includes('FROM rate_limits')) {
                return rateLimitRow;
              }
              if (sql.includes('FROM admin_users')) {
                const email = String(args[0] || '').toLowerCase();
                if (adminRow && adminRow.email.toLowerCase() === email) {
                  return adminRow;
                }
                const inserted = insertedAdmins.find((a) => a.email.toLowerCase() === email);
                return inserted || null;
              }
              return null;
            },
            async run() {
              if (sql.includes('INSERT INTO admin_users')) {
                insertedAdmins.push({
                  id: 99,
                  email: args[0],
                  name: args[1],
                  role: 'ADMIN',
                  is_active: 1
                });
              }
              if (sql.includes('UPDATE admin_users SET last_login_at')) {
                updatedLogins.push(args[0]);
              }
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
}

function createEnv(overrides = {}) {
  return {
    ADMIN_SESSION_SECRET: SECRET,
    CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
    CLIENT_SECRET: 'test-client-secret',
    REDIRECT_URI: 'https://udhayatoys.com/auth/google/callback',
    DB: createMockDb(),
    ...overrides
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Google OAuth worker routes', () => {
  it('redirects to Google OAuth with PKCE and sets state cookie', async () => {
    const env = createEnv();
    const url = new URL('https://udhayatoys.com/api/admin/auth/google');
    const res = await handleAuthRoutes(new Request(url), env, url);

    expect(res.status).toBe(302);
    const location = new URL(res.headers.get('Location'));
    expect(location.origin).toBe('https://accounts.google.com');
    expect(location.pathname).toBe('/o/oauth2/v2/auth');
    expect(location.searchParams.get('client_id')).toBe(env.CLIENT_ID);
    expect(location.searchParams.get('redirect_uri')).toBe(env.REDIRECT_URI);
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
    expect(location.searchParams.get('state')).toBeTruthy();

    const setCookie = res.headers.get('Set-Cookie') || '';
    expect(setCookie).toContain('uwt_oauth_state=');
    expect(setCookie).toContain('HttpOnly');
  });

  it('rejects callback when state cookie does not match query state', async () => {
    const env = createEnv();
    const stateToken = await signSessionToken(
      { state: 'expected-state', codeVerifier: 'verifier-123' },
      SECRET,
      600
    );
    const url = new URL('https://udhayatoys.com/auth/google/callback?code=abc&state=wrong-state');
    const req = new Request(url, {
      headers: { Cookie: `uwt_oauth_state=${encodeURIComponent(stateToken)}` }
    });

    const res = await handleAuthRoutes(req, env, url);
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('https://udhayatoys.com/admin/login?error=invalid_state');
  });

  it('rejects verified Google user who is not an active admin', async () => {
    const env = createEnv({ DB: createMockDb({ adminRow: null }) });
    const stateToken = await signSessionToken(
      { state: 'valid-state', codeVerifier: 'verifier-123' },
      SECRET,
      600
    );

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'gtok' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        email: 'stranger@gmail.com',
        email_verified: true,
        name: 'Stranger'
      }), { status: 200 })));

    const url = new URL('https://udhayatoys.com/auth/google/callback?code=auth-code&state=valid-state');
    const req = new Request(url, {
      headers: { Cookie: `uwt_oauth_state=${encodeURIComponent(stateToken)}` }
    });

    const res = await handleAuthRoutes(req, env, url);
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('https://udhayatoys.com/admin/login?error=unauthorized');
  });

  it('logs in an active admin_users record and sets session + CSRF cookies', async () => {
    const db = createMockDb({
      adminRow: {
        id: 7,
        email: 'admin@udhayatoys.in',
        name: 'Udhaya Admin',
        role: 'ADMIN',
        is_active: 1
      }
    });
    const env = createEnv({ DB: db });
    const stateToken = await signSessionToken(
      { state: 'valid-state', codeVerifier: 'verifier-123' },
      SECRET,
      600
    );

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'gtok' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        email: 'admin@udhayatoys.in',
        email_verified: true,
        name: 'Udhaya Admin'
      }), { status: 200 })));

    const url = new URL('https://udhayatoys.com/auth/google/callback?code=auth-code&state=valid-state');
    const req = new Request(url, {
      headers: { Cookie: `uwt_oauth_state=${encodeURIComponent(stateToken)}` }
    });

    const res = await handleAuthRoutes(req, env, url);
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('https://udhayatoys.com/admin/dashboard');
    expect(db.updatedLogins).toEqual([7]);

    const cookies = res.headers.getSetCookie();
    const sessionCookie = cookies.find((c) => c.startsWith('uwt_admin_session='));
    const csrfCookie = cookies.find((c) => c.startsWith('uwt_csrf='));
    expect(sessionCookie).toBeTruthy();
    expect(csrfCookie).toBeTruthy();

    const rawSession = decodeURIComponent(sessionCookie.split(';')[0].split('=')[1]);
    const payload = await verifySessionToken(rawSession, SECRET);
    expect(payload.sub).toBe(7);
    expect(payload.email).toBe('admin@udhayatoys.in');
    expect(payload.role).toBe('ADMIN');
  });

  it('auto-provisions admin when email is listed in ADMIN_EMAILS', async () => {
    const db = createMockDb({ adminRow: null });
    const env = createEnv({
      DB: db,
      ADMIN_EMAILS: 'owner@udhayatoys.com, admin@udhayatoys.in'
    });
    const stateToken = await signSessionToken(
      { state: 'valid-state', codeVerifier: 'verifier-123' },
      SECRET,
      600
    );

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'gtok' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        email: 'owner@udhayatoys.com',
        email_verified: true,
        name: 'Store Owner'
      }), { status: 200 })));

    const url = new URL('https://udhayatoys.com/auth/google/callback?code=auth-code&state=valid-state');
    const req = new Request(url, {
      headers: { Cookie: `uwt_oauth_state=${encodeURIComponent(stateToken)}` }
    });

    const res = await handleAuthRoutes(req, env, url);
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('https://udhayatoys.com/admin/dashboard');
    expect(db.insertedAdmins).toHaveLength(1);
    expect(db.insertedAdmins[0].email).toBe('owner@udhayatoys.com');
  });
});
