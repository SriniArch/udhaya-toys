export const selectFilter = (products, filter) => {
  if (!products || products.length === 0) return [];

  const keyword = (filter.keyword || '').trim().toLowerCase();
  const category = (filter.category || '').trim().toLowerCase();
  const ageGroup = filter.ageGroup || '';

  return products.filter((product) => {
    const price = product.pricePaise || 0;
    const isInRange = filter.maxPrice
      ? (price >= (filter.minPrice || 0) && price <= filter.maxPrice)
      : (filter.minPrice ? price >= filter.minPrice : true);

    const matchKeyword = !keyword
      || (product.name && product.name.toLowerCase().includes(keyword))
      || (product.shortDescription && product.shortDescription.toLowerCase().includes(keyword))
      || (product.description && product.description.toLowerCase().includes(keyword))
      || (product.sku && product.sku.toLowerCase().includes(keyword))
      || (product.categoryName && product.categoryName.toLowerCase().includes(keyword));

    let matchCategory = true;
    if (category === 'brass') {
      const hay = `${product.categorySlug || ''} ${product.categoryName || ''} ${product.material || ''} ${product.name || ''}`.toLowerCase();
      matchCategory = hay.includes('brass');
    } else if (category === 'wooden') {
      const hay = `${product.categorySlug || ''} ${product.categoryName || ''} ${product.material || ''} ${product.name || ''}`.toLowerCase();
      matchCategory = !hay.includes('brass');
    } else if (category) {
      matchCategory = (product.categorySlug && product.categorySlug.toLowerCase() === category)
        || (product.categoryName && product.categoryName.toLowerCase() === category);
    }

    const matchStock = !filter.inStockOnly || product.stockQuantity > 0;

    let matchAge = true;
    if (ageGroup === '0-18m') {
      matchAge = product.ageMinMonths !== null && product.ageMinMonths <= 18;
    } else if (ageGroup === '1-3y') {
      matchAge = (product.ageMinMonths === null || product.ageMinMonths <= 36)
        && (product.ageMaxMonths === null || product.ageMaxMonths >= 12);
    } else if (ageGroup === '3-6y') {
      matchAge = (product.ageMinMonths === null || product.ageMinMonths <= 72)
        && (product.ageMaxMonths === null || product.ageMaxMonths >= 36);
    } else if (ageGroup === '6y+') {
      matchAge = product.ageMaxMonths === null || product.ageMaxMonths >= 72;
    }

    return matchKeyword && matchCategory && isInRange && matchStock && matchAge;
  }).sort((a, b) => {
    if (filter.sortBy === 'name-desc') {
      return b.name.localeCompare(a.name);
    }
    if (filter.sortBy === 'name-asc') {
      return a.name.localeCompare(b.name);
    }
    if (filter.sortBy === 'price-desc') {
      return (b.pricePaise || 0) - (a.pricePaise || 0);
    }
    if (filter.sortBy === 'price-asc') {
      return (a.pricePaise || 0) - (b.pricePaise || 0);
    }
    return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
  });
};

export const selectMax = (products) => {
  if (!products || products.length === 0) return 0;
  return Math.max(...products.map((p) => p.pricePaise || 0));
};

export const selectMin = (products) => {
  if (!products || products.length === 0) return 0;
  return Math.min(...products.map((p) => p.pricePaise || 0));
};
