import authReducer from './authReducer';
import basketReducer from './basketReducer';
import filterReducer from './filterReducer';
import miscReducer from './miscReducer';
import productReducer from './productReducer';
import wishlistReducer from './wishlistReducer';

const rootReducer = {
  products: productReducer,
  basket: basketReducer,
  wishlist: wishlistReducer,
  auth: authReducer,
  filter: filterReducer,
  app: miscReducer
};

export default rootReducer;
