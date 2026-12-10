import { checkRateLimit, errorResponse, getClientIp, json } from '../lib/http.js';
import { fetchProductsWithImages, serializeProduct } from '../lib/products.js';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  generateOrderReference,
  sanitizeText,
  validateOrderPayload
} from '../lib/validation.js';

export async function handlePublicRoutes(request, env, url) {
  const { pathname, searchParams } = url;
  const method = request.method.toUpperCase();

  // GET /api/products
  if (method === 'GET' && pathname === '/api/products') {
    const category = sanitizeText(searchParams.get('category') || '', 80);
    const search = sanitizeText(searchParams.get('search') || '', 100);
    const featured = searchParams.get('featured') === 'true' ? true : null;
    const recommended = searchParams.get('recommended') === 'true' ? true : null;
    const minPriceParam = searchParams.get('minPrice');
    const maxPriceParam = searchParams.get('maxPrice');
    const ageGroup = sanitizeText(searchParams.get('age') || '', 20);
    const inStockOnly = searchParams.get('inStock') === 'true';
    const sort = sanitizeText(searchParams.get('sort') || 'featured', 30);
    const limit = Number(searchParams.get('limit') || 50);
    const offset = Number(searchParams.get('offset') || 0);

    const minPricePaise = minPriceParam !== null && minPriceParam !== '' ? Number(minPriceParam) : null;
    const maxPricePaise = maxPriceParam !== null && maxPriceParam !== '' ? Number(maxPriceParam) : null;

    const result = await fetchProductsWithImages(env.DB, env, {
      includeArchived: false,
      category,
      search,
      featured,
      recommended,
      minPricePaise,
      maxPricePaise,
      ageGroup,
      inStockOnly,
      sort,
      limit,
      offset
    });

    return json(result);
  }

  // GET /api/products/:slug
  if (method === 'GET' && pathname.startsWith('/api/products/')) {
    const slug = decodeURIComponent(pathname.slice('/api/products/'.length));
    if (!slug || slug.includes('/')) {
      return errorResponse('Product not found', 404, 'NOT_FOUND');
    }

    const row = await env.DB
      .prepare(
        `SELECT p.*, c.slug AS category_slug, c.name AS category_name
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.slug = ? AND p.is_archived = 0`
      )
      .bind(slug)
      .first();

    if (!row) {
      return errorResponse('Product not found', 404, 'NOT_FOUND');
    }

    const imagesResult = await env.DB
      .prepare(
        `SELECT * FROM product_images
         WHERE product_id = ?
         ORDER BY is_primary DESC, sort_order ASC, id ASC`
      )
      .bind(row.id)
      .all();

    return json({ product: serializeProduct(row, imagesResult.results || [], env) });
  }

  // GET /api/categories
  if (method === 'GET' && pathname === '/api/categories') {
    const rows = await env.DB
      .prepare(
        `SELECT c.id, c.slug, c.name, c.description, c.image_url, c.sort_order,
                COUNT(p.id) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id AND p.is_archived = 0
         WHERE c.is_active = 1
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.name ASC`
      )
      .all();

    const categories = (rows.results || []).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description || '',
      imageUrl: c.image_url || null,
      sortOrder: c.sort_order,
      productCount: c.product_count
    }));

    return json({ categories });
  }

  // GET /api/settings/public
  if (method === 'GET' && pathname === '/api/settings/public') {
    const settings = await env.DB
      .prepare(
        `SELECT store_name, whatsapp_number, contact_email, support_phone,
                shipping_charge_paise, free_shipping_threshold_paise, store_address
         FROM store_settings WHERE id = 1`
      )
      .first();

    return json({
      settings: {
        storeName: settings?.store_name || 'Udhaya Wooden Toys',
        whatsappNumber: settings?.whatsapp_number || '919994243899',
        contactEmail: settings?.contact_email || 'udhayawoodentoys@gmail.com',
        supportPhone: settings?.support_phone || '+91 99942 43899',
        shippingChargePaise: settings?.shipping_charge_paise ?? 9900,
        freeShippingThresholdPaise: settings?.free_shipping_threshold_paise ?? 149900,
        storeAddress: settings?.store_address || ''
      }
    });
  }

  // POST /api/orders
  if (method === 'POST' && pathname === '/api/orders') {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(env.DB, `order:${ip}`, 15, 600);
    if (!rl.allowed) {
      return errorResponse(
        'Too many order attempts. Please wait a few minutes and try again.',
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

    const validation = validateOrderPayload(body);
    if (!validation.valid) {
      return errorResponse('Please check your order details.', 400, 'VALIDATION_ERROR', validation.errors);
    }

    const payload = validation.data;

    // Idempotency check
    if (payload.idempotencyKey) {
      const existingOrder = await env.DB
        .prepare('SELECT * FROM orders WHERE idempotency_key = ?')
        .bind(payload.idempotencyKey)
        .first();

      if (existingOrder) {
        const existingItems = await env.DB
          .prepare('SELECT * FROM order_items WHERE order_id = ?')
          .bind(existingOrder.id)
          .all();

        const settings = await env.DB
          .prepare('SELECT store_name, whatsapp_number FROM store_settings WHERE id = 1')
          .first();

        const message = existingOrder.whatsapp_message || '';
        return json({
          idempotent: true,
          orderReference: existingOrder.order_reference,
          orderStatus: existingOrder.order_status,
          paymentStatus: existingOrder.payment_status,
          subtotalPaise: existingOrder.subtotal_paise,
          shippingPaise: existingOrder.shipping_paise,
          totalPaise: existingOrder.total_paise,
          whatsappMessage: message,
          whatsappUrl: buildWhatsAppUrl(settings?.whatsapp_number || '919994243899', message),
          items: (existingItems.results || []).map((i) => ({
            productId: i.product_id,
            sku: i.sku,
            productName: i.product_name,
            unitPricePaise: i.unit_price_paise,
            quantity: i.quantity,
            lineTotalPaise: i.line_total_paise
          }))
        });
      }
    }

    // Fetch products from D1 (never trust browser prices)
    const productIds = payload.items.map((i) => i.productId);
    const placeholders = productIds.map(() => '?').join(', ');
    const productRows = await env.DB
      .prepare(
        `SELECT id, sku, name, price_paise, stock_quantity, is_archived
         FROM products
         WHERE id IN (${placeholders})`
      )
      .bind(...productIds)
      .all();

    const productMap = new Map();
    for (const p of productRows.results || []) {
      productMap.set(p.id, p);
    }

    const resolvedItems = [];
    let subtotalPaise = 0;

    for (const reqItem of payload.items) {
      const product = productMap.get(reqItem.productId);
      if (!product || product.is_archived) {
        return errorResponse(
          'One or more selected toys are no longer available.',
          400,
          'PRODUCT_UNAVAILABLE'
        );
      }
      if (product.stock_quantity < reqItem.quantity) {
        return errorResponse(
          `Only ${product.stock_quantity} unit(s) of "${product.name}" currently available.`,
          409,
          'INSUFFICIENT_STOCK',
          { productId: product.id, available: product.stock_quantity }
        );
      }
      const lineTotalPaise = product.price_paise * reqItem.quantity;
      subtotalPaise += lineTotalPaise;
      resolvedItems.push({
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        unitPricePaise: product.price_paise,
        quantity: reqItem.quantity,
        lineTotalPaise
      });
    }

    const settings = await env.DB
      .prepare(
        `SELECT store_name, whatsapp_number, shipping_charge_paise, free_shipping_threshold_paise
         FROM store_settings WHERE id = 1`
      )
      .first();

    const shippingChargePaise = settings?.shipping_charge_paise ?? 9900;
    const freeThresholdPaise = settings?.free_shipping_threshold_paise ?? 149900;
    const shippingPaise = subtotalPaise >= freeThresholdPaise ? 0 : shippingChargePaise;
    const totalPaise = subtotalPaise + shippingPaise;
    const orderReference = generateOrderReference();

    const whatsappMessage = buildWhatsAppOrderMessage({
      orderReference,
      items: resolvedItems,
      subtotalPaise,
      shippingPaise,
      totalPaise,
      customer: payload,
      storeName: settings?.store_name || 'Udhaya Wooden Toys'
    });

    // Create customer + order + order_items in D1 (do NOT decrement stock yet)
    const customerInsert = await env.DB
      .prepare(
        `INSERT INTO customers (name, mobile, email, address_line1, address_line2, landmark, city, state, pin_code)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        payload.customerName,
        payload.customerMobile,
        payload.customerEmail,
        payload.addressLine1,
        payload.addressLine2,
        payload.landmark,
        payload.city,
        payload.state,
        payload.pinCode
      )
      .run();

    const customerId = customerInsert.meta?.last_row_id;

    const orderInsert = await env.DB
      .prepare(
        `INSERT INTO orders (
          order_reference, idempotency_key, customer_id,
          customer_name, customer_mobile, customer_email,
          shipping_address_line1, shipping_address_line2, shipping_landmark,
          shipping_city, shipping_state, shipping_pin_code, customer_notes,
          order_status, payment_status,
          subtotal_paise, shipping_paise, total_paise, currency,
          order_channel, whatsapp_message, inventory_reserved
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_CONFIRMATION', 'UNPAID', ?, ?, ?, 'INR', 'WHATSAPP', ?, 0)`
      )
      .bind(
        orderReference,
        payload.idempotencyKey,
        customerId,
        payload.customerName,
        payload.customerMobile,
        payload.customerEmail,
        payload.addressLine1,
        payload.addressLine2,
        payload.landmark,
        payload.city,
        payload.state,
        payload.pinCode,
        payload.customerNotes,
        subtotalPaise,
        shippingPaise,
        totalPaise,
        whatsappMessage
      )
      .run();

    const orderId = orderInsert.meta?.last_row_id;

    const itemStatements = resolvedItems.map((item) => env.DB
      .prepare(
        `INSERT INTO order_items (order_id, product_id, sku, product_name, unit_price_paise, quantity, line_total_paise)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        orderId,
        item.productId,
        item.sku,
        item.productName,
        item.unitPricePaise,
        item.quantity,
        item.lineTotalPaise
      ));

    if (itemStatements.length > 0) {
      await env.DB.batch(itemStatements);
    }

    return json({
      orderReference,
      orderStatus: 'PENDING_CONFIRMATION',
      paymentStatus: 'UNPAID',
      subtotalPaise,
      shippingPaise,
      totalPaise,
      whatsappMessage,
      whatsappUrl: buildWhatsAppUrl(settings?.whatsapp_number || '919994243899', whatsappMessage),
      items: resolvedItems
    }, 201);
  }

  // GET /api/orders/:reference (Public non-PII status lookup)
  if (method === 'GET' && pathname.startsWith('/api/orders/')) {
    const reference = decodeURIComponent(pathname.slice('/api/orders/'.length)).trim();
    if (!reference || reference.includes('/')) {
      return errorResponse('Order not found', 404, 'NOT_FOUND');
    }

    const order = await env.DB
      .prepare(
        `SELECT id, order_reference, order_status, payment_status,
                subtotal_paise, shipping_paise, total_paise, currency,
                shipping_city, shipping_state, shipping_provider, shipping_tracking_number,
                created_at, updated_at
         FROM orders WHERE order_reference = ?`
      )
      .bind(reference)
      .first();

    if (!order) {
      return errorResponse('Order not found', 404, 'NOT_FOUND');
    }

    const itemsResult = await env.DB
      .prepare(
        `SELECT product_id, sku, product_name, unit_price_paise, quantity, line_total_paise
         FROM order_items WHERE order_id = ?`
      )
      .bind(order.id)
      .all();

    return json({
      order: {
        orderReference: order.order_reference,
        orderStatus: order.order_status,
        paymentStatus: order.payment_status,
        subtotalPaise: order.subtotal_paise,
        shippingPaise: order.shipping_paise,
        totalPaise: order.total_paise,
        currency: order.currency,
        shippingCity: order.shipping_city,
        shippingState: order.shipping_state,
        shippingProvider: order.shipping_provider || null,
        shippingTrackingNumber: order.shipping_tracking_number || null,
        createdAt: order.created_at,
        updatedAt: order.updated_at,
        items: (itemsResult.results || []).map((i) => ({
          productId: i.product_id,
          sku: i.sku,
          productName: i.product_name,
          unitPricePaise: i.unit_price_paise,
          quantity: i.quantity,
          lineTotalPaise: i.line_total_paise
        }))
      }
    });
  }

  return null;
}
