export function resolveImageUrl(r2Key, storedUrl, env) {
  if (storedUrl && storedUrl.startsWith('/assets/')) {
    return storedUrl;
  }
  if (r2Key && env?.PUBLIC_IMAGE_BASE_URL) {
    const base = env.PUBLIC_IMAGE_BASE_URL.replace(/\/+$/, '');
    return `${base}/${r2Key.replace(/^\/+/, '')}`;
  }
  if (r2Key && !r2Key.startsWith('seed/')) {
    return `/media/${r2Key.replace(/^\/+/, '')}`;
  }
  return storedUrl || '/assets/toys/rainbow-arch.svg';
}

export function parseLearningBenefits(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return raw.split('\n').map((s) => s.trim()).filter(Boolean);
  }
}

export function serializeProduct(row, images = [], env = {}) {
  const mappedImages = images.map((img) => ({
    id: img.id,
    productId: img.product_id,
    r2Key: img.r2_key,
    url: resolveImageUrl(img.r2_key, img.url, env),
    altText: img.alt_text || row.name,
    sortOrder: img.sort_order,
    isPrimary: Boolean(img.is_primary)
  }));

  const primaryImage = mappedImages.find((img) => img.isPrimary) || mappedImages[0] || null;

  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    shortDescription: row.short_description || '',
    description: row.description,
    categoryId: row.category_id,
    categorySlug: row.category_slug || '',
    categoryName: row.category_name || '',
    pricePaise: row.price_paise,
    compareAtPricePaise: row.compare_at_price_paise ?? null,
    stockQuantity: row.stock_quantity,
    inStock: row.stock_quantity > 0,
    ageMinMonths: row.age_min_months ?? null,
    ageMaxMonths: row.age_max_months ?? null,
    ageLabel: row.age_label || '2+ Years',
    learningBenefits: parseLearningBenefits(row.learning_benefits),
    material: row.material || '',
    dimensions: row.dimensions || '',
    weightGrams: row.weight_grams ?? null,
    careInstructions: row.care_instructions || '',
    isFeatured: Boolean(row.is_featured),
    isRecommended: Boolean(row.is_recommended),
    isArchived: Boolean(row.is_archived),
    image: primaryImage ? primaryImage.url : '/assets/toys/rainbow-arch.svg',
    images: mappedImages,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function fetchProductsWithImages(db, env, {
  includeArchived = false,
  category = '',
  search = '',
  featured = null,
  recommended = null,
  minPricePaise = null,
  maxPricePaise = null,
  ageGroup = '',
  inStockOnly = false,
  sort = 'featured',
  limit = 50,
  offset = 0
} = {}) {
  const conditions = [];
  const params = [];

  if (!includeArchived) {
    conditions.push('p.is_archived = 0');
  }
  if (category) {
    conditions.push('c.slug = ?');
    params.push(category);
  }
  if (search) {
    const like = `%${search.toLowerCase()}%`;
    conditions.push(
      '(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(c.name) LIKE ?)'
    );
    params.push(like, like, like, like, like);
  }
  if (featured === true) {
    conditions.push('p.is_featured = 1');
  }
  if (recommended === true) {
    conditions.push('p.is_recommended = 1');
  }
  if (typeof minPricePaise === 'number' && !Number.isNaN(minPricePaise)) {
    conditions.push('p.price_paise >= ?');
    params.push(minPricePaise);
  }
  if (typeof maxPricePaise === 'number' && !Number.isNaN(maxPricePaise)) {
    conditions.push('p.price_paise <= ?');
    params.push(maxPricePaise);
  }
  if (inStockOnly) {
    conditions.push('p.stock_quantity > 0');
  }
  if (ageGroup === '0-18m') {
    conditions.push('(p.age_min_months IS NOT NULL AND p.age_min_months <= 18)');
  } else if (ageGroup === '1-3y') {
    conditions.push('((p.age_min_months IS NULL OR p.age_min_months <= 36) AND (p.age_max_months IS NULL OR p.age_max_months >= 12))');
  } else if (ageGroup === '3-6y') {
    conditions.push('((p.age_min_months IS NULL OR p.age_min_months <= 72) AND (p.age_max_months IS NULL OR p.age_max_months >= 36))');
  } else if (ageGroup === '6y+') {
    conditions.push('(p.age_max_months IS NULL OR p.age_max_months >= 72)');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'ORDER BY p.is_featured DESC, p.created_at DESC, p.id DESC';
  if (sort === 'price-asc') orderBy = 'ORDER BY p.price_paise ASC, p.id DESC';
  else if (sort === 'price-desc') orderBy = 'ORDER BY p.price_paise DESC, p.id DESC';
  else if (sort === 'name-asc') orderBy = 'ORDER BY p.name ASC';
  else if (sort === 'name-desc') orderBy = 'ORDER BY p.name DESC';
  else if (sort === 'newest') orderBy = 'ORDER BY p.created_at DESC, p.id DESC';

  const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 100);
  const safeOffset = Math.max(0, Number(offset) || 0);

  const countRow = await db
    .prepare(
      `SELECT COUNT(*) as total
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereClause}`
    )
    .bind(...params)
    .first();

  const productRows = await db
    .prepare(
      `SELECT p.*, c.slug AS category_slug, c.name AS category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereClause}
       ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .bind(...params, safeLimit, safeOffset)
    .all();

  const rows = productRows.results || [];
  if (rows.length === 0) {
    return { products: [], total: countRow?.total || 0 };
  }

  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(', ');
  const imageRows = await db
    .prepare(
      `SELECT * FROM product_images
       WHERE product_id IN (${placeholders})
       ORDER BY is_primary DESC, sort_order ASC, id ASC`
    )
    .bind(...ids)
    .all();

  const imagesByProduct = new Map();
  for (const img of imageRows.results || []) {
    if (!imagesByProduct.has(img.product_id)) {
      imagesByProduct.set(img.product_id, []);
    }
    imagesByProduct.get(img.product_id).push(img);
  }

  return {
    products: rows.map((row) => serializeProduct(row, imagesByProduct.get(row.id) || [], env)),
    total: countRow?.total || rows.length
  };
}
