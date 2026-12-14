import {
  ADD_TO_WISHLIST,
  CLEAR_WISHLIST,
  REMOVE_FROM_WISHLIST,
  TOGGLE_WISHLIST
} from '@/constants/constants';

export default (state = [], action) => {
  switch (action.type) {
    case TOGGLE_WISHLIST: {
      const exists = state.some((item) => item.id === action.payload.id);
      if (exists) {
        return state.filter((item) => item.id !== action.payload.id);
      }
      return [action.payload, ...state];
    }
    case ADD_TO_WISHLIST:
      return state.some((item) => item.id === action.payload.id)
        ? state
        : [action.payload, ...state];
    case REMOVE_FROM_WISHLIST:
      return state.filter((item) => item.id !== action.payload);
    case CLEAR_WISHLIST:
      return [];
    default:
      return state;
  }
};
