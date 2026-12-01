import { MessageDisplay } from '@/components/common';
import { ProductShowcaseGrid } from '@/components/product';
import { displayMoney } from '@/helpers/utils';
import { useDocumentTitle, useScrollTop } from '@/hooks';
import { applyFilter, resetFilter } from '@/redux/actions/filterActions';
import { getProducts } from '@/redux/actions/productActions';
import { selectFilter } from '@/selectors/selector';
import { fetchCategories } from '@/services/api';
import React, { useEffect, useState } from 'react';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';

const AGE_FILTERS = [
  { value: '', label: 'All Ages' },
  { value: '0-18m', label: '0 – 18 Months' },
  { value: '1-3y', label: '1 – 3 Years' },
  { value: '3-6y', label: '3 – 6 Years' },
  { value: '6y+', label: '6+ Years' }
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' }
];

const Shop = () => {
  useDocumentTitle(
    'Shop Wooden Toys | Udhaya Wooden Toys',
    {
      description: 'Browse our complete collection of Montessori wooden toys, puzzles, building blocks, musical instruments, and baby rattles.'
    }
  );
  useScrollTop();

  const dispatch = useDispatch();
  const { search } = useLocation();
  const [categories, setCategories] = useState([]);

  const {
    allProducts,
    filteredProducts,
    filter,
    isLoading,
    requestStatus
  } = useSelector((state) => ({
    allProducts: state.products.items || [],
    filteredProducts: selectFilter(state.products.items || [], state.filter),
    filter: state.filter,
    isLoading: state.app.loading,
    requestStatus: state.app.requestStatus
  }), shallowEqual);

  useEffect(() => {
    if (allProducts.length === 0) {
      dispatch(getProducts());
    }
    fetchCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const cat = params.get('category') || '';
    if (cat !== filter.category) {
      dispatch(applyFilter({ category: cat }));
    }
  }, [search]);

  const maxCatalogPrice = allProducts.length > 0
    ? Math.max(...allProducts.map((p) => p.pricePaise || 0))
    : 300000;

  return (
    <main className="content">
      <div style={{ maxWidth: '124rem', margin: '0 auto', padding: '0 2.4rem' }}>
        <div style={{ marginBottom: '2.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1.6rem' }}>
          <div>
            <h1 style={{ fontSize: '4rem', margin: '0 0 0.4rem' }}>Wooden Toy Catalogue</h1>
            <p style={{ fontSize: '1.5rem', color: '#6d594b', margin: 0 }}>
              Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'toy' : 'toys'}
              {filter.category ? ` in ${categories.find((c) => c.slug === filter.category)?.name || filter.category}` : ''}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <label htmlFor="shop-sort" style={{ fontSize: '1.3rem', fontWeight: 600 }}>Sort by:</label>
            <select
              id="shop-sort"
              value={filter.sortBy || 'featured'}
              onChange={(e) => dispatch(applyFilter({ sortBy: e.target.value }))}
              style={{
                padding: '0.9rem 1.2rem',
                borderRadius: '10px',
                border: '1px solid #e4d7c5',
                background: '#fffdf9',
                fontSize: '1.35rem'
              }}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="wood-shop-layout">
          <aside className="wood-filter-panel" aria-label="Product filters">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.6rem' }}>
              <h3 style={{ margin: 0 }}>Filters</h3>
              <button
                type="button"
                className="button-link"
                style={{ fontSize: '1.3rem', color: '#b86b43' }}
                onClick={() => dispatch(resetFilter())}
              >
                Reset
              </button>
            </div>

            <div className="wood-filter-group">
              <label className="wood-filter-label" htmlFor="filter-keyword">Search</label>
              <input
                id="filter-keyword"
                type="text"
                value={filter.keyword || ''}
                onChange={(e) => dispatch(applyFilter({ keyword: e.target.value }))}
                placeholder="Name, SKU, material..."
                style={{
                  width: '100%',
                  padding: '0.9rem 1.1rem',
                  borderRadius: '10px',
                  border: '1px solid #e4d7c5',
                  fontSize: '1.35rem'
                }}
              />
            </div>

            <div className="wood-filter-group">
              <label className="wood-filter-label">Category</label>
              <div className="wood-filter-chips">
                <button
                  type="button"
                  className={`wood-chip-btn ${!filter.category ? 'is-active' : ''}`}
                  onClick={() => dispatch(applyFilter({ category: '' }))}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`wood-chip-btn ${filter.category === cat.slug ? 'is-active' : ''}`}
                    onClick={() => dispatch(applyFilter({ category: cat.slug }))}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="wood-filter-group">
              <label className="wood-filter-label">Age Group</label>
              <div className="wood-filter-chips">
                {AGE_FILTERS.map((age) => (
                  <button
                    key={age.value || 'all'}
                    type="button"
                    className={`wood-chip-btn ${filter.ageGroup === age.value ? 'is-active' : ''}`}
                    onClick={() => dispatch(applyFilter({ ageGroup: age.value }))}
                  >
                    {age.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="wood-filter-group">
              <label className="wood-filter-label" htmlFor="filter-max-price">
                Max Price: {filter.maxPrice ? displayMoney(filter.maxPrice) : 'Any'}
              </label>
              <input
                id="filter-max-price"
                type="range"
                min={50000}
                max={Math.max(maxCatalogPrice, 250000)}
                step={10000}
                value={filter.maxPrice || Math.max(maxCatalogPrice, 250000)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  dispatch(applyFilter({ maxPrice: val >= maxCatalogPrice ? 0 : val }));
                }}
                style={{ width: '100%' }}
              />
            </div>

            <div className="wood-filter-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.35rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(filter.inStockOnly)}
                  onChange={(e) => dispatch(applyFilter({ inStockOnly: e.target.checked }))}
                />
                In stock only
              </label>
            </div>
          </aside>

          <section>
            {requestStatus && !isLoading ? (
              <MessageDisplay
                message={requestStatus}
                action={() => dispatch(getProducts())}
                buttonLabel="Retry"
              />
            ) : !isLoading && filteredProducts.length === 0 ? (
              <div className="wood-card text-center" style={{ padding: '5rem 2rem' }}>
                <h2 style={{ marginTop: 0 }}>No wooden toys match these filters</h2>
                <p style={{ fontSize: '1.5rem', color: '#6d594b' }}>
                  Try clearing a filter or exploring another age group.
                </p>
                <button
                  type="button"
                  className="button button-earthy"
                  onClick={() => dispatch(resetFilter())}
                >
                  Show All Toys
                </button>
              </div>
            ) : (
              <ProductShowcaseGrid
                products={isLoading && allProducts.length === 0 ? [] : filteredProducts}
                skeletonCount={6}
              />
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default Shop;
