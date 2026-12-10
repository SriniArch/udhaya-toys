import { errorResponse } from './lib/http.js';
import { handleAdminRoutes } from './routes/admin.js';
import { handleAuthRoutes } from './routes/auth.js';
import { handlePublicRoutes } from './routes/public.js';

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function handleSitemap(env, url) {
  const siteUrl = (env.SITE_URL || url.origin).replace(/\/+$/, '');
  const staticPaths = [
    '/',
    '/shop',
    '/featured',
    '/recommended',
    '/about',
    '/contact',
    '/shipping-returns'
  ];

  const categories = await env.DB
    .prepare('SELECT slug FROM categories WHERE is_active = 1')
    .all();
  const products = await env.DB
    .prepare('SELECT slug, updated_at FROM products WHERE is_archived = 0')
    .all();

  const urls = [
    ...staticPaths.map((p) => `<url><loc>${escapeXml(`${siteUrl}${p}`)}</loc><changefreq>weekly</changefreq></url>`),
    ...(categories.results || []).map(
      (c) => `<url><loc>${escapeXml(`${siteUrl}/shop?category=${c.slug}`)}</loc><changefreq>weekly</changefreq></url>`
    ),
    ...(products.results || []).map(
      (p) => `<url><loc>${escapeXml(`${siteUrl}/product/${p.slug}`)}</loc><lastmod>${escapeXml((p.updated_at || '').slice(0, 10))}</lastmod><changefreq>weekly</changefreq></url>`
    )
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}

function handleRobots(env, url) {
  const siteUrl = (env.SITE_URL || url.origin).replace(/\/+$/, '');
  const txt = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`
  ].join('\n');

  return new Response(txt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}

async function handleMedia(env, pathname) {
  const key = decodeURIComponent(pathname.slice('/media/'.length));
  if (!key || key.includes('..')) {
    return new Response('Not found', { status: 404 });
  }
  const object = await env.PRODUCT_IMAGES.get(key);
  if (!object) {
    return new Response('Not found', { status: 404 });
  }
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  if (!headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  }
  return new Response(object.body, { headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    try {
      if (pathname === '/sitemap.xml') {
        return await handleSitemap(env, url);
      }

      if (pathname === '/robots.txt') {
        return handleRobots(env, url);
      }

      if (pathname.startsWith('/media/')) {
        return await handleMedia(env, pathname);
      }

      if (pathname === '/api/admin/auth/google' || pathname === '/auth/google' || pathname === '/auth/google/callback') {
        const res = await handleAuthRoutes(request, env, url);
        if (res) return res;
      }

      if (pathname.startsWith('/api/admin/')) {
        const res = await handleAdminRoutes(request, env, url);
        return res || errorResponse('Admin endpoint not found.', 404, 'NOT_FOUND');
      }

      if (pathname.startsWith('/api/')) {
        const res = await handlePublicRoutes(request, env, url);
        return res || errorResponse('API endpoint not found.', 404, 'NOT_FOUND');
      }

      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }

      return new Response('Not found', { status: 404 });
    } catch (err) {
      console.error('Worker error:', err);
      if (pathname.startsWith('/api/')) {
        return errorResponse('An unexpected server error occurred.', 500, 'INTERNAL_ERROR');
      }
      return new Response('Internal Server Error', { status: 500 });
    }
  }
};
