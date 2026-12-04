import { CloseOutlined } from '@ant-design/icons';
import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const MaintenanceBanner = () => {
  const [isVisible, setIsVisible] = useState(true);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!isVisible) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsVisible(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible]);

  if (!isVisible || pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <div
      className="wood-revamp-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="revamp-banner-title"
    >
      <div className="wood-revamp-banner">
        <button
          type="button"
          className="wood-revamp-close"
          onClick={() => setIsVisible(false)}
          aria-label="Close notice"
        >
          <CloseOutlined />
        </button>

        <span className="wood-revamp-eyebrow">Site Update in Progress</span>
        <h2 id="revamp-banner-title">We&rsquo;re Refreshing Your Experience</h2>
        <p>
          We are currently revamping our website to bring you a smoother, more
          delightful shopping experience. Please check back soon&mdash;we
          apologize for any inconvenience caused.
        </p>

        <div className="wood-revamp-actions">
          <button
            type="button"
            className="button button-earthy"
            onClick={() => setIsVisible(false)}
          >
            Continue to Site
          </button>
        </div>
      </div>
    </div>
  );
};

export default MaintenanceBanner;
