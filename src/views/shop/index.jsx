import { StorefrontCatalog } from '@/components/product';
import { useDocumentTitle, useScrollTop } from '@/hooks';
import React from 'react';

const Shop = () => {
  useDocumentTitle(
    'Shop Handcrafted Miniatures | Udhaya Toys',
    {
      description: 'Browse our complete collection of handcrafted brass and wooden miniatures crafted by Tamil Nadu artisans.'
    }
  );
  useScrollTop();

  return (
    <main className="content ut-main-content">
      <StorefrontCatalog />
    </main>
  );
};

export default Shop;
