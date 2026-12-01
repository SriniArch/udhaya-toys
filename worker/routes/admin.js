import {
  generateRandomToken,
  signSessionToken,
  verifyPassword,
  verifySessionToken
} from '../lib/crypto.js';
import {
  buildCookie,
  checkRateLimit,
  CSRF_COOKIE_NAME,
  errorResponse,
  getClientIp,
  isHttpsRequest,
  json,
  parseCookies,
  SESSION_COOKIE_NAME,
  verifyCsrfAndOrigin
} from '../lib/http.js';
import { fetchProductsWithImages, resolveImageUrl, serializeProduct } from '../lib/products.js';
import {
  normalizeIndianMobile,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  sanitizeText,
  slugify
} from '../lib/validation.js';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/svg+xml'
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

async function requireAdmin(request, env) {
  if (!env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 16) {
    return { error: errorResponse('Server session secret is not configured.', 500, 'CONFIG_ERROR') };
  }
  const cookies = parseCookies(request);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) {
    return { error: errorResponse('Authentication required.', 401, 'UNAUTHORIZED') };
  }
  const payload = await verifySessionToken(token, env.ADMIN_SESSION_SECRET);
  if (!payload || !payload.sub || payload.role !== 'ADMIN') {
    return { error: errorResponse('Invalid or expired session.', 401, 'UNAUTHORIZED') };
  }

  const admin = await env.DB
    .prepare('SELECT id, email, name, role, is_active FROM admin_users WHERE id = ?')
    .bind(payload.sub)
    .first();

  if (!admin || !admin.is_active || admin.role !== 'ADMIN') {
    return { error: errorResponse('Admin access revoked.', 403, 'FORBIDDEN') };
  }

  return { admin };
}

function serializeAdminOrder(row, items = []) {
  return {
    id: row.id,
    orderReference: row.order_reference,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerMobile: row.customer_mobile,
    customerEmail: row.customer_email || '',
    shippingAddressLine1: row.shipping_address_line1,
    shippingAddressLine2: row.shipping_address_line2 || '',
    shippingLandmark: row.shipping_landmark || '',
    shippingCity: row.shipping_city,
    shippingState: row.shipping_state,
    shippingPinCode: row.shipping_pin_code,
    customerNotes: row.customer_notes || '',
    orderStatus: row.order_status,
    paymentStatus: row.payment_status,
    subtotalPaise: row.subtotal_paise,
    shippingPaise: row.shipping_paise,
    totalPaise: row.total_paise,
    currency: row.currency,
    orderChannel: row.order_channel,
    shippingProvider: row.shipping_provider || '',
    shippingTrackingNumber: row.shipping_tracking_number || '',
    inventoryReserved: Boolean(row.inventory_reserved),
    confirmedAt: row.confirmed_at || null,
    cancelledAt: row.cancelled_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: items.map((i) => ({
      id: i.id,
      productId: i.product_id,
      sku: i.sku,
      productName: i.product_name,
      unitPricePaise: i.unit_price_paise,
      quantity: i.quantity,
      lineTotalPaise: i.line_total_paise
    }))
  };
}

