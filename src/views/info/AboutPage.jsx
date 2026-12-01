import { SHOP } from '@/constants/routes';
import { useDocumentTitle, useScrollTop } from '@/hooks';
import React from 'react';
import { Link } from 'react-router-dom';

const AboutPage = () => {
  useDocumentTitle('About Our Craft | Udhaya Wooden Toys', {
    description: 'Discover how Udhaya Wooden Toys crafts heirloom Montessori toys and wooden puzzles in India using seasoned neem, beech, and child-safe natural finishes.'
  });
  useScrollTop();

  return (
    <main className="content">
      <div style={{ padding: '0 2.4rem' }}>
        <article className="wood-prose">
          <span className="wood-pill" style={{ marginBottom: '1.2rem' }}>Our Story &amp; Craft</span>
          <h1>Crafted Slowly in Wood, Made for Generations of Play</h1>
          <p>
            At Udhaya Wooden Toys, we believe childhood deserves warmth, tactile honesty, and
            calm focus. Inspired by traditional Indian woodturning heritage and Montessori
            learning principles, every toy in our studio is shaped to invite open-ended
            discovery without flashing lights, batteries, or disposable plastic.
          </p>

          <h2>Thoughtful Timber &amp; Non-Toxic Finishes</h2>
          <p>
            We work with responsibly sourced Indian neem wood, seasoned beechwood, teak, and
            ivory wood. Our baby rattles and teethers are left completely unpainted and
            hand-rubbed with organic beeswax and cold-pressed oils. Colourful sets are
            finished exclusively with water-based, EN-71 compliant vegetable dyes.
          </p>

          <h2>Designed Around Real Developmental Milestones</h2>
          <ul>
            <li><strong>0–18 Months:</strong> Lightweight neem rattles, grasping rings, and object permanence boxes.</li>
            <li><strong>1–3 Years:</strong> Chunky peg puzzles, pull-along companions, and rainbow stackers.</li>
            <li><strong>3–8 Years:</strong> Architectural unit blocks, tangrams, acoustic xylophones, and small-world animal sets.</li>
          </ul>

          <div style={{ marginTop: '3rem' }}>
            <Link to={SHOP} className="button button-earthy">
              Explore Our Collection
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
};

export default AboutPage;
