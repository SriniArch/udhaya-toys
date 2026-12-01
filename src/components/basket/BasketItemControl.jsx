import { MinusOutlined, PlusOutlined } from '@ant-design/icons';
import PropType from 'prop-types';
import React from 'react';
import { useDispatch } from 'react-redux';
import { addQtyItem, minusQtyItem } from '@/redux/actions/basketActions';

const BasketItemControl = ({ product }) => {
  const dispatch = useDispatch();
  const maxQty = product.stockQuantity || 20;

  const onAddQty = () => {
    if (product.quantity < maxQty) {
      dispatch(addQtyItem(product.id));
    }
  };

  const onMinusQty = () => {
    if (product.quantity > 1) {
      dispatch(minusQtyItem(product.id));
    }
  };

  return (
    <div className="basket-item-control">
      <button
        aria-label="Increase quantity"
        className="button button-border button-border-gray button-small basket-control basket-control-add"
        disabled={product.quantity >= maxQty}
        onClick={onAddQty}
        type="button"
      >
        <PlusOutlined style={{ fontSize: '9px' }} />
      </button>
      <button
        aria-label="Decrease quantity"
        className="button button-border button-border-gray button-small basket-control basket-control-minus"
        disabled={product.quantity <= 1}
        onClick={onMinusQty}
        type="button"
      >
        <MinusOutlined style={{ fontSize: '9px' }} />
      </button>
    </div>
  );
};

BasketItemControl.propTypes = {
  product: PropType.shape({
    id: PropType.number.isRequired,
    quantity: PropType.number.isRequired,
    stockQuantity: PropType.number
  }).isRequired
};

export default BasketItemControl;
