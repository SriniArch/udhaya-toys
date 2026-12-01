import { useLayoutEffect } from 'react';

function setMetaTag(attrName, attrValue, content) {
  if (!content) return;
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

const useDocumentTitle = (title, meta = {}) => {
  const { description, ogImage, ogType = 'website' } = meta;

  useLayoutEffect(() => {
    const finalTitle = title || 'Udhaya Wooden Toys — Handcrafted Wooden & Montessori Toys India';
    document.title = finalTitle;
    setMetaTag('property', 'og:title', finalTitle);
    setMetaTag('property', 'og:type', ogType);

    if (description) {
      setMetaTag('name', 'description', description);
      setMetaTag('property', 'og:description', description);
    }
    if (ogImage) {
      const absoluteImg = ogImage.startsWith('http')
        ? ogImage
        : `${window.location.origin}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`;
      setMetaTag('property', 'og:image', absoluteImg);
    }
  }, [title, description, ogImage, ogType]);
};

export default useDocumentTitle;
