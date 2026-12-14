import { displayMoney } from '@/helpers/utils';
import { useBasket, useWishlist } from '@/hooks';
import PropType from 'prop-types';
import React from 'react';
import { Link } from 'react-router-dom';

const getCategoryBadgeLabel = (product) => {
  const hay = `${product.categorySlug || ''} ${product.categoryName || ''} ${product.material || ''} ${product.name || ''}`.toLowerCase();
  if (hay.includes('brass')) return 'Brass';
  if (hay.includes('wood') || product.categorySlug) return 'Wooden';
  return product.categoryName || 'Craft';
};

const WoodenProductCard = ({ product }) => {
  const { addToBasket, isItemOnBasket } = useBasket();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const inCart = isItemOnBasket(product.id);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stockQuantity <= 0;
  const badgeLabel = getCategoryBadgeLabel(product);

  return (
    <article className="ut-product-card">
      <div className="ut-product-media">
        <span className="ut-category-badge">{badgeLabel}</span>

        <button
          type="button"
          className={`ut-wishlist-btn ${wishlisted ? 'is-wishlisted' : ''}`}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={wishlisted}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={wishlisted ? '#B85435' : 'none'}
            stroke={wishlisted ? '#B85435' : '#8A7562'}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        <Link to={`/product/${product.slug}`} className="ut-product-image-link">
          <img
            src={product.image || '/assets/toys/rainbow-arch.svg'}
            alt={product.name}
            loading="lazy"
          />
        </Link>
      </div>

      <div className="ut-product-body">
        <Link to={`/product/${product.slug}`} className="ut-product-title">
          {product.name}
        </Link>

        <div className="ut-product-divider" />

        <div className="ut-product-footer">
          <div className="ut-product-price-group">
            <span className="ut-product-price">{displayMoney(product.pricePaise)}</span>
            {product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise && (
              <span className="ut-product-compare-price">
                {displayMoney(product.compareAtPricePaise)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToBasket(product, 1)}
            className={`ut-add-cart-btn ${inCart ? 'is-in-cart' : ''}`}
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
    categorySlug: PropType.string,
    categoryName: PropType.string,
    material: PropType.string,
    pricePaise: PropType.number.isRequired,
    compareAtPricePaise: PropType.number,
    stockQuantity: PropType.number.isRequired,
    ageLabel: PropType.string,
    image: PropType.string
  }).isRequired
};

export default WoodenProductCard;
