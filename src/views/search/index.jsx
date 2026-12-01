import { MessageDisplay } from '@/components/common';
import { ProductShowcaseGrid } from '@/components/product';
import { useDocumentTitle, useScrollTop } from '@/hooks';
import { fetchProducts } from '@/services/api';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

const Search = () => {
  const { searchKey } = useParams();
  const decodedKey = decodeURIComponent(searchKey || '');
  useDocumentTitle(`Search: ${decodedKey} | Udhaya Wooden Toys`);
  useScrollTop();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchProducts({ search: decodedKey, limit: 50 })
      .then((res) => setProducts(res.products || []))
      .catch((err) => setError(err.message || 'Search failed.'))
      .finally(() => setLoading(false));
  }, [decodedKey]);

  return (
    <main className="content">
      <div style={{ maxWidth: '124rem', margin: '0 auto', padding: '0 2.4rem' }}>
        <h1 style={{ fontSize: '3.6rem', margin: '0 0 0.8rem' }}>
          Search results for &ldquo;{decodedKey}&rdquo;
        </h1>
        <p style={{ fontSize: '1.5rem', color: '#6d594b', marginBottom: '3rem' }}>
          {loading ? 'Searching...' : `${products.length} ${products.length === 1 ? 'toy' : 'toys'} found`}
        </p>

        {error && !loading ? (
          <MessageDisplay message={error} />
        ) : !loading && products.length === 0 ? (
          <MessageDisplay message={`No wooden toys matched "${decodedKey}".`} />
        ) : (
          <ProductShowcaseGrid products={loading ? [] : products} skeletonCount={4} />
        )}
      </div>
    </main>
  );
};

export default Search;
