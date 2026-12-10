import {
  constantTimeEqual,
  generateRandomToken,
  sha256Base64Url,
  signSessionToken,
  verifySessionToken
} from '../lib/crypto.js';
import {
  buildCookie,
  checkRateLimit,
  CSRF_COOKIE_NAME,
  getClientIp,
  isHttpsRequest,
  parseCookies,
  SESSION_COOKIE_NAME
} from '../lib/http.js';

const OAUTH_STATE_COOKIE_NAME = 'uwt_oauth_state';
const OAUTH_STATE_TTL_SECONDS = 600;
const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12;

function redirectResponse(location, cookies = []) {
  const headers = new Headers({
    Location: location,
    'Cache-Control': 'no-store'
  });
  for (const cookie of cookies) {
    headers.append('Set-Cookie', cookie);
  }
  return new Response(null, { status: 302, headers });
}

function loginErrorRedirect(url, code, cookies = []) {
  const target = new URL('/admin/login', url.origin);
  target.searchParams.set('error', code);
  return redirectResponse(target.toString(), cookies);
}

function clearOAuthStateCookie(secure) {
  return buildCookie(OAUTH_STATE_COOKIE_NAME, '', {
    httpOnly: true,
    secure,
    sameSite: 'Lax',
    maxAge: 0
  });
}

function resolveRedirectUri(env, url) {
  const configured = typeof env.REDIRECT_URI === 'string' ? env.REDIRECT_URI.trim() : '';
  return configured || `${url.origin}/auth/google/callback`;
}

function isConfiguredAdminEmail(email, env) {
  if (!env.ADMIN_EMAILS || typeof env.ADMIN_EMAILS !== 'string') return false;
  const allowed = env.ADMIN_EMAILS
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email);
}

async function handleGoogleAuthStart(request, env, url) {
  if (!env.CLIENT_ID || !env.CLIENT_SECRET || !env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 16) {
    return loginErrorRedirect(url, 'oauth_not_configured');
  }

  const state = generateRandomToken(24);
  const codeVerifier = generateRandomToken(32);
  const codeChallenge = await sha256Base64Url(codeVerifier);
  const stateToken = await signSessionToken(
    { state, codeVerifier },
    env.ADMIN_SESSION_SECRET,
    OAUTH_STATE_TTL_SECONDS
  );

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', env.CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', resolveRedirectUri(env, url));
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('prompt', 'select_account');

  const secure = isHttpsRequest(request);
  const stateCookie = buildCookie(OAUTH_STATE_COOKIE_NAME, stateToken, {
    httpOnly: true,
    secure,
    sameSite: 'Lax',
    maxAge: OAUTH_STATE_TTL_SECONDS
  });

  return redirectResponse(authUrl.toString(), [stateCookie]);
}

async function handleGoogleAuthCallback(request, env, url) {
  const secure = isHttpsRequest(request);
  const clearState = clearOAuthStateCookie(secure);

  if (!env.CLIENT_ID || !env.CLIENT_SECRET || !env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 16) {
    return loginErrorRedirect(url, 'oauth_not_configured', [clearState]);
  }

  const ip = getClientIp(request);
  const rl = await checkRateLimit(env.DB, `admin_oauth:${ip}`, 20, 900);
  if (!rl.allowed) {
    return loginErrorRedirect(url, 'rate_limited', [clearState]);
  }

  const oauthError = url.searchParams.get('error');
  if (oauthError) {
    return loginErrorRedirect(url, 'access_denied', [clearState]);
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) {
    return loginErrorRedirect(url, 'invalid_callback', [clearState]);
  }

  const cookies = parseCookies(request);
  const stateCookie = cookies[OAUTH_STATE_COOKIE_NAME];
  const statePayload = await verifySessionToken(stateCookie, env.ADMIN_SESSION_SECRET);
  if (!statePayload || !statePayload.state || !constantTimeEqual(statePayload.state, state)) {
    return loginErrorRedirect(url, 'invalid_state', [clearState]);
  }

  const tokenParams = new URLSearchParams({
    code,
    client_id: env.CLIENT_ID,
    client_secret: env.CLIENT_SECRET,
    redirect_uri: resolveRedirectUri(env, url),
    grant_type: 'authorization_code'
  });
  if (statePayload.codeVerifier) {
    tokenParams.set('code_verifier', statePayload.codeVerifier);
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenParams.toString()
  });

  if (!tokenRes.ok) {
    return loginErrorRedirect(url, 'token_exchange_failed', [clearState]);
  }

  const tokenData = await tokenRes.json();
  if (!tokenData?.access_token) {
    return loginErrorRedirect(url, 'token_exchange_failed', [clearState]);
  }

  const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` }
  });

  if (!userInfoRes.ok) {
    return loginErrorRedirect(url, 'userinfo_failed', [clearState]);
  }

  const userInfo = await userInfoRes.json();
  const email = typeof userInfo?.email === 'string' ? userInfo.email.trim().toLowerCase() : '';
  if (!email || userInfo?.email_verified !== true) {
    return loginErrorRedirect(url, 'email_unverified', [clearState]);
  }

  let admin = await env.DB
    .prepare('SELECT id, email, name, role, is_active FROM admin_users WHERE LOWER(email) = ?')
    .bind(email)
    .first();

  if (!admin && isConfiguredAdminEmail(email, env)) {
    const displayName = typeof userInfo.name === 'string' && userInfo.name.trim()
      ? userInfo.name.trim().slice(0, 120)
      : email.split('@')[0];

    await env.DB
      .prepare(
        `INSERT INTO admin_users (email, name, password_hash, role, is_active)
         VALUES (?, ?, '', 'ADMIN', 1)`
      )
      .bind(email, displayName)
      .run();

    admin = await env.DB
      .prepare('SELECT id, email, name, role, is_active FROM admin_users WHERE LOWER(email) = ?')
      .bind(email)
      .first();
  }

  if (!admin || !admin.is_active || admin.role !== 'ADMIN') {
    return loginErrorRedirect(url, 'unauthorized', [clearState]);
  }

  await env.DB
    .prepare("UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?")
    .bind(admin.id)
    .run();

  const sessionToken = await signSessionToken(
    { sub: admin.id, email: admin.email, role: admin.role },
    env.ADMIN_SESSION_SECRET,
    ADMIN_SESSION_TTL_SECONDS
  );
  const csrfToken = generateRandomToken(24);

  const sessionCookie = buildCookie(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure,
    sameSite: 'Lax',
    maxAge: ADMIN_SESSION_TTL_SECONDS
  });
  const csrfCookie = buildCookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure,
    sameSite: 'Lax',
    maxAge: ADMIN_SESSION_TTL_SECONDS
  });

  const dashboardUrl = new URL('/admin/dashboard', url.origin);
  return redirectResponse(dashboardUrl.toString(), [clearState, sessionCookie, csrfCookie]);
}

export async function handleAuthRoutes(request, env, url) {
  const { pathname } = url;
  const method = request.method.toUpperCase();

  if (method === 'GET' && (pathname === '/api/admin/auth/google' || pathname === '/auth/google')) {
    return handleGoogleAuthStart(request, env, url);
  }

  if (method === 'GET' && pathname === '/auth/google/callback') {
    return handleGoogleAuthCallback(request, env, url);
  }

  return null;
}
