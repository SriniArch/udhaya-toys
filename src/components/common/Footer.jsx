import { BasketToggle } from '@/components/basket';
import { openWishlistDrawer } from '@/components/wishlist';
import * as ROUTE from '@/constants/routes';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { GoldenWavyBorder } from './Decorations';

const Footer = () => {
  const { pathname } = useLocation();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="ut-footer-wrapper">
      <GoldenWavyBorder />
      <div className="ut-footer-cream">
        <div className="ut-container ut-footer-grid">
          <div className="ut-footer-col">
            <h4 className="ut-footer-heading ut-footer-heading--upper">CONTACT</h4>
            <ul className="ut-footer-list">
              <li>
                <a href="tel:+919994243899" className="ut-footer-contact-link">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B5892E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>+91 99942 43899</span>
                </a>
              </li>
              <li>
                <a href="mailto:udhayatoys@gmail.com" className="ut-footer-contact-link">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B5892E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <span>udhayatoys@gmail.com</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="ut-footer-col">
            <h4 className="ut-footer-heading">Information</h4>
            <ul className="ut-footer-list">
              <li><Link to={ROUTE.ABOUT}>About Us</Link></li>
              <li><Link to={ROUTE.ABOUT}>Our Artisans</Link></li>
              <li><Link to={ROUTE.ABOUT}>Craftsmanship</Link></li>
              <li><Link to={ROUTE.SHIPPING_RETURNS}>FAQ</Link></li>
            </ul>
          </div>

          <div className="ut-footer-col">
            <h4 className="ut-footer-heading">Policies</h4>
            <ul className="ut-footer-list">
              <li><Link to={ROUTE.SHIPPING_RETURNS}>Shipping Policy</Link></li>
              <li><Link to={ROUTE.SHIPPING_RETURNS}>Return Policy</Link></li>
              <li><Link to={ROUTE.SHIPPING_RETURNS}>Privacy Policy</Link></li>
              <li><Link to={ROUTE.SHIPPING_RETURNS}>Terms of Service</Link></li>
            </ul>
          </div>

          <div className="ut-footer-col">
            <h4 className="ut-footer-heading">Account</h4>
            <ul className="ut-footer-list">
              <li><Link to={ROUTE.ADMIN_LOGIN}>My Account</Link></li>
              <li><Link to={ROUTE.CHECKOUT}>Orders</Link></li>
              <li>
                <button
                  type="button"
                  className="ut-footer-btn-link ut-wishlist-toggle"
                  onClick={openWishlistDrawer}
                >
                  Wishlist
                </button>
              </li>
              <li>
                <BasketToggle>
                  {({ onClickToggle }) => (
                    <button
                      type="button"
                      className="ut-footer-btn-link basket-toggle"
                      onClick={onClickToggle}
                    >
                      Cart
                    </button>
                  )}
                </BasketToggle>
              </li>
            </ul>
          </div>

          <div className="ut-footer-col">
            <h4 className="ut-footer-heading">Address</h4>
            <address className="ut-footer-address">
              Udhaya Toys Handicrafts,<br />
              Tamil Nadu, India
            </address>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
