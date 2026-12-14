import { Boundary } from '@/components/common';
import { displayMoney } from '@/helpers/utils';
import { useBasket, useWishlist } from '@/hooks';
import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { clearWishlist, removeFromWishlist } from '@/redux/actions/wishlistActions';

export const openWishlistDrawer = () => {
  document.body.classList.remove('is-basket-open');
  document.body.classList.add('is-wishlist-open');
};

export const closeWishlistDrawer = () => {
  document.body.classList.remove('is-wishlist-open');
};

export const toggleWishlistDrawer = () => {
  if (document.body.classList.contains('is-wishlist-open')) {
    closeWishlistDrawer();
  } else {
    openWishlistDrawer();
  }
};

const WishlistDrawer = () => {
  const { wishlist } = useWishlist();
  const { addToBasket, isItemOnBasket } = useBasket();
  const { pathname } = useLocation();
  const dispatch = useDispatch();

  useEffect(() => {
    const handleOutsideClick = (e) => {
      const insideDrawer = e.target.closest('.ut-wishlist-drawer');
      const toggleBtn = e.target.closest('.ut-wishlist-toggle');
      if (!insideDrawer && !toggleBtn && document.body.classList.contains('is-wishlist-open')) {
        closeWishlistDrawer();
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  if (pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <Boundary>
      <div className="ut-wishlist-drawer" aria-label="Wishlist drawer">
        <div className="basket-list">
          <div className="basket-header">
            <h3 className="basket-header-title">
              Wishlist &nbsp;
              <span>
                ({wishlist.length} {wishlist.length === 1 ? 'item' : 'items'})
              </span>
            </h3>
            <button
              className="button button-border button-border-gray button-small"
              onClick={closeWishlistDrawer}
              type="button"
            >
              Close
            </button>
            <button
              className="button button-border button-border-gray button-small"
              disabled={wishlist.length === 0}
              onClick={() => dispatch(clearWishlist())}
              type="button"
            >
              <span>Clear</span>
            </button>
          </div>

          {wishlist.length === 0 ? (
            <div className="basket-empty">
              <h5 className="basket-empty-msg">Your wishlist is empty</h5>
              <p style={{ fontSize: '1.3rem', color: '#877567' }}>
                Tap the heart icon on any handcrafted miniature to save it here.
              </p>
            </div>
          ) : (
            wishlist.map((product) => {
              const inCart = isItemOnBasket(product.id);
              const outOfStock = (product.stockQuantity ?? 1) <= 0;
              return (
                <div key={product.id} className="ut-wishlist-item">
                  <Link
                    to={`/product/${product.slug}`}
                    onClick={closeWishlistDrawer}
                    className="ut-wishlist-thumb"
                  >
                    <img
                      src={product.image || '/assets/toys/rainbow-arch.svg'}
                      alt={product.name}
                    />
                  </Link>
                  <div className="ut-wishlist-info">
                    <Link
                      to={`/product/${product.slug}`}
                      onClick={closeWishlistDrawer}
                      className="ut-wishlist-name"
                    >
                      {product.name}
                    </Link>
                    <div className="ut-wishlist-price">
                      {displayMoney(product.pricePaise)}
                    </div>
                    <div className="ut-wishlist-actions">
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addToBasket(product, 1)}
                        className="button button-small ut-btn-brown"
                      >
                        {outOfStock ? 'Sold Out' : inCart ? 'In Cart ✓' : 'Add to Cart'}
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatch(removeFromWishlist(product.id))}
                        className="button button-small button-border button-border-gray"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Boundary>
  );
};

export default WishlistDrawer;
