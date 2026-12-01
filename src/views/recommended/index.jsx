import { MessageDisplay } from '@/components/common';
import { ProductShowcaseGrid } from '@/components/product';
import { useDocumentTitle, useRecommendedProducts, useScrollTop } from '@/hooks';
import React from 'react';

const RecommendedProducts = () => {
  useDocumentTitle('Recommended Wooden Toys | Udhaya Wooden Toys', {
    description: 'Parent-favourite Montessori and open-ended wooden toys recommended for Indian homes.'
  });
  useScrollTop();

  const {
    recommendedProducts,
    fetchRecommendedProducts,
    isLoading,
    error
  } = useRecommendedProducts(24);

  return (
    <main className="content">
      <div style={{ maxWidth: '124rem', margin: '0 auto', padding: '0 2.4rem' }}>
        <h1 style={{ fontSize: '4rem', margin: '0 0 0.8rem' }}>Parent Favourites</h1>
        <p style={{ fontSize: '1.5rem', color: '#6d594b', marginBottom: '3rem' }}>
          Most-loved wooden toys chosen by parents and Montessori educators.
        </p>

        {error && !isLoading ? (
          <MessageDisplay
            message={error}
            action={fetchRecommendedProducts}
            buttonLabel="Try Again"
          />
        ) : (
          <ProductShowcaseGrid products={recommendedProducts} skeletonCount={6} />
        )}
      </div>
    </main>
  );
};

export default RecommendedProducts;
