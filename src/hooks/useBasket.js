import { displayActionMessage } from '@/helpers/utils';
import { useDispatch, useSelector } from 'react-redux';
import { addToBasket as dispatchAddToBasket, removeFromBasket } from '@/redux/actions/basketActions';

const useBasket = () => {
  const basket = useSelector((state) => state.basket);
  const dispatch = useDispatch();

  const isItemOnBasket = (id) => !!basket.find((item) => item.id === id);

  const addToBasket = (product, quantity = 1) => {
    if (!product || product.stockQuantity <= 0) {
      displayActionMessage('This toy is currently out of stock.', 'error');
      return;
    }
    if (isItemOnBasket(product.id) && quantity === 1) {
      dispatch(removeFromBasket(product.id));
      displayActionMessage('Removed from cart', 'info');
    } else {
      dispatch(dispatchAddToBasket({ ...product, quantity }));
      displayActionMessage('Added to cart', 'success');
    }
  };

  return { basket, isItemOnBasket, addToBasket };
};

export default useBasket;
