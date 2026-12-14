import { MessageDisplay } from '@/components/common';
import { applyFilter, resetFilter } from '@/redux/actions/filterActions';
import { getProducts } from '@/redux/actions/productActions';
import { selectFilter } from '@/selectors/selector';
import React, { useEffect, useState } from 'react';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useHistory, useLocation } from 'react-router-dom';
import WoodenProductCard from './WoodenProductCard';

const SIDEBAR_CATEGORIES = [
  { slug: 'brass', label: 'Brass items' },
  { slug: 'wooden', label: 'Wooden items' },
  { slug: '', label: 'All items' }
];

const StorefrontCatalog = () => {
  const dispatch = useDispatch();
  const history = useHistory();
  const { pathname, search } = useLocation();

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

  const [minInput, setMinInput] = useState(
    filter.minPrice ? String(Math.round(filter.minPrice / 100)) : '0'
  );
  const [maxInput, setMaxInput] = useState(
    filter.maxPrice ? String(Math.round(filter.maxPrice / 100)) : '2000'
  );
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    if (allProducts.length === 0) {
      dispatch(getProducts());
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const cat = (params.get('category') || '').toLowerCase();
    if (cat !== (filter.category || '').toLowerCase()) {
      dispatch(applyFilter({ category: cat }));
    }
  }, [search]);

  useEffect(() => {
    setMinInput(filter.minPrice ? String(Math.round(filter.minPrice / 100)) : '0');
    setMaxInput(filter.maxPrice ? String(Math.round(filter.maxPrice / 100)) : '2000');
  }, [filter.minPrice, filter.maxPrice]);

  const handleCategorySelect = (slug) => {
    dispatch(applyFilter({ category: slug }));
    if (pathname === '/shop') {
      history.push(slug ? `/shop?category=${slug}` : '/shop');
    }
    setMobileFilterOpen(false);
  };

  const handlePriceApply = (e) => {
    e.preventDefault();
    const minRupees = Math.max(0, Number(minInput) || 0);
    const maxRupees = Math.max(0, Number(maxInput) || 0);
    dispatch(applyFilter({
      minPrice: minRupees * 100,
      maxPrice: maxRupees > 0 ? maxRupees * 100 : 0
    }));
    setMobileFilterOpen(false);
  };

  const handleReset = () => {
    dispatch(resetFilter());
    setMinInput('0');
    setMaxInput('2000');
    if (pathname === '/shop' && search) {
      history.push('/shop');
    }
    setMobileFilterOpen(false);
  };

  const activeCategory = (filter.category || '').toLowerCase();

  const renderSidebarContent = () => (
    <div className="ut-sidebar-inner">
      <div className="ut-sidebar-section">
        <h2 className="ut-sidebar-heading">Categories</h2>
        <div className="ut-sidebar-divider" />
        <ul className="ut-category-list">
          {SIDEBAR_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.slug;
            return (
              <li key={cat.label}>
                <button
                  type="button"
                  className={`ut-category-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleCategorySelect(cat.slug)}
                >
                  <span>{cat.label}</span>
                  <span className="ut-category-arrow" aria-hidden="true">→</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="ut-sidebar-section">
        <div className="ut-price-header">
          <h2 className="ut-sidebar-heading">Price</h2>
          <button
            type="button"
            className="ut-reset-link"
            onClick={handleReset}
          >
            Reset
          </button>
        </div>

        <form onSubmit={handlePriceApply} className="ut-price-form">
          <div className="ut-price-inputs">
            <div className="ut-price-field">
              <span className="ut-rupee-prefix">₹</span>
              <input
                type="number"
                min="0"
                aria-label="Minimum price in rupees"
                value={minInput}
                onChange={(e) => setMinInput(e.target.value)}
              />
            </div>
            <span className="ut-price-to">to</span>
            <div className="ut-price-field">
              <span className="ut-rupee-prefix">₹</span>
              <input
                type="number"
                min="0"
                aria-label="Maximum price in rupees"
                value={maxInput}
                onChange={(e) => setMaxInput(e.target.value)}
              />
            </div>
            <button type="submit" className="ut-price-go-btn">
              Go
            </button>
          </div>
          <p className="ut-price-hint">Filter handmade miniatures by ₹ range.</p>
        </form>
      </div>

      <div className="ut-authentic-card">
        <h3>100% Authentic Craft</h3>
        <p>
          Every miniature is hand-cast in solid brass or hand-turned from seasoned country wood by
          Tamil Nadu artisans.
        </p>
      </div>
    </div>
  );

  return (
    <div className="ut-container ut-catalog-container">
      {/* Mobile / Tablet Filter Trigger */}
      <div className="ut-mobile-filter-bar">
        <span className="ut-product-count">
          Showing {filteredProducts.length} handcrafted {filteredProducts.length === 1 ? 'miniature' : 'miniatures'}
        </span>
        <button
          type="button"
          className="ut-filter-drawer-btn"
          onClick={() => setMobileFilterOpen(true)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="7" y1="12" x2="17" y2="12" />
            <line x1="10" y1="18" x2="14" y2="18" />
          </svg>
          Filters
        </button>
      </div>

      <div className="ut-two-col-layout">
        {/* Desktop Sidebar (~22%) */}
        <aside className="ut-sidebar-desktop" aria-label="Product filters">
          {renderSidebarContent()}
        </aside>

        {/* Mobile / Tablet Slide-over Filter Drawer */}
        {mobileFilterOpen && (
          <div className="ut-filter-drawer-backdrop" onClick={() => setMobileFilterOpen(false)}>
            <aside
              className="ut-filter-drawer"
              aria-label="Mobile product filters"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ut-filter-drawer-header">
                <h3>Filters</h3>
                <button
                  type="button"
                  className="ut-filter-drawer-close"
                  aria-label="Close filters"
                  onClick={() => setMobileFilterOpen(false)}
                >
                  ×
                </button>
              </div>
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        {/* Right Product Area (~78%) */}
        <section className="ut-product-area" aria-label="Handcrafted miniatures">
          <div className="ut-product-count-desktop">
            Showing {filteredProducts.length} handcrafted {filteredProducts.length === 1 ? 'miniature' : 'miniatures'}
          </div>

          {isLoading && allProducts.length === 0 ? (
            <div className="ut-product-grid">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={`skeleton-${idx}`} className="ut-product-card ut-product-skeleton">
                  <div className="ut-skeleton-media" />
                  <div className="ut-skeleton-line" />
                  <div className="ut-skeleton-line ut-skeleton-line--short" />
                </div>
              ))}
            </div>
          ) : requestStatus && allProducts.length === 0 ? (
            <MessageDisplay
              message={requestStatus}
              action={() => dispatch(getProducts())}
              buttonLabel="Try Again"
            />
          ) : filteredProducts.length === 0 ? (
            <div className="ut-empty-state">
              <h3>No miniatures match your current filters</h3>
              <p>Try clearing your price range or viewing all handcrafted items.</p>
              <button
                type="button"
                className="ut-btn-brown"
                onClick={handleReset}
              >
                Show All Items
              </button>
            </div>
          ) : (
            <div className="ut-product-grid">
              {filteredProducts.map((product) => (
                <WoodenProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default StorefrontCatalog;
