import PropType from 'prop-types';
import React from 'react';
import WoodenProductCard from './WoodenProductCard';

const ProductShowcaseGrid = ({ products, skeletonCount = 6 }) => {
  if (!products || products.length === 0) {
    return (
      <div className="wood-products-grid">
        {Array.from({ length: skeletonCount }).map((_, idx) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={idx}
            className="wood-product-card"
            style={{ minHeight: '34rem', opacity: 0.55 }}
          >
            <div style={{ height: '22rem', background: '#f3ece1' }} />
            <div style={{ padding: '1.8rem' }}>
              <div style={{ height: '1.4rem', width: '40%', background: '#e7dbc9', borderRadius: '6px', marginBottom: '1rem' }} />
              <div style={{ height: '2.2rem', width: '80%', background: '#e7dbc9', borderRadius: '6px' }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="wood-products-grid">
      {products.map((product) => (
        <WoodenProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};

ProductShowcaseGrid.defaultProps = {
  skeletonCount: 6
};

ProductShowcaseGrid.propTypes = {
  products: PropType.arrayOf(PropType.object).isRequired,
  skeletonCount: PropType.number
};

export default ProductShowcaseGrid;
