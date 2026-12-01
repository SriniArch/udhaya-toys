import { ArrowRightOutlined } from '@ant-design/icons';
import { MessageDisplay } from '@/components/common';
import { ProductShowcaseGrid } from '@/components/product';
import { ABOUT, FEATURED_PRODUCTS, RECOMMENDED_PRODUCTS, SHOP } from '@/constants/routes';
import {
  useDocumentTitle,
  useFeaturedProducts,
  useRecommendedProducts,
  useScrollTop
} from '@/hooks';
import { fetchCategories } from '@/services/api';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  useDocumentTitle(
    'Udhaya Wooden Toys — Handcrafted Montessori & Wooden Toys India',
    {
      description: 'Shop heirloom-quality handcrafted wooden toys, Montessori materials, wooden puzzles, building blocks, and baby rattles made in India.'
    }
  );
  useScrollTop();

  const [categories, setCategories] = useState([]);
  const {
    featuredProducts,
    fetchFeaturedProducts,
    isLoading: isLoadingFeatured,
    error: errorFeatured
  } = useFeaturedProducts(6);
  const {
    recommendedProducts,
    fetchRecommendedProducts,
    isLoading: isLoadingRecommended,
    error: errorRecommended
  } = useRecommendedProducts(6);

  useEffect(() => {
    fetchCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => { });
  }, []);

  return (
    <main className="content">
      <div className="home" style={{ maxWidth: '124rem', margin: '0 auto', padding: '0 2.4rem' }}>
        <section className="wood-hero">
          <div>
            <span className="wood-hero-eyebrow">Handcrafted in India · Child-Safe Finishes</span>
            <h1>
              Heirloom Wooden Toys for Curious Little Minds
            </h1>
            <p>
              Thoughtfully turned from seasoned neem, beech, and ivory wood. Every piece is
              hand-sanded and finished with organic beeswax and vegetable dyes for calm,
              screen-free childhood wonder.
            </p>
            <div className="wood-hero-actions">
              <Link to={SHOP} className="button button-earthy">
                Explore All Toys &nbsp;
                <ArrowRightOutlined />
              </Link>
              <Link to={ABOUT} className="button button-border button-border-gray">
                Our Craft Story
              </Link>
            </div>
            <div className="wood-hero-trust">
              <span>✓ EN-71 Non-Toxic Dyes</span>
              <span>✓ Plastic-Free Packaging</span>
              <span>✓ Pan-India Delivery</span>
            </div>
          </div>
          <div className="wood-hero-visual">
            <img
              src="/assets/toys/rainbow-arch.svg"
              alt="Handcrafted Kaveri Rainbow Wooden Stacking Arch"
            />
          </div>
        </section>

        {categories.length > 0 && (
          <section style={{ marginBottom: '5.5rem' }}>
            <div className="display-header" style={{ marginBottom: '2rem' }}>
              <h2>Shop by Category</h2>
              <Link to={SHOP}>View Full Catalogue</Link>
            </div>
            <div className="wood-categories-grid">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`${SHOP}?category=${cat.slug}`}
                  className="wood-category-card"
                >
                  <div>
                    <h3>{cat.name}</h3>
                    <p>{cat.description}</p>
                  </div>
                  <span className="wood-category-count">
                    {cat.productCount} {cat.productCount === 1 ? 'toy' : 'toys'} →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="display" style={{ marginBottom: '5.5rem' }}>
          <div className="display-header">
            <h2>Featured Wooden Toys</h2>
            <Link to={FEATURED_PRODUCTS}>See All</Link>
          </div>
          {(errorFeatured && !isLoadingFeatured) ? (
            <MessageDisplay
              message={errorFeatured}
              action={fetchFeaturedProducts}
              buttonLabel="Try Again"
            />
          ) : (
            <ProductShowcaseGrid
              products={featuredProducts}
              skeletonCount={6}
            />
          )}
        </section>

        <section className="display">
          <div className="display-header">
            <h2>Parent Favourites</h2>
            <Link to={RECOMMENDED_PRODUCTS}>See All</Link>
          </div>
          {(errorRecommended && !isLoadingRecommended) ? (
            <MessageDisplay
              message={errorRecommended}
              action={fetchRecommendedProducts}
              buttonLabel="Try Again"
            />
          ) : (
            <ProductShowcaseGrid
              products={recommendedProducts}
              skeletonCount={6}
            />
          )}
        </section>
      </div>
    </main>
  );
};

export default Home;
