import { ShoppingOutlined } from '@ant-design/icons';
import * as ROUTE from '@/constants/routes';
import React, { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, useLocation } from 'react-router-dom';
import BasketToggle from '../basket/BasketToggle';
import Badge from './Badge';
import MobileNavigation from './MobileNavigation';
import SearchBar from './SearchBar';

const Navigation = () => {
  const navbar = useRef(null);
  const { pathname } = useLocation();
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 860 : false
  );

  const basketLength = useSelector((state) => state.basket.reduce((sum, item) => sum + (item.quantity || 1), 0));

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 860);
    const scrollHandler = () => {
      if (navbar.current && window.innerWidth > 480) {
        if (window.pageYOffset >= 40) {
          navbar.current.classList.add('is-nav-scrolled');
        } else {
          navbar.current.classList.remove('is-nav-scrolled');
        }
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', scrollHandler);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', scrollHandler);
    };
  }, []);

  if (pathname.startsWith('/admin')) {
    return null;
  }

  const basketDisabledPathnames = [ROUTE.CHECKOUT];

  if (isMobile) {
    return (
      <MobileNavigation
        basketLength={basketLength}
        disabledPaths={basketDisabledPathnames}
        pathname={pathname}
      />
    );
  }

  return (
    <nav className="navigation" ref={navbar} aria-label="Main navigation">
      <div className="logo">
        <Link to={ROUTE.HOME} className="brand-wordmark">
          <span className="brand-badge">
            <img src="/assets/logo.jpg" alt="Udhaya Toys logo" />
          </span>
          <span>Udhaya Toys</span>
        </Link>
      </div>
      <ul className="navigation-menu-main">
        <li><NavLink activeClassName="navigation-menu-active" exact to={ROUTE.HOME}>Home</NavLink></li>
        <li><NavLink activeClassName="navigation-menu-active" to={ROUTE.SHOP}>Shop</NavLink></li>
        <li><NavLink activeClassName="navigation-menu-active" to={ROUTE.FEATURED_PRODUCTS}>Featured</NavLink></li>
        <li><NavLink activeClassName="navigation-menu-active" to={ROUTE.ABOUT}>About</NavLink></li>
        <li><NavLink activeClassName="navigation-menu-active" to={ROUTE.CONTACT}>Contact</NavLink></li>
      </ul>
      <SearchBar />
      <ul className="navigation-menu">
        <li className="navigation-menu-item">
          <BasketToggle>
            {({ onClickToggle }) => (
              <button
                aria-label="Open shopping cart"
                className="button-link navigation-menu-link basket-toggle"
                disabled={basketDisabledPathnames.includes(pathname)}
                onClick={onClickToggle}
                type="button"
              >
                <Badge count={basketLength}>
                  <ShoppingOutlined style={{ fontSize: '2.4rem' }} />
                </Badge>
              </button>
            )}
          </BasketToggle>
        </li>
      </ul>
    </nav>
  );
};

export default Navigation;
