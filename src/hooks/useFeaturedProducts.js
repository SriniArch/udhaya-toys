import { fetchProducts } from '@/services/api';
import { useDidMount } from '@/hooks';
import { useEffect, useState } from 'react';

const useFeaturedProducts = (itemsCount = 6) => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const didMount = useDidMount(true);

  const fetchFeaturedProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchProducts({ featured: 'true', limit: itemsCount });
      if (didMount) {
        setFeaturedProducts(res.products || []);
        setLoading(false);
      }
    } catch (e) {
      if (didMount) {
        setLoading(false);
        setError(e?.message || 'Failed to load featured wooden toys.');
      }
    }
  };

  useEffect(() => {
    if (featuredProducts.length === 0 && didMount) {
      fetchFeaturedProducts();
    }
  }, []);

  return {
    featuredProducts,
    fetchFeaturedProducts,
    isLoading,
    error
  };
};

export default useFeaturedProducts;
