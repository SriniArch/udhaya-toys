import { StorefrontCatalog } from '@/components/product';
import { useDocumentTitle, useScrollTop } from '@/hooks';
import { applyFilter } from '@/redux/actions/filterActions';
import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';

const Home = () => {
  useDocumentTitle(
    'Udhaya Toys — Handcrafted miniature love from India',
    {
      description: 'Shop heirloom-quality handcrafted brass and wooden miniatures, Montessori materials, and traditional toys crafted by Tamil Nadu artisans.'
    }
  );
  useScrollTop();

  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(applyFilter({ category: '' }));
  }, []);

  return (
    <main className="content ut-main-content">
      <StorefrontCatalog />
    </main>
  );
};

export default Home;
