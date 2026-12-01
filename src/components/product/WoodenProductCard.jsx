import { displayMoney } from '@/helpers/utils';
import { useBasket } from '@/hooks';
import PropType from 'prop-types';
import React from 'react';
import { Link } from 'react-router-dom';

const WoodenProductCard = ({ product }) => {
  const { addToBasket, isItemOnBasket } = useBasket();
  const inCart = isItemOnBasket(product.id);
  const outOfStock = product.stockQuantity <= 0;

  return (
    <article className="wood-product-card">
      <Link to={`/product/${product.slug}`} className="wood-product-thumb">
        <img
          src={product.image || '/assets/toys/rainbow-arch.svg'}
          alt={product.name}
          loading="lazy"
        />
        {product.ageLabel && (
          <span className="wood-age-badge">{product.ageLabel}</span>
        )}
        {outOfStock && (
          <span className="wood-stock-badge">Out of Stock</span>
        )}
      </Link>
      <div className="wood-product-body">
        <span className="wood-product-cat">{product.categoryName || 'Wooden Toy'}</span>
        <Link to={`/product/${product.slug}`} className="wood-product-title">
          {product.name}
        </Link>
        <p className="wood-product-desc">
          {product.shortDescription || product.description}
        </p>
        <div className="wood-product-footer">
          <div className="wood-price-group">
            <span className="wood-price">{displayMoney(product.pricePaise)}</span>
            {product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise && (
              <span className="wood-compare-price">
                {displayMoney(product.compareAtPricePaise)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToBasket(product, 1)}
            className={`button button-small ${inCart ? 'button-border button-border-gray' : 'button-earthy'}`}
          >
            {outOfStock ? 'Sold Out' : inCart ? 'In Cart ✓' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
};

WoodenProductCard.propTypes = {
  product: PropType.shape({
    id: PropType.number.isRequired,
    slug: PropType.string.isRequired,
    name: PropType.string.isRequired,
    shortDescription: PropType.string,
    description: PropType.string,
    categoryName: PropType.string,
    pricePaise: PropType.number.isRequired,
    compareAtPricePaise: PropType.number,
    stockQuantity: PropType.number.isRequired,
    ageLabel: PropType.string,
    image: PropType.string
  }).isRequired
};

export default WoodenProductCard;
