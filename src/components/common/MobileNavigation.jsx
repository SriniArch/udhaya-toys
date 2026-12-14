import { BasketToggle } from '@/components/basket';
import { toggleWishlistDrawer } from '@/components/wishlist';
import { ADMIN_LOGIN, CHECKOUT, HOME, SHOP } from '@/constants/routes';
import PropType from 'prop-types';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GoldenWavyBorder, UTLogo } from './Decorations';
import SearchBar from './SearchBar';

const MobileNavigation = ({
  basketLength,
  wishlistLength,
  disabledPaths,
  pathname,
  activeCategory
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname, activeCategory]);

  const isHomeActive = pathname === HOME && !activeCategory;
  const isWoodenActive = pathname === SHOP && activeCategory === 'wooden';
  const isBrassActive = pathname === SHOP && activeCategory === 'brass';
  const isShopActive = pathname === SHOP && !isWoodenActive && !isBrassActive;

  return (
    <header className="ut-mobile-header">
      <div className="ut-mobile-header-top">
        <div className="ut-mobile-brand">
          <button
            type="button"
            className="ut-mobile-menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round">
              {menuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>

          <Link to={HOME} className="ut-mobile-logo-link">
            <UTLogo size={36} />
            <div className="ut-mobile-brand-text">
              <span className="ut-brand-name">Udhaya Toys.</span>
              <span className="ut-brand-tagline">Handcrafted miniature love from India</span>
            </div>
          </Link>
        </div>

        <div className="ut-header-actions ut-header-actions--mobile">
          <button
            type="button"
            className="ut-icon-btn ut-wishlist-toggle"
            aria-label={`Open wishlist (${wishlistLength} items)`}
            onClick={toggleWishlistDrawer}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4A2E1B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <span className="ut-count-badge ut-count-badge--wishlist">{wishlistLength}</span>
          </button>

          <BasketToggle>
            {({ onClickToggle }) => (
              <button
                aria-label={`Open shopping cart (${basketLength} items)`}
                className="ut-icon-btn basket-toggle"
                onClick={onClickToggle}
                disabled={disabledPaths.includes(pathname)}
                type="button"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4A2E1B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                <span className="ut-count-badge ut-count-badge--cart">{basketLength}</span>
              </button>
            )}
          </BasketToggle>

          <Link to={ADMIN_LOGIN} className="ut-icon-btn" aria-label="Account">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4A2E1B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </Link>
        </div>
      </div>

      <div className="ut-mobile-search-row">
        <SearchBar />
      </div>

      {menuOpen && (
        <nav className="ut-mobile-nav-drawer" aria-label="Mobile navigation">
          <Link to={HOME} className={`ut-nav-link ${isHomeActive ? 'is-active' : ''}`}>
            Home
          </Link>
          <Link to={SHOP} className={`ut-nav-link ${isShopActive ? 'is-active' : ''}`}>
            Shop
          </Link>
          <Link to={`${SHOP}?category=wooden`} className={`ut-nav-link ${isWoodenActive ? 'is-active' : ''}`}>
            Wooden Miniature
          </Link>
          <Link to={`${SHOP}?category=brass`} className={`ut-nav-link ${isBrassActive ? 'is-active' : ''}`}>
            Brass Miniature
          </Link>
          <Link to={CHECKOUT} className="ut-nav-link">
            Cart &amp; Checkout
          </Link>
        </nav>
      )}

      <GoldenWavyBorder />
    </header>
  );
};

MobileNavigation.propTypes = {
  basketLength: PropType.number.isRequired,
  wishlistLength: PropType.number.isRequired,
  disabledPaths: PropType.arrayOf(PropType.string).isRequired,
  pathname: PropType.string.isRequired,
  activeCategory: PropType.string
};

MobileNavigation.defaultProps = {
  activeCategory: ''
};

export default MobileNavigation;
