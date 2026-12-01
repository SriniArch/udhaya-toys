import { constantTimeEqual } from './crypto.js';

export const SESSION_COOKIE_NAME = 'uwt_admin_session';
export const CSRF_COOKIE_NAME = 'uwt_csrf';

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

export function errorResponse(message, status = 400, code = 'BAD_REQUEST', details = null) {
  const body = { error: { message, code } };
  if (details) body.error.details = details;
  return json(body, status);
}

export function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (name) {
      try {
        cookies[name] = decodeURIComponent(val);
      } catch {
        cookies[name] = val;
      }
    }
  }
  return cookies;
}

export function isHttpsRequest(request) {
  const url = new URL(request.url);
  if (url.protocol === 'https:') return true;
  const proto = request.headers.get('X-Forwarded-Proto');
  return proto === 'https';
}

export function buildCookie(name, value, {
  httpOnly = true,
  secure = true,
  sameSite = 'Lax',
  maxAge = 60 * 60 * 12,
  path = '/'
} = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, `SameSite=${sameSite}`];
  if (typeof maxAge === 'number') parts.push(`Max-Age=${maxAge}`);
  if (httpOnly) parts.push('HttpOnly');
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function getClientIp(request) {
  return (
    request.headers.get('CF-Connecting-IP')
    || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim()
    || '127.0.0.1'
  );
}

export function verifyCsrfAndOrigin(request, env) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const origin = request.headers.get('Origin');
  const reqUrl = new URL(request.url);
  if (origin) {
    const allowed = [reqUrl.origin];
    if (env.ALLOWED_ORIGINS) {
      for (const item of env.ALLOWED_ORIGINS.split(',')) {
        const trimmed = item.trim();
        if (trimmed) allowed.push(trimmed);
      }
    }
    if (!allowed.includes(origin)) {
      return false;
    }
  }

  const cookies = parseCookies(request);
  const csrfCookie = cookies[CSRF_COOKIE_NAME];
  const csrfHeader = request.headers.get('X-CSRF-Token');
  if (!csrfCookie || !csrfHeader) return false;
  return constantTimeEqual(csrfCookie, csrfHeader);
}

export async function checkRateLimit(db, key, maxRequests, windowSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const existing = await db
    .prepare('SELECT count, window_start FROM rate_limits WHERE key = ?')
    .bind(key)
    .first();

  if (!existing || now - existing.window_start >= windowSeconds) {
    await db
      .prepare(
        'INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start'
      )
      .bind(key, now)
      .run();
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfter: Math.max(1, windowSeconds - (now - existing.window_start))
    };
  }

  await db
    .prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?')
    .bind(key)
    .run();

  return { allowed: true, remaining: maxRequests - existing.count - 1 };
}
