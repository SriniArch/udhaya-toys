import { MessageDisplay } from '@/components/common';
import { ProductShowcaseGrid } from '@/components/product';
import { useDocumentTitle, useFeaturedProducts, useScrollTop } from '@/hooks';
import React from 'react';

const FeaturedProducts = () => {
  useDocumentTitle('Featured Wooden Toys | Udhaya Wooden Toys', {
    description: 'Explore our curated featured collection of handcrafted wooden toys and Montessori learning sets.'
  });
  useScrollTop();

  const {
    featuredProducts,
    fetchFeaturedProducts,
    isLoading,
    error
  } = useFeaturedProducts(24);

  return (
    <main className="content">
      <div style={{ maxWidth: '124rem', margin: '0 auto', padding: '0 2.4rem' }}>
        <h1 style={{ fontSize: '4rem', margin: '0 0 0.8rem' }}>Featured Wooden Toys</h1>
        <p style={{ fontSize: '1.5rem', color: '#6d594b', marginBottom: '3rem' }}>
          Handpicked favourites crafted from seasoned neem, beech, and ivory wood.
        </p>

        {error && !isLoading ? (
          <MessageDisplay
            message={error}
            action={fetchFeaturedProducts}
            buttonLabel="Try Again"
          />
        ) : (
          <ProductShowcaseGrid products={featuredProducts} skeletonCount={6} />
        )}
      </div>
    </main>
  );
};

export default FeaturedProducts;
