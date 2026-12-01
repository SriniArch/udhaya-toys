import { fetchProductBySlug } from '@/services/api';
import { useDidMount } from '@/hooks';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

const useProduct = (slug) => {
  const storeProduct = useSelector((state) => state.products.items.find((item) => item.slug === slug));
  const [product, setProduct] = useState(storeProduct || null);
  const [isLoading, setLoading] = useState(!storeProduct);
  const [error, setError] = useState(null);
  const didMount = useDidMount(true);

  useEffect(() => {
    (async () => {
      if (!slug) return;
      try {
        setLoading(true);
        setError(null);
        const res = await fetchProductBySlug(slug);
        if (didMount) {
          setProduct(res.product || null);
          setLoading(false);
        }
      } catch (err) {
        if (didMount) {
          setLoading(false);
          setError(err?.message || 'Unable to load this wooden toy.');
        }
      }
    })();
  }, [slug]);

  return { product, isLoading, error };
};

export default useProduct;
