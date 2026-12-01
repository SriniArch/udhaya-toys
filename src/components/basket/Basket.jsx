import { BasketItem, BasketToggle } from '@/components/basket';
import { Boundary } from '@/components/common';
import { CHECKOUT } from '@/constants/routes';
import { calculateTotalPaise, displayMoney } from '@/helpers/utils';
import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory, useLocation } from 'react-router-dom';
import { clearBasket } from '@/redux/actions/basketActions';

const Basket = () => {
  const basket = useSelector((state) => state.basket);
  const history = useHistory();
  const { pathname } = useLocation();
  const dispatch = useDispatch();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  const onCheckOut = () => {
    if (basket.length === 0) return;
    document.body.classList.remove('is-basket-open');
    history.push(CHECKOUT);
  };

  const onClearBasket = () => {
    if (basket.length !== 0) {
      dispatch(clearBasket());
    }
  };

  const subtotalPaise = calculateTotalPaise(basket);

  return (
    <Boundary>
      <div className="basket" aria-label="Shopping cart drawer">
        <div className="basket-list">
          <div className="basket-header">
            <h3 className="basket-header-title">
              Your Cart &nbsp;
              <span>
                ({basket.length} {basket.length === 1 ? 'item' : 'items'})
              </span>
            </h3>
            <BasketToggle>
              {({ onClickToggle }) => (
                <button
                  className="basket-toggle button button-border button-border-gray button-small"
                  onClick={onClickToggle}
                  type="button"
                >
                  Close
                </button>
              )}
            </BasketToggle>
            <button
              className="basket-clear button button-border button-border-gray button-small"
              disabled={basket.length === 0}
              onClick={onClearBasket}
              type="button"
            >
              <span>Clear</span>
            </button>
          </div>
          {basket.length <= 0 && (
            <div className="basket-empty">
              <h5 className="basket-empty-msg">Your cart is empty</h5>
              <p style={{ fontSize: '1.3rem', color: '#877567' }}>
                Explore our handcrafted wooden toys to add items.
              </p>
            </div>
          )}
          {basket.map((product) => (
            <BasketItem
              key={product.id}
              product={product}
            />
          ))}
        </div>
        <div className="basket-checkout">
          <div className="basket-total">
            <p className="basket-total-title">Subtotal:</p>
            <h2 className="basket-total-amount">
              {displayMoney(subtotalPaise)}
            </h2>
          </div>
          <button
            className="basket-checkout-button button button-earthy"
            disabled={basket.length === 0 || pathname === CHECKOUT}
            onClick={onCheckOut}
            type="button"
          >
            Proceed to Order
          </button>
        </div>
      </div>
    </Boundary>
  );
};

export default Basket;