export async function handleAdminRoutes(request, env, url) {
  const { pathname, searchParams } = url;
  const method = request.method.toUpperCase();

  // POST /api/admin/login
  if (method === 'POST' && pathname === '/api/admin/login') {
    if (!env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 16) {
      return errorResponse('ADMIN_SESSION_SECRET is not configured on the Worker.', 500, 'CONFIG_ERROR');
    }

    const ip = getClientIp(request);
    const rl = await checkRateLimit(env.DB, `admin_login:${ip}`, 10, 900);
    if (!rl.allowed) {
      return errorResponse(
        'Too many login attempts. Please try again in 15 minutes.',
        429,
        'RATE_LIMITED'
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload', 400, 'INVALID_JSON');
    }

    const email = sanitizeText(body?.email || '', 150).toLowerCase();
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!email || !password) {
      return errorResponse('Email and password are required.', 400, 'VALIDATION_ERROR');
    }

    const admin = await env.DB
      .prepare('SELECT id, email, name, password_hash, role, is_active FROM admin_users WHERE LOWER(email) = ?')
      .bind(email)
      .first();

    const valid = admin && admin.is_active && admin.role === 'ADMIN'
      ? await verifyPassword(password, admin.password_hash)
      : false;

    if (!valid) {
      return errorResponse('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    await env.DB
      .prepare("UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?")
      .bind(admin.id)
      .run();

    const token = await signSessionToken(
      { sub: admin.id, email: admin.email, role: admin.role },
      env.ADMIN_SESSION_SECRET,
      60 * 60 * 12
    );
    const csrfToken = generateRandomToken(24);
    const secure = isHttpsRequest(request);

    const headers = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    headers.append('Set-Cookie', buildCookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure,
      sameSite: 'Lax',
      maxAge: 60 * 60 * 12
    }));
    headers.append('Set-Cookie', buildCookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure,
      sameSite: 'Lax',
      maxAge: 60 * 60 * 12
    }));

    return new Response(
      JSON.stringify({
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role
        },
        csrfToken
      }),
      { status: 200, headers }
    );
  }

  // CSRF check for all other mutations under /api/admin/*
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    if (!verifyCsrfAndOrigin(request, env)) {
      return errorResponse('Invalid CSRF token or origin.', 403, 'CSRF_FAILED');
    }
  }

  // POST /api/admin/logout
  if (method === 'POST' && pathname === '/api/admin/logout') {
    const secure = isHttpsRequest(request);
    const headers = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    headers.append('Set-Cookie', buildCookie(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      secure,
      sameSite: 'Lax',
      maxAge: 0
    }));
    headers.append('Set-Cookie', buildCookie(CSRF_COOKIE_NAME, '', {
      httpOnly: false,
      secure,
      sameSite: 'Lax',
      maxAge: 0
    }));
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  }

  // All remaining /api/admin/* endpoints require authenticated ADMIN
  const auth = await requireAdmin(request, env);
  if (auth.error) return auth.error;
  const { admin } = auth;

  // GET /api/admin/me
  if (method === 'GET' && pathname === '/api/admin/me') {
    const cookies = parseCookies(request);
    return json({
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role
      },
      csrfToken: cookies[CSRF_COOKIE_NAME] || ''
    });
  }

  // GET /api/admin/dashboard
  if (method === 'GET' && pathname === '/api/admin/dashboard') {
    const stats = await env.DB
      .prepare(
        `SELECT
           COUNT(*) AS total_orders,
           SUM(CASE WHEN order_status = 'PENDING_CONFIRMATION' THEN 1 ELSE 0 END) AS pending_orders,
           SUM(CASE WHEN order_status IN ('CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED') THEN 1 ELSE 0 END) AS confirmed_orders,
           SUM(CASE WHEN order_status = 'DELIVERED' THEN 1 ELSE 0 END) AS delivered_orders,
           COALESCE(SUM(CASE WHEN order_status != 'CANCELLED' THEN total_paise ELSE 0 END), 0) AS gross_sales_paise,
           COALESCE(SUM(CASE WHEN payment_status = 'PAID' AND order_status != 'CANCELLED' THEN total_paise ELSE 0 END), 0) AS paid_sales_paise
         FROM orders`
      )
      .first();

    const productStats = await env.DB
      .prepare(
        `SELECT
           COUNT(*) AS total_products,
           SUM(CASE WHEN is_archived = 0 THEN 1 ELSE 0 END) AS active_products,
           SUM(CASE WHEN is_archived = 0 AND stock_quantity <= 5 THEN 1 ELSE 0 END) AS low_stock_products
         FROM products`
      )
      .first();

    const recentOrdersResult = await env.DB
      .prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 6')
      .all();

    return json({
      summary: {
        totalOrders: stats?.total_orders || 0,
        pendingOrders: stats?.pending_orders || 0,
        confirmedOrders: stats?.confirmed_orders || 0,
        deliveredOrders: stats?.delivered_orders || 0,
        grossSalesPaise: stats?.gross_sales_paise || 0,
        paidSalesPaise: stats?.paid_sales_paise || 0,
        totalProducts: productStats?.total_products || 0,
        activeProducts: productStats?.active_products || 0,
        lowStockProducts: productStats?.low_stock_products || 0
      },
      recentOrders: (recentOrdersResult.results || []).map((o) => serializeAdminOrder(o))
    });
  }

  // GET /api/admin/orders
  if (method === 'GET' && pathname === '/api/admin/orders') {
    const status = sanitizeText(searchParams.get('status') || '', 40);
    const search = sanitizeText(searchParams.get('search') || '', 100);
    const limit = Math.min(Math.max(1, Number(searchParams.get('limit') || 50)), 100);
    const offset = Math.max(0, Number(searchParams.get('offset') || 0));

    const conditions = [];
    const params = [];
    if (status && ORDER_STATUSES.includes(status)) {
      conditions.push('order_status = ?');
      params.push(status);
    }
    if (search) {
      const like = `%${search.toLowerCase()}%`;
      conditions.push(
        '(LOWER(order_reference) LIKE ? OR LOWER(customer_name) LIKE ? OR customer_mobile LIKE ? OR shipping_pin_code LIKE ?)'
      );
      params.push(like, like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRow = await env.DB
      .prepare(`SELECT COUNT(*) AS total FROM orders ${whereClause}`)
      .bind(...params)
      .first();

    const rows = await env.DB
      .prepare(`SELECT * FROM orders ${whereClause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all();

    const orderRows = rows.results || [];
    if (orderRows.length === 0) {
      return json({ orders: [], total: countRow?.total || 0 });
    }

    const ids = orderRows.map((o) => o.id);
    const placeholders = ids.map(() => '?').join(', ');
    const itemsRows = await env.DB
      .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`)
      .bind(...ids)
      .all();

    const itemsByOrder = new Map();
    for (const item of itemsRows.results || []) {
      if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
      itemsByOrder.get(item.order_id).push(item);
    }

    return json({
      orders: orderRows.map((o) => serializeAdminOrder(o, itemsByOrder.get(o.id) || [])),
      total: countRow?.total || orderRows.length
    });
  }

  // PATCH /api/admin/orders/:id
  if (method === 'PATCH' && pathname.startsWith('/api/admin/orders/')) {
    const orderId = Number(pathname.slice('/api/admin/orders/'.length));
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return errorResponse('Invalid order ID.', 400, 'INVALID_ID');
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload', 400, 'INVALID_JSON');
    }

    const existing = await env.DB
      .prepare('SELECT * FROM orders WHERE id = ?')
      .bind(orderId)
      .first();
    if (!existing) {
      return errorResponse('Order not found.', 404, 'NOT_FOUND');
    }

    const nextOrderStatus = body.orderStatus || existing.order_status;
    const nextPaymentStatus = body.paymentStatus || existing.payment_status;
    const shippingProvider = body.shippingProvider !== undefined
      ? sanitizeText(body.shippingProvider || '', 100) || null
      : existing.shipping_provider;
    const shippingTrackingNumber = body.shippingTrackingNumber !== undefined
      ? sanitizeText(body.shippingTrackingNumber || '', 100) || null
      : existing.shipping_tracking_number;

    if (!ORDER_STATUSES.includes(nextOrderStatus)) {
      return errorResponse('Invalid order status.', 400, 'VALIDATION_ERROR');
    }
    if (!PAYMENT_STATUSES.includes(nextPaymentStatus)) {
      return errorResponse('Invalid payment status.', 400, 'VALIDATION_ERROR');
    }

    const orderItemsResult = await env.DB
      .prepare('SELECT * FROM order_items WHERE order_id = ?')
      .bind(orderId)
      .all();
    const orderItems = orderItemsResult.results || [];

    const confirmingStatuses = new Set(['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']);
    const shouldReserveInventory = !existing.inventory_reserved && confirmingStatuses.has(nextOrderStatus);
    const shouldReleaseInventory = Boolean(existing.inventory_reserved) && nextOrderStatus === 'CANCELLED';

    if (shouldReserveInventory) {
      // Pre-check stock availability for clear error message
      for (const item of orderItems) {
        const prod = await env.DB
          .prepare('SELECT id, name, stock_quantity FROM products WHERE id = ?')
          .bind(item.product_id)
          .first();
        if (!prod || prod.stock_quantity < item.quantity) {
          return errorResponse(
            `Insufficient stock for "${item.product_name}". Available: ${prod?.stock_quantity ?? 0}, needed: ${item.quantity}.`,
            409,
            'INSUFFICIENT_STOCK'
          );
        }
      }

      const statements = [];
      for (const item of orderItems) {
        statements.push(
          env.DB
            .prepare('UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = datetime(\'now\') WHERE id = ?')
            .bind(item.quantity, item.product_id)
        );
        statements.push(
          env.DB
            .prepare(
              `INSERT INTO inventory_movements (product_id, order_id, delta, movement_type, note, created_by_admin_id)
               VALUES (?, ?, ?, 'ORDER_CONFIRM', ?, ?)`
            )
            .bind(
              item.product_id,
              orderId,
              -item.quantity,
              `Reserved for order ${existing.order_reference}`,
              admin.id
            )
        );
      }

      statements.push(
        env.DB
          .prepare(
            `UPDATE orders
             SET order_status = ?,
                 payment_status = ?,
                 shipping_provider = ?,
                 shipping_tracking_number = ?,
                 inventory_reserved = 1,
                 confirmed_at = COALESCE(confirmed_at, datetime('now')),
                 updated_at = datetime('now')
             WHERE id = ? AND inventory_reserved = 0`
          )
          .bind(nextOrderStatus, nextPaymentStatus, shippingProvider, shippingTrackingNumber, orderId)
      );

      try {
        await env.DB.batch(statements);
      } catch (err) {
        return errorResponse(
          'Could not confirm order due to concurrent stock change. Please refresh and try again.',
          409,
          'STOCK_CONFLICT'
        );
      }
    } else if (shouldReleaseInventory) {
      const statements = [];
      for (const item of orderItems) {
        statements.push(
          env.DB
            .prepare('UPDATE products SET stock_quantity = stock_quantity + ?, updated_at = datetime(\'now\') WHERE id = ?')
            .bind(item.quantity, item.product_id)
        );
        statements.push(
          env.DB
            .prepare(
              `INSERT INTO inventory_movements (product_id, order_id, delta, movement_type, note, created_by_admin_id)
               VALUES (?, ?, ?, 'ORDER_CANCEL', ?, ?)`
            )
            .bind(
              item.product_id,
              orderId,
              item.quantity,
              `Restored on cancellation of order ${existing.order_reference}`,
              admin.id
            )
        );
      }

      statements.push(
        env.DB
          .prepare(
            `UPDATE orders
             SET order_status = 'CANCELLED',
                 payment_status = ?,
                 shipping_provider = ?,
                 shipping_tracking_number = ?,
                 inventory_reserved = 0,
                 cancelled_at = COALESCE(cancelled_at, datetime('now')),
                 updated_at = datetime('now')
             WHERE id = ? AND inventory_reserved = 1`
          )
          .bind(nextPaymentStatus, shippingProvider, shippingTrackingNumber, orderId)
      );

      await env.DB.batch(statements);
    } else {
      await env.DB
        .prepare(
          `UPDATE orders
           SET order_status = ?,
               payment_status = ?,
               shipping_provider = ?,
               shipping_tracking_number = ?,
               cancelled_at = CASE WHEN ? = 'CANCELLED' THEN COALESCE(cancelled_at, datetime('now')) ELSE cancelled_at END,
               updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(
          nextOrderStatus,
          nextPaymentStatus,
          shippingProvider,
          shippingTrackingNumber,
          nextOrderStatus,
          orderId
        )
        .run();
    }

    const updated = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
    return json({ order: serializeAdminOrder(updated, orderItems) });
  }

  // GET /api/admin/products
  if (method === 'GET' && pathname === '/api/admin/products') {
    const search = sanitizeText(searchParams.get('search') || '', 100);
    const category = sanitizeText(searchParams.get('category') || '', 80);
    const result = await fetchProductsWithImages(env.DB, env, {
      includeArchived: true,
      search,
      category,
      sort: 'newest',
      limit: 100,
      offset: 0
    });
    return json(result);
  }

  // POST /api/admin/products
  if (method === 'POST' && pathname === '/api/admin/products') {
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload', 400, 'INVALID_JSON');
    }

    const name = sanitizeText(body?.name || '', 120);
    const sku = sanitizeText(body?.sku || '', 60).toUpperCase();
    const slug = slugify(body?.slug || name);
    const categoryId = Number(body?.categoryId);
    const pricePaise = Number(body?.pricePaise);
    const compareAtPricePaise = body?.compareAtPricePaise ? Number(body.compareAtPricePaise) : null;
    const stockQuantity = Number(body?.stockQuantity ?? 0);
    const description = sanitizeText(body?.description || '', 4000);
    const shortDescription = sanitizeText(body?.shortDescription || '', 300);
    const ageLabel = sanitizeText(body?.ageLabel || '2+ Years', 60);
    const ageMinMonths = body?.ageMinMonths !== undefined && body?.ageMinMonths !== '' ? Number(body.ageMinMonths) : null;
    const ageMaxMonths = body?.ageMaxMonths !== undefined && body?.ageMaxMonths !== '' ? Number(body.ageMaxMonths) : null;
    const material = sanitizeText(body?.material || 'Handcrafted solid wood with non-toxic finishes', 300);
    const dimensions = sanitizeText(body?.dimensions || '', 120);
    const weightGrams = body?.weightGrams !== undefined && body?.weightGrams !== '' ? Number(body.weightGrams) : null;
    const careInstructions = sanitizeText(body?.careInstructions || '', 500);
    const learningBenefits = Array.isArray(body?.learningBenefits)
      ? body.learningBenefits.map((b) => sanitizeText(String(b), 120)).filter(Boolean)
      : [];
    const isFeatured = body?.isFeatured ? 1 : 0;
    const isRecommended = body?.isRecommended ? 1 : 0;

    if (!name || !sku || !slug || !Number.isInteger(categoryId) || categoryId <= 0) {
      return errorResponse('Name, SKU, slug, and category are required.', 400, 'VALIDATION_ERROR');
    }
    if (!Number.isInteger(pricePaise) || pricePaise < 0) {
      return errorResponse('Price must be a valid non-negative integer in paise.', 400, 'VALIDATION_ERROR');
    }
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return errorResponse('Stock quantity must be a non-negative integer.', 400, 'VALIDATION_ERROR');
    }
    if (!description) {
      return errorResponse('Product description is required.', 400, 'VALIDATION_ERROR');
    }

    try {
      const insert = await env.DB
        .prepare(
          `INSERT INTO products (
            slug, sku, name, short_description, description, category_id,
            price_paise, compare_at_price_paise, stock_quantity,
            age_min_months, age_max_months, age_label, learning_benefits,
            material, dimensions, weight_grams, care_instructions,
            is_featured, is_recommended, is_archived
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
        )
        .bind(
          slug,
          sku,
          name,
          shortDescription,
          description,
          categoryId,
          pricePaise,
          compareAtPricePaise,
          stockQuantity,
          ageMinMonths,
          ageMaxMonths,
          ageLabel,
          JSON.stringify(learningBenefits),
          material,
          dimensions,
          weightGrams,
          careInstructions,
          isFeatured,
          isRecommended
        )
        .run();

      const productId = insert.meta?.last_row_id;

      if (stockQuantity > 0) {
        await env.DB
          .prepare(
            `INSERT INTO inventory_movements (product_id, delta, movement_type, note, created_by_admin_id)
             VALUES (?, ?, 'RESTOCK', 'Initial stock on product creation', ?)`
          )
          .bind(productId, stockQuantity, admin.id)
          .run();
      }

      const row = await env.DB
        .prepare(
          `SELECT p.*, c.slug AS category_slug, c.name AS category_name
           FROM products p JOIN categories c ON c.id = p.category_id
           WHERE p.id = ?`
        )
        .bind(productId)
        .first();

      return json({ product: serializeProduct(row, [], env) }, 201);
    } catch (err) {
      if (String(err.message || '').includes('UNIQUE')) {
        return errorResponse('A product with this SKU or slug already exists.', 409, 'DUPLICATE_PRODUCT');
      }
      throw err;
    }
  }

  // PUT /api/admin/products/:id
  if (method === 'PUT' && pathname.match(/^\/api\/admin\/products\/\d+$/)) {
    const productId = Number(pathname.slice('/api/admin/products/'.length));
    const existing = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(productId).first();
    if (!existing) {
      return errorResponse('Product not found.', 404, 'NOT_FOUND');
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload', 400, 'INVALID_JSON');
    }

    const name = sanitizeText(body?.name ?? existing.name, 120);
    const sku = sanitizeText(body?.sku ?? existing.sku, 60).toUpperCase();
    const slug = slugify(body?.slug ?? existing.slug);
    const categoryId = Number(body?.categoryId ?? existing.category_id);
    const pricePaise = Number(body?.pricePaise ?? existing.price_paise);
    const compareAtPricePaise = body?.compareAtPricePaise !== undefined
      ? (body.compareAtPricePaise ? Number(body.compareAtPricePaise) : null)
      : existing.compare_at_price_paise;
    const stockQuantity = Number(body?.stockQuantity ?? existing.stock_quantity);
    const description = sanitizeText(body?.description ?? existing.description, 4000);
    const shortDescription = sanitizeText(body?.shortDescription ?? existing.short_description ?? '', 300);
    const ageLabel = sanitizeText(body?.ageLabel ?? existing.age_label, 60);
    const ageMinMonths = body?.ageMinMonths !== undefined
      ? (body.ageMinMonths !== '' && body.ageMinMonths !== null ? Number(body.ageMinMonths) : null)
      : existing.age_min_months;
    const ageMaxMonths = body?.ageMaxMonths !== undefined
      ? (body.ageMaxMonths !== '' && body.ageMaxMonths !== null ? Number(body.ageMaxMonths) : null)
      : existing.age_max_months;
    const material = sanitizeText(body?.material ?? existing.material, 300);
    const dimensions = sanitizeText(body?.dimensions ?? existing.dimensions ?? '', 120);
    const weightGrams = body?.weightGrams !== undefined
      ? (body.weightGrams !== '' && body.weightGrams !== null ? Number(body.weightGrams) : null)
      : existing.weight_grams;
    const careInstructions = sanitizeText(body?.careInstructions ?? existing.care_instructions ?? '', 500);
    const learningBenefits = Array.isArray(body?.learningBenefits)
      ? JSON.stringify(body.learningBenefits.map((b) => sanitizeText(String(b), 120)).filter(Boolean))
      : existing.learning_benefits;
    const isFeatured = body?.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : existing.is_featured;
    const isRecommended = body?.isRecommended !== undefined ? (body.isRecommended ? 1 : 0) : existing.is_recommended;
    const isArchived = body?.isArchived !== undefined ? (body.isArchived ? 1 : 0) : existing.is_archived;

    if (!name || !sku || !slug || !Number.isInteger(pricePaise) || pricePaise < 0 || !Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return errorResponse('Invalid product fields.', 400, 'VALIDATION_ERROR');
    }

    try {
      await env.DB
        .prepare(
          `UPDATE products SET
            slug = ?, sku = ?, name = ?, short_description = ?, description = ?, category_id = ?,
            price_paise = ?, compare_at_price_paise = ?, stock_quantity = ?,
            age_min_months = ?, age_max_months = ?, age_label = ?, learning_benefits = ?,
            material = ?, dimensions = ?, weight_grams = ?, care_instructions = ?,
            is_featured = ?, is_recommended = ?, is_archived = ?, updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(
          slug, sku, name, shortDescription, description, categoryId,
          pricePaise, compareAtPricePaise, stockQuantity,
          ageMinMonths, ageMaxMonths, ageLabel, learningBenefits,
          material, dimensions, weightGrams, careInstructions,
          isFeatured, isRecommended, isArchived, productId
        )
        .run();

      const delta = stockQuantity - existing.stock_quantity;
      if (delta !== 0) {
        await env.DB
          .prepare(
            `INSERT INTO inventory_movements (product_id, delta, movement_type, note, created_by_admin_id)
             VALUES (?, ?, 'ADJUSTMENT', 'Manual stock update by admin', ?)`
          )
          .bind(productId, delta, admin.id)
          .run();
      }

      const row = await env.DB
        .prepare(
          `SELECT p.*, c.slug AS category_slug, c.name AS category_name
           FROM products p JOIN categories c ON c.id = p.category_id
           WHERE p.id = ?`
        )
        .bind(productId)
        .first();
      const imgs = await env.DB
        .prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC, id ASC')
        .bind(productId)
        .all();

      return json({ product: serializeProduct(row, imgs.results || [], env) });
    } catch (err) {
      if (String(err.message || '').includes('UNIQUE')) {
        return errorResponse('SKU or slug already in use by another product.', 409, 'DUPLICATE_PRODUCT');
      }
      throw err;
    }
  }

  // DELETE /api/admin/products/:id (Archive product)
  if (method === 'DELETE' && pathname.match(/^\/api\/admin\/products\/\d+$/)) {
    const productId = Number(pathname.slice('/api/admin/products/'.length));
    const existing = await env.DB.prepare('SELECT id, is_archived FROM products WHERE id = ?').bind(productId).first();
    if (!existing) {
      return errorResponse('Product not found.', 404, 'NOT_FOUND');
    }

    await env.DB
      .prepare("UPDATE products SET is_archived = 1, updated_at = datetime('now') WHERE id = ?")
      .bind(productId)
      .run();

    return json({ ok: true, id: productId, isArchived: true });
  }

  // POST /api/admin/products/:id/images
  if (method === 'POST' && pathname.match(/^\/api\/admin\/products\/\d+\/images$/)) {
    const productId = Number(pathname.split('/')[4]);
    const product = await env.DB.prepare('SELECT id, name, slug FROM products WHERE id = ?').bind(productId).first();
    if (!product) {
      return errorResponse('Product not found.', 404, 'NOT_FOUND');
    }

    const formData = await request.formData();
    const files = formData.getAll('images');
    const singleFile = formData.get('image');
    const uploadFiles = [...files, ...(singleFile ? [singleFile] : [])].filter(
      (f) => f && typeof f === 'object' && typeof f.arrayBuffer === 'function'
    );

    if (uploadFiles.length === 0) {
      return errorResponse('Please select at least one image file to upload.', 400, 'VALIDATION_ERROR');
    }

    const existingCountRow = await env.DB
      .prepare('SELECT COUNT(*) AS cnt FROM product_images WHERE product_id = ?')
      .bind(productId)
      .first();
    let sortOrder = existingCountRow?.cnt || 0;
    const altTextBase = sanitizeText(String(formData.get('altText') || product.name), 150);

    for (const file of uploadFiles) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        return errorResponse(`Unsupported image type: ${file.type}. Use JPEG, PNG, WebP, or AVIF.`, 400, 'INVALID_FILE_TYPE');
      }
      if (file.size > MAX_IMAGE_BYTES) {
        return errorResponse('Each image must be 5 MB or smaller.', 400, 'FILE_TOO_LARGE');
      }
    }

    for (const file of uploadFiles) {
      const ext = file.type === 'image/png' ? 'png'
        : file.type === 'image/webp' ? 'webp'
          : file.type === 'image/avif' ? 'avif'
            : file.type === 'image/svg+xml' ? 'svg'
              : 'jpg';
      const r2Key = `products/${product.slug}/${Date.now()}-${generateRandomToken(6)}.${ext}`;
      const buffer = await file.arrayBuffer();

      await env.PRODUCT_IMAGES.put(r2Key, buffer, {
        httpMetadata: {
          contentType: file.type,
          cacheControl: 'public, max-age=31536000, immutable'
        }
      });

      const isPrimary = sortOrder === 0 ? 1 : 0;
      const publicUrl = resolveImageUrl(r2Key, '', env);

      await env.DB
        .prepare(
          `INSERT INTO product_images (product_id, r2_key, url, alt_text, sort_order, is_primary)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(productId, r2Key, publicUrl, altTextBase, sortOrder, isPrimary)
        .run();

      sortOrder += 1;
    }

    const imgs = await env.DB
      .prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC, id ASC')
      .bind(productId)
      .all();

    return json({
      images: (imgs.results || []).map((img) => ({
        id: img.id,
        productId: img.product_id,
        r2Key: img.r2_key,
        url: resolveImageUrl(img.r2_key, img.url, env),
        altText: img.alt_text || product.name,
        sortOrder: img.sort_order,
        isPrimary: Boolean(img.is_primary)
      }))
    }, 201);
  }

  // PATCH /api/admin/products/:id/images/reorder
  if (method === 'PATCH' && pathname.match(/^\/api\/admin\/products\/\d+\/images\/reorder$/)) {
    const productId = Number(pathname.split('/')[4]);
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload', 400, 'INVALID_JSON');
    }
    const imageIds = Array.isArray(body?.imageIds) ? body.imageIds.map(Number) : [];
    if (imageIds.length === 0) {
      return errorResponse('imageIds array is required.', 400, 'VALIDATION_ERROR');
    }

    const statements = imageIds.map((imgId, index) => env.DB
      .prepare('UPDATE product_images SET sort_order = ?, is_primary = ? WHERE id = ? AND product_id = ?')
      .bind(index, index === 0 ? 1 : 0, imgId, productId));
    await env.DB.batch(statements);

    return json({ ok: true });
  }

  // DELETE /api/admin/products/:id/images/:imageId
  if (method === 'DELETE' && pathname.match(/^\/api\/admin\/products\/\d+\/images\/\d+$/)) {
    const parts = pathname.split('/');
    const productId = Number(parts[4]);
    const imageId = Number(parts[6]);
    const image = await env.DB
      .prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?')
      .bind(imageId, productId)
      .first();

    if (!image) {
      return errorResponse('Image not found.', 404, 'NOT_FOUND');
    }

    if (image.r2_key && !image.r2_key.startsWith('seed/')) {
      await env.PRODUCT_IMAGES.delete(image.r2_key);
    }

    await env.DB.prepare('DELETE FROM product_images WHERE id = ?').bind(imageId).run();

    if (image.is_primary) {
      const nextImg = await env.DB
        .prepare('SELECT id FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1')
        .bind(productId)
        .first();
      if (nextImg) {
        await env.DB.prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?').bind(nextImg.id).run();
      }
    }

    return json({ ok: true });
  }

  // GET /api/admin/settings
  if (method === 'GET' && pathname === '/api/admin/settings') {
    const settings = await env.DB.prepare('SELECT * FROM store_settings WHERE id = 1').first();
    return json({
      settings: {
        storeName: settings?.store_name || 'Udhaya Wooden Toys',
        whatsappNumber: settings?.whatsapp_number || '919876543210',
        contactEmail: settings?.contact_email || 'hello@udhayatoys.in',
        supportPhone: settings?.support_phone || '+91 98765 43210',
        shippingChargePaise: settings?.shipping_charge_paise ?? 9900,
        freeShippingThresholdPaise: settings?.free_shipping_threshold_paise ?? 149900,
        storeAddress: settings?.store_address || ''
      }
    });
  }

  // PUT /api/admin/settings
  if (method === 'PUT' && pathname === '/api/admin/settings') {
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON payload', 400, 'INVALID_JSON');
    }

    const storeName = sanitizeText(body?.storeName || '', 120);
    const rawWa = String(body?.whatsappNumber || '').replace(/\D/g, '');
    const whatsappNumber = rawWa.length === 10 && normalizeIndianMobile(rawWa)
      ? `91${rawWa}`
      : rawWa;
    const contactEmail = sanitizeText(body?.contactEmail || '', 150);
    const supportPhone = sanitizeText(body?.supportPhone || '', 40);
    const shippingChargePaise = Number(body?.shippingChargePaise ?? 0);
    const freeShippingThresholdPaise = Number(body?.freeShippingThresholdPaise ?? 0);
    const storeAddress = sanitizeText(body?.storeAddress || '', 400);

    if (!storeName || whatsappNumber.length < 10 || !contactEmail) {
      return errorResponse('Store name, valid WhatsApp number, and contact email are required.', 400, 'VALIDATION_ERROR');
    }
    if (!Number.isInteger(shippingChargePaise) || shippingChargePaise < 0 || !Number.isInteger(freeShippingThresholdPaise) || freeShippingThresholdPaise < 0) {
      return errorResponse('Shipping charge and threshold must be non-negative integers in paise.', 400, 'VALIDATION_ERROR');
    }

    await env.DB
      .prepare(
        `UPDATE store_settings SET
          store_name = ?,
          whatsapp_number = ?,
          contact_email = ?,
          support_phone = ?,
          shipping_charge_paise = ?,
          free_shipping_threshold_paise = ?,
          store_address = ?,
          updated_at = datetime('now')
         WHERE id = 1`
      )
      .bind(
        storeName,
        whatsappNumber,
        contactEmail,
        supportPhone,
        shippingChargePaise,
        freeShippingThresholdPaise,
        storeAddress
      )
      .run();

    return json({
      settings: {
        storeName,
        whatsappNumber,
        contactEmail,
        supportPhone,
        shippingChargePaise,
        freeShippingThresholdPaise,
        storeAddress
      }
    });
  }

  return null;
}
