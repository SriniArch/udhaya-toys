import { toggleWishlistDrawer } from '@/components/wishlist';
import * as ROUTE from '@/constants/routes';
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useHistory, useLocation } from 'react-router-dom';
import BasketToggle from '../basket/BasketToggle';
import { GoldenFlowerIcon, GoldenWavyBorder, UTLogo } from './Decorations';
import MobileNavigation from './MobileNavigation';
import SearchBar from './SearchBar';

const Navigation = () => {
  const { pathname, search } = useLocation();
  const history = useHistory();
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 860 : false
  );
  const [accountOpen, setAccountOpen] = useState(false);
  const [orderRef, setOrderRef] = useState('');

  const basketLength = useSelector((state) =>
    state.basket.reduce((sum, item) => sum + (item.quantity || 1), 0)
  );
  const wishlistLength = useSelector((state) => (state.wishlist || []).length);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 860);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    setAccountOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    const closeOnOutside = (e) => {
      if (!e.target.closest('.ut-account-wrapper')) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('click', closeOnOutside);
    return () => document.removeEventListener('click', closeOnOutside);
  }, []);

  if (pathname.startsWith('/admin')) {
    return null;
  }

  const basketDisabledPathnames = [ROUTE.CHECKOUT];
  const params = new URLSearchParams(search);
  const activeCategory = (params.get('category') || '').toLowerCase();

  const isHomeActive = pathname === ROUTE.HOME && !activeCategory;
  const isWoodenActive = pathname === ROUTE.SHOP && activeCategory === 'wooden';
  const isBrassActive = pathname === ROUTE.SHOP && activeCategory === 'brass';
  const isShopActive = pathname === ROUTE.SHOP && !isWoodenActive && !isBrassActive;

  const handleOrderLookup = (e) => {
    e.preventDefault();
    const cleaned = orderRef.trim().toUpperCase();
    if (!cleaned) return;
    setAccountOpen(false);
    setOrderRef('');
    history.push(`/order/${encodeURIComponent(cleaned)}`);
  };

  if (isMobile) {
    return (
      <MobileNavigation
        basketLength={basketLength}
        wishlistLength={wishlistLength}
        disabledPaths={basketDisabledPathnames}
        pathname={pathname}
        activeCategory={activeCategory}
      />
    );
  }

  return (
    <header className="ut-header-wrapper">
      <div className="ut-header-cream">
        <div className="ut-container ut-header-top">
          <Link to={ROUTE.HOME} className="ut-header-logo-link" aria-label="Udhaya Toys Home">
            <UTLogo size={48} />
          </Link>

          <div className="ut-header-search-wrap">
            <SearchBar />
          </div>

          <div className="ut-header-actions">
            <button
              type="button"
              className="ut-icon-btn ut-wishlist-toggle"
              aria-label={`Open wishlist (${wishlistLength} items)`}
              onClick={toggleWishlistDrawer}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A2E1B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span className="ut-count-badge ut-count-badge--wishlist">{wishlistLength}</span>
            </button>

            <BasketToggle>
              {({ onClickToggle }) => (
                <button
                  aria-label={`Open shopping cart (${basketLength} items)`}
                  className="ut-icon-btn basket-toggle"
                  disabled={basketDisabledPathnames.includes(pathname)}
                  onClick={onClickToggle}
                  type="button"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A2E1B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                  <span className="ut-count-badge ut-count-badge--cart">{basketLength}</span>
                </button>
              )}
            </BasketToggle>

            <div className="ut-account-wrapper">
              <button
                type="button"
                className="ut-icon-btn"
                aria-label="Account and order tracking"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((prev) => !prev)}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A2E1B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </button>

              {accountOpen && (
                <div className="ut-account-popover" role="dialog" aria-label="Account menu">
                  <div className="ut-account-popover-title">Track Order</div>
                  <form onSubmit={handleOrderLookup} className="ut-account-order-form">
                    <input
                      type="text"
                      value={orderRef}
                      onChange={(e) => setOrderRef(e.target.value)}
                      placeholder="Order Ref (e.g. UWT-...)"
                      aria-label="Order reference"
                    />
                    <button type="submit" className="ut-btn-brown ut-btn-sm">
                      Track
                    </button>
                  </form>
                  <div className="ut-account-popover-links">
                    <Link to={ROUTE.CHECKOUT} onClick={() => setAccountOpen(false)}>
                      Checkout &amp; Cart
                    </Link>
                    <Link to={ROUTE.ADMIN_LOGIN} onClick={() => setAccountOpen(false)}>
                      Store Admin Login
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="ut-container ut-header-brand-row">
          <Link to={ROUTE.HOME} className="ut-brand-title-link">
            <span className="ut-brand-name">Udhaya Toys.</span>
            <span className="ut-brand-tagline">Handcrafted miniature love from India</span>
          </Link>
        </div>

        <GoldenWavyBorder />
      </div>

      <nav className="ut-nav-bar" aria-label="Main navigation">
        <div className="ut-container ut-nav-inner">
          <ul className="ut-nav-list">
            <li>
              <Link
                to={ROUTE.HOME}
                className={`ut-nav-link ${isHomeActive ? 'is-active' : ''}`}
              >
                Home
              </Link>
            </li>
            <li aria-hidden="true"><GoldenFlowerIcon /></li>
            <li>
              <Link
                to={ROUTE.SHOP}
                className={`ut-nav-link ${isShopActive ? 'is-active' : ''}`}
              >
                Shop
              </Link>
            </li>
            <li aria-hidden="true"><GoldenFlowerIcon /></li>
            <li>
              <Link
                to={`${ROUTE.SHOP}?category=wooden`}
                className={`ut-nav-link ${isWoodenActive ? 'is-active' : ''}`}
              >
                Wooden Miniature
              </Link>
            </li>
            <li aria-hidden="true"><GoldenFlowerIcon /></li>
            <li>
              <Link
                to={`${ROUTE.SHOP}?category=brass`}
                className={`ut-nav-link ${isBrassActive ? 'is-active' : ''}`}
              >
                Brass Miniature
              </Link>
            </li>
            <li aria-hidden="true"><GoldenFlowerIcon /></li>
          </ul>
        </div>
      </nav>
    </header>
  );
};

export default Navigation;
