import { CloseOutlined } from '@ant-design/icons';
import { BasketItemControl } from '@/components/basket';
import { ImageLoader } from '@/components/common';
import { displayMoney } from '@/helpers/utils';
import PropType from 'prop-types';
import React from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { removeFromBasket } from '@/redux/actions/basketActions';

const BasketItem = ({ product }) => {
  const dispatch = useDispatch();
  const onRemoveFromBasket = () => dispatch(removeFromBasket(product.id));

  return (
    <div className="basket-item">
      <BasketItemControl product={product} />
      <div className="basket-item-wrapper">
        <div className="basket-item-img-wrapper">
          <ImageLoader
            alt={product.name}
            className="basket-item-img"
            src={product.image}
          />
        </div>
        <div className="basket-item-details">
          <Link
            to={`/product/${product.slug}`}
            onClick={() => document.body.classList.remove('is-basket-open')}
          >
            <h4 className="underline basket-item-name">
              {product.name}
            </h4>
          </Link>
          <div className="basket-item-specs">
            <div>
              <span className="spec-title">Qty</span>
              <h5 className="my-0">{product.quantity}</h5>
            </div>
            {product.sku && (
              <div>
                <span className="spec-title">SKU</span>
                <h5 className="my-0">{product.sku}</h5>
              </div>
            )}
            {product.ageLabel && (
              <div>
                <span className="spec-title">Age</span>
                <h5 className="my-0">{product.ageLabel}</h5>
              </div>
            )}
          </div>
        </div>
        <div className="basket-item-price">
          <h4 className="my-0">{displayMoney((product.pricePaise || 0) * (product.quantity || 1))}</h4>
        </div>
        <button
          aria-label={`Remove ${product.name}`}
          className="basket-item-remove button button-border button-border-gray button-small"
          onClick={onRemoveFromBasket}
          type="button"
        >
          <CloseOutlined />
        </button>
      </div>
    </div>
  );
};

BasketItem.propTypes = {
  product: PropType.shape({
    id: PropType.number.isRequired,
    slug: PropType.string,
    sku: PropType.string,
    name: PropType.string.isRequired,
    pricePaise: PropType.number.isRequired,
    quantity: PropType.number.isRequired,
    stockQuantity: PropType.number,
    ageLabel: PropType.string,
    image: PropType.string
  }).isRequired
};

export default BasketItem;
