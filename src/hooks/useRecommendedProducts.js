import { fetchProducts } from '@/services/api';
import { useDidMount } from '@/hooks';
import { useEffect, useState } from 'react';

const useRecommendedProducts = (itemsCount = 6) => {
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const didMount = useDidMount(true);

  const fetchRecommendedProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchProducts({ recommended: 'true', limit: itemsCount });
      if (didMount) {
        setRecommendedProducts(res.products || []);
        setLoading(false);
      }
    } catch (e) {
      if (didMount) {
        setLoading(false);
        setError(e?.message || 'Failed to load recommended wooden toys.');
      }
    }
  };

  useEffect(() => {
    if (recommendedProducts.length === 0 && didMount) {
      fetchRecommendedProducts();
    }
  }, []);

  return {
    recommendedProducts,
    fetchRecommendedProducts,
    isLoading,
    error
  };
};

export default useRecommendedProducts;
