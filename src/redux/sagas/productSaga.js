import { GET_PRODUCTS, SEARCH_PRODUCT } from '@/constants/constants';
import { fetchProducts } from '@/services/api';
import { call, put } from 'redux-saga/effects';
import { setLoading, setRequestStatus } from '../actions/miscActions';
import { getProductsSuccess, searchProductSuccess } from '../actions/productActions';

function* handleError(e) {
  yield put(setLoading(false));
  yield put(setRequestStatus(e?.message || 'Failed to load wooden toys.'));
}

function* productSaga({ type, payload }) {
  switch (type) {
    case GET_PRODUCTS:
      try {
        yield put(setLoading(true));
        yield put(setRequestStatus(''));
        const result = yield call(fetchProducts, { limit: 100 });
        yield put(getProductsSuccess({
          products: result.products || [],
          total: result.total || 0,
          lastKey: null
        }));
        yield put(setLoading(false));
      } catch (e) {
        yield handleError(e);
      }
      break;

    case SEARCH_PRODUCT:
      try {
        yield put(setLoading(true));
        yield put(setRequestStatus(''));
        const result = yield call(fetchProducts, { search: payload?.searchKey || '', limit: 100 });
        yield put(searchProductSuccess({
          products: result.products || [],
          total: result.total || 0,
          lastKey: null
        }));
        yield put(setLoading(false));
      } catch (e) {
        yield handleError(e);
      }
      break;

    default:
      break;
  }
}

export default productSaga;
