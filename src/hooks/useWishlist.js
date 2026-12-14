import { displayActionMessage } from '@/helpers/utils';
import { toggleWishlist as toggleWishlistAction } from '@/redux/actions/wishlistActions';
import { useDispatch, useSelector } from 'react-redux';

const useWishlist = () => {
  const wishlist = useSelector((state) => state.wishlist || []);
  const dispatch = useDispatch();

  const isWishlisted = (id) => wishlist.some((item) => item.id === id);

  const toggleWishlist = (product) => {
    const alreadySaved = isWishlisted(product.id);
    dispatch(toggleWishlistAction(product));
    displayActionMessage(
      alreadySaved ? 'Removed from wishlist' : 'Saved to wishlist',
      'info'
    );
  };

  return { wishlist, isWishlisted, toggleWishlist };
};

export default useWishlist;
