import { describe, expect, it } from 'vitest';
import { ADD_QTY_ITEM, ADD_TO_BASKET, MINUS_QTY_ITEM } from '../src/constants/constants.js';
import { calculateTotalPaise, displayMoney } from '../src/helpers/utils.js';
import basketReducer from '../src/redux/reducers/basketReducer.js';
import { selectFilter } from '../src/selectors/selector.js';

describe('Storefront cart & filter logic', () => {
  it('calculates cart totals in integer paise and formats INR', () => {
    const basket = [
      { id: 1, pricePaise: 149900, quantity: 1 },
      { id: 2, pricePaise: 59900, quantity: 2 }
    ];
    expect(calculateTotalPaise(basket)).toBe(269700);
    expect(displayMoney(269700)).toContain('2,697');
  });

  it('caps cart item quantity at stockQuantity', () => {
    let state = basketReducer([], {
      type: ADD_TO_BASKET,
      payload: { id: 1, name: 'Rainbow Arch', pricePaise: 149900, stockQuantity: 2, quantity: 1 }
    });
    state = basketReducer(state, { type: ADD_QTY_ITEM, payload: 1 });
    expect(state[0].quantity).toBe(2);
    state = basketReducer(state, { type: ADD_QTY_ITEM, payload: 1 });
    expect(state[0].quantity).toBe(2);
    state = basketReducer(state, { type: MINUS_QTY_ITEM, payload: 1 });
    expect(state[0].quantity).toBe(1);
    state = basketReducer(state, { type: MINUS_QTY_ITEM, payload: 1 });
    expect(state[0].quantity).toBe(1);
  });

  it('filters products by category, age group, stock, and price', () => {
    const products = [
      { id: 1, name: 'Rainbow', categorySlug: 'sorting-and-stacking', pricePaise: 149900, stockQuantity: 5, ageMinMonths: 18, ageMaxMonths: 72, isFeatured: true },
      { id: 2, name: 'Neem Rattle', categorySlug: 'baby-and-toddler-toys', pricePaise: 59900, stockQuantity: 0, ageMinMonths: 3, ageMaxMonths: 18, isFeatured: false }
    ];
    const filtered = selectFilter(products, {
      keyword: '',
      category: 'sorting-and-stacking',
      ageGroup: '3-6y',
      inStockOnly: true,
      minPrice: 0,
      maxPrice: 200000,
      sortBy: 'featured'
    });
    expect(filtered.map((p) => p.id)).toEqual([1]);
  });
});
