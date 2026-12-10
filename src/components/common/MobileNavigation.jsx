import { ShoppingOutlined } from '@ant-design/icons';
import { BasketToggle } from '@/components/basket';
import { ABOUT, CONTACT, HOME, SHOP } from '@/constants/routes';
import PropType from 'prop-types';
import React from 'react';
import { Link } from 'react-router-dom';
import Badge from './Badge';
import SearchBar from './SearchBar';

const MobileNavigation = ({ basketLength, disabledPaths, pathname }) => (
  <nav className="mobile-navigation" aria-label="Mobile navigation">
    <div className="mobile-navigation-main">
      <div className="mobile-navigation-logo">
        <Link to={HOME} className="brand-wordmark">
          <span className="brand-badge">
            <img src="/assets/logo.jpg" alt="Udhaya Toys logo" />
          </span>
          <span>Udhaya Toys</span>
        </Link>
      </div>

      <ul className="mobile-navigation-menu">
        <li className="mobile-navigation-item">
          <Link className="navigation-menu-link" to={SHOP}>Shop</Link>
        </li>
        <li className="mobile-navigation-item">
          <Link className="navigation-menu-link" to={ABOUT}>About</Link>
        </li>
        <li className="mobile-navigation-item">
          <Link className="navigation-menu-link" to={CONTACT}>Contact</Link>
        </li>
      </ul>

      <BasketToggle>
        {({ onClickToggle }) => (
          <button
            aria-label="Open shopping cart"
            className="button-link navigation-menu-link basket-toggle"
            onClick={onClickToggle}
            disabled={disabledPaths.includes(pathname)}
            type="button"
          >
            <Badge count={basketLength}>
              <ShoppingOutlined style={{ fontSize: '2.2rem' }} />
            </Badge>
          </button>
        )}
      </BasketToggle>
    </div>
    <div className="mobile-navigation-sec">
      <SearchBar />
    </div>
  </nav>
);

MobileNavigation.propTypes = {
  basketLength: PropType.number.isRequired,
  disabledPaths: PropType.arrayOf(PropType.string).isRequired,
  pathname: PropType.string.isRequired
};

export default MobileNavigation;
