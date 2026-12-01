import {
  ADD_QTY_ITEM,
  ADD_TO_BASKET,
  CLEAR_BASKET,
  MINUS_QTY_ITEM,
  REMOVE_FROM_BASKET,
  SET_BASKET_ITEMS
} from '@/constants/constants';

export default (state = [], action) => {
  switch (action.type) {
    case SET_BASKET_ITEMS:
      return Array.isArray(action.payload) ? action.payload : [];
    case ADD_TO_BASKET: {
      const incoming = action.payload;
      if (!incoming || !incoming.id) return state;
      const existing = state.find((item) => item.id === incoming.id);
      if (existing) {
        const maxQty = incoming.stockQuantity || existing.stockQuantity || 20;
        return state.map((item) => (item.id === incoming.id
          ? { ...item, quantity: Math.min(maxQty, (item.quantity || 1) + (incoming.quantity || 1)) }
          : item));
      }
      return [{ ...incoming, quantity: incoming.quantity || 1 }, ...state];
    }
    case REMOVE_FROM_BASKET:
      return state.filter((product) => product.id !== action.payload);
    case CLEAR_BASKET:
      return [];
    case ADD_QTY_ITEM:
      return state.map((product) => {
        if (product.id === action.payload) {
          const maxQty = product.stockQuantity || 20;
          return {
            ...product,
            quantity: Math.min(maxQty, (product.quantity || 1) + 1)
          };
        }
        return product;
      });
    case MINUS_QTY_ITEM:
      return state.map((product) => {
        if (product.id === action.payload) {
          return {
            ...product,
            quantity: Math.max(1, (product.quantity || 1) - 1)
          };
        }
        return product;
      });
    default:
      return state;
  }
};
