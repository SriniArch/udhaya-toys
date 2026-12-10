import * as ROUTE from '@/constants/routes';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Footer = () => {
  const { pathname } = useLocation();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="footer">
      <div className="wood-footer-grid">
        <div>
          <Link to={ROUTE.HOME} className="brand-wordmark" style={{ fontSize: '2.4rem', marginBottom: '1rem' }}>
            <span className="brand-badge">
              <img src="/assets/logo.jpg" alt="Udhaya Toys logo" />
            </span>
            <span>Udhaya Wooden Toys</span>
          </Link>
          <p style={{ fontSize: '1.4rem', lineHeight: 1.65, color: '#5c493c', maxWidth: '34rem' }}>
            Handcrafted Montessori materials, wooden puzzles, and heirloom playthings made in India
            with seasoned hardwood and child-safe, non-toxic finishes.
          </p>
          <p style={{ fontSize: '1.25rem', color: '#877567', marginTop: '1.6rem' }}>
            © {new Date().getFullYear()} Udhaya Wooden Toys. All rights reserved.
          </p>
        </div>

        <div>
          <h4>Collections</h4>
          <ul>
            <li><Link to={`${ROUTE.SHOP}?category=montessori-toys`}>Montessori Toys</Link></li>
            <li><Link to={`${ROUTE.SHOP}?category=wooden-puzzles`}>Wooden Puzzles</Link></li>
            <li><Link to={`${ROUTE.SHOP}?category=building-blocks`}>Building Blocks</Link></li>
            <li><Link to={`${ROUTE.SHOP}?category=sorting-and-stacking`}>Sorting &amp; Stacking</Link></li>
            <li><Link to={`${ROUTE.SHOP}?category=musical-toys`}>Musical Toys</Link></li>
            <li><Link to={`${ROUTE.SHOP}?category=pretend-play`}>Pretend Play</Link></li>
            <li><Link to={`${ROUTE.SHOP}?category=baby-and-toddler-toys`}>Baby &amp; Toddler Toys</Link></li>
          </ul>
        </div>

        <div>
          <h4>Customer Care</h4>
          <ul>
            <li><Link to={ROUTE.ABOUT}>About Our Craft</Link></li>
            <li><Link to={ROUTE.SHIPPING_RETURNS}>Shipping &amp; Returns</Link></li>
            <li><Link to={ROUTE.CONTACT}>Contact Us</Link></li>
            <li><Link to={ROUTE.CHECKOUT}>Cart &amp; WhatsApp Order</Link></li>
          </ul>
        </div>

        <div>
          <h4>Storefront</h4>
          <ul>
            <li><Link to={ROUTE.FEATURED_PRODUCTS}>Featured Toys</Link></li>
            <li><Link to={ROUTE.RECOMMENDED_PRODUCTS}>Recommended</Link></li>
            <li><Link to={ROUTE.ADMIN_LOGIN}>Store Admin</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
