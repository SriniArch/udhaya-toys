import {
  ADD_TO_WISHLIST,
  CLEAR_WISHLIST,
  REMOVE_FROM_WISHLIST,
  TOGGLE_WISHLIST
} from '@/constants/constants';

export const toggleWishlist = (product) => ({
  type: TOGGLE_WISHLIST,
  payload: product
});

export const addToWishlist = (product) => ({
  type: ADD_TO_WISHLIST,
  payload: product
});

export const removeFromWishlist = (id) => ({
  type: REMOVE_FROM_WISHLIST,
  payload: id
});

export const clearWishlist = () => ({
  type: CLEAR_WISHLIST
});
