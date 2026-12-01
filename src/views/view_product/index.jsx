import { ArrowLeftOutlined, LoadingOutlined } from '@ant-design/icons';
import { MessageDisplay } from '@/components/common';
import { ProductShowcaseGrid } from '@/components/product';
import { RECOMMENDED_PRODUCTS, SHOP } from '@/constants/routes';
import { displayMoney } from '@/helpers/utils';
import {
  useBasket,
  useDocumentTitle,
  useProduct,
  useRecommendedProducts,
  useScrollTop
} from '@/hooks';
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

const ViewProduct = () => {
  const { slug } = useParams();
  const { product, isLoading, error } = useProduct(slug);
  const { addToBasket, isItemOnBasket } = useBasket();
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);

  useScrollTop();
  useDocumentTitle(
    product ? `${product.name} | Udhaya Wooden Toys` : 'Wooden Toy Details | Udhaya Wooden Toys',
    {
      description: product?.shortDescription || product?.description?.slice(0, 155),
      ogImage: product?.image,
      ogType: 'product'
    }
  );

  const {
    recommendedProducts,
    fetchRecommendedProducts,
    isLoading: isLoadingRec,
    error: errorRec
  } = useRecommendedProducts(3);

  useEffect(() => {
    if (product) {
      setSelectedImage(product.image || product.images?.[0]?.url || '/assets/toys/rainbow-arch.svg');
      setQuantity(1);
    }
  }, [product]);

  const galleryImages = product?.images?.length > 0
    ? product.images
    : product?.image
      ? [{ id: 'primary', url: product.image, altText: product.name }]
      : [];

  const structuredData = product ? {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: galleryImages.map((img) => (
      img.url.startsWith('http') ? img.url : `${window.location.origin}${img.url}`
    )),
    brand: {
      '@type': 'Brand',
      name: 'Udhaya Wooden Toys'
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: ((product.pricePaise || 0) / 100).toFixed(2),
      availability: product.stockQuantity > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock'
    }
  } : null;

  return (
    <main className="content">
      <div style={{ maxWidth: '124rem', margin: '0 auto', padding: '0 2.4rem' }}>
        {structuredData && (
          <script
            type="application/ld+json"
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
          />
        )}

        {isLoading && (
          <div className="loader" style={{ padding: '8rem 0' }}>
            <h4>Loading wooden toy details...</h4>
            <LoadingOutlined style={{ fontSize: '3rem' }} />
          </div>
        )}

        {error && !isLoading && (
          <MessageDisplay message={error} />
        )}

        {product && !isLoading && (
          <div>
            <Link to={SHOP} className="button-link d-inline-flex" style={{ alignItems: 'center', fontSize: '1.5rem' }}>
              <ArrowLeftOutlined />
              &nbsp; Back to Catalogue
            </Link>

            <div className="wood-pdp">
              <div>
                <div className="wood-gallery-main">
                  <img
                    src={selectedImage || product.image}
                    alt={product.name}
                  />
                </div>
                {galleryImages.length > 1 && (
                  <div className="wood-gallery-thumbs">
                    {galleryImages.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        className={selectedImage === img.url ? 'is-active' : ''}
                        onClick={() => setSelectedImage(img.url)}
                        aria-label={`View ${img.altText || product.name}`}
                      >
                        <img src={img.url} alt={img.altText || product.name} loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="wood-pdp-meta">
                  <span className="wood-pill">{product.categoryName}</span>
                  <span className="wood-pill">Age: {product.ageLabel}</span>
                  <span className="wood-pill">SKU: {product.sku}</span>
                </div>

                <h1 style={{ fontSize: '4.2rem', lineHeight: 1.12, margin: '0 0 1.2rem' }}>
                  {product.name}
                </h1>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.2rem', marginBottom: '1.6rem' }}>
                  <span style={{ fontSize: '2.8rem', fontWeight: 700, color: '#3b281b' }}>
                    {displayMoney(product.pricePaise)}
                  </span>
                  {product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise && (
                    <span style={{ fontSize: '1.8rem', color: '#9b887a', textDecoration: 'line-through' }}>
                      {displayMoney(product.compareAtPricePaise)}
                    </span>
                  )}
                  <span style={{
                    fontSize: '1.3rem',
                    fontWeight: 600,
                    color: product.stockQuantity > 0 ? '#557148' : '#b94a3e'
                  }}
                  >
                    {product.stockQuantity > 5
                      ? `In Stock (${product.stockQuantity} available)`
                      : product.stockQuantity > 0
                        ? `Only ${product.stockQuantity} left in stock`
                        : 'Currently Out of Stock'}
                  </span>
                </div>

                <p style={{ fontSize: '1.55rem', lineHeight: 1.7, color: '#5c493c', marginBottom: '2.2rem' }}>
                  {product.description}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem', flexWrap: 'wrap', marginBottom: '2.8rem' }}>
                  {product.stockQuantity > 0 && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid #e4d7c5', borderRadius: '10px', background: '#fffdf9' }}>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        style={{ padding: '1rem 1.4rem', border: 'none', background: 'transparent', fontSize: '1.6rem', cursor: 'pointer' }}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span style={{ padding: '0 1.2rem', fontSize: '1.5rem', fontWeight: 600 }}>{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
                        style={{ padding: '1rem 1.4rem', border: 'none', background: 'transparent', fontSize: '1.6rem', cursor: 'pointer' }}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={product.stockQuantity <= 0}
                    onClick={() => addToBasket(product, quantity)}
                    className={`button ${isItemOnBasket(product.id) ? 'button-border button-border-gray' : 'button-earthy'}`}
                  >
                    {product.stockQuantity <= 0
                      ? 'Out of Stock'
                      : isItemOnBasket(product.id)
                        ? 'Update / Remove from Cart'
                        : 'Add to Cart'}
                  </button>
                </div>

                {product.learningBenefits?.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '2.2rem', marginBottom: '0.8rem' }}>Learning &amp; Developmental Benefits</h3>
                    <ul className="wood-benefits-list">
                      {product.learningBenefits.map((benefit) => (
                        <li key={benefit}>✓ {benefit}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="wood-specs-card">
                  <dl>
                    <dt>Age Recommendation</dt>
                    <dd>{product.ageLabel}</dd>
                    <dt>Material &amp; Finish</dt>
                    <dd>{product.material}</dd>
                    {product.dimensions && (
                      <>
                        <dt>Dimensions</dt>
                        <dd>{product.dimensions}</dd>
                      </>
                    )}
                    {product.weightGrams && (
                      <>
                        <dt>Weight</dt>
                        <dd>{product.weightGrams} g</dd>
                      </>
                    )}
                    {product.careInstructions && (
                      <>
                        <dt>Care Instructions</dt>
                        <dd>{product.careInstructions}</dd>
                      </>
                    )}
                  </dl>
                </div>
              </div>
            </div>

            <div style={{ marginTop: '7rem' }}>
              <div className="display-header">
                <h2>You May Also Like</h2>
                <Link to={RECOMMENDED_PRODUCTS}>See All</Link>
              </div>
              {errorRec && !isLoadingRec ? (
                <MessageDisplay
                  message={errorRec}
                  action={fetchRecommendedProducts}
                  buttonLabel="Try Again"
                />
              ) : (
                <ProductShowcaseGrid products={recommendedProducts} skeletonCount={3} />
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
};

export default ViewProduct;
