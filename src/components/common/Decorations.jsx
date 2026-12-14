import React from 'react';

export const GoldenWavyBorder = ({ className = '' }) => (
  <div className={`ut-wavy-border ${className}`} aria-hidden="true">
    <svg
      width="100%"
      height="16"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', width: '100%', height: '16px' }}
    >
      <defs>
        <pattern
          id="ut-golden-wave"
          x="0"
          y="0"
          width="120"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 8 Q 30 1, 60 8 T 120 8"
            fill="none"
            stroke="#D6B575"
            strokeWidth="1.15"
          />
          <circle cx="30" cy="4.2" r="1.4" fill="#C9A255" />
          <circle cx="90" cy="11.8" r="1.4" fill="#C9A255" />
        </pattern>
      </defs>
      <rect width="100%" height="16" fill="url(#ut-golden-wave)" />
    </svg>
  </div>
);

export const GoldenFlowerIcon = () => (
  <span className="ut-nav-separator" aria-hidden="true">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12 2.5C13.4 2.5 14.3 4.3 14.7 5.9C16.2 5 18.2 5.2 19 6.3C19.8 7.4 19.3 9.3 18 10.4C19.7 10.9 20.9 12.2 20.6 13.6C20.3 15 18.5 15.6 16.8 15.5C17.4 17.1 16.8 18.9 15.5 19.5C14.2 20.1 12.6 19.1 12 17.6C11.4 19.1 9.8 20.1 8.5 19.5C7.2 18.9 6.6 17.1 7.2 15.5C5.5 15.6 3.7 15 3.4 13.6C3.1 12.2 4.3 10.9 6 10.4C4.7 9.3 4.2 7.4 5 6.3C5.8 5.2 7.8 5 9.3 5.9C9.7 4.3 10.6 2.5 12 2.5Z"
        fill="#E5C86B"
        stroke="#B5892E"
        strokeWidth="1.2"
      />
      <circle cx="12" cy="11.5" r="2.1" fill="#B5892E" />
    </svg>
  </span>
);

export const UTLogo = ({ size = 46 }) => (
  <span
    className="ut-logo-circle"
    style={{ width: `${size}px`, height: `${size}px` }}
    aria-hidden="true"
  >
    <svg viewBox="0 0 64 64" width={size} height={size} xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="30" fill="#FAF5EA" stroke="#4A2E1B" strokeWidth="1.6" />
      <circle
        cx="32"
        cy="32"
        r="25"
        fill="none"
        stroke="#C9A255"
        strokeWidth="1"
        strokeDasharray="2.2 2.2"
      />
      <text
        x="32"
        y="38.5"
        textAnchor="middle"
        fontFamily="'Playfair Display', 'Cormorant Garamond', Georgia, serif"
        fontSize="21"
        fontWeight="700"
        fill="#4A2E1B"
        letterSpacing="0.5"
      >
        UT
      </text>
    </svg>
  </span>
);

export const FloatingWhatsApp = ({ phone = '919994243899' }) => {
  const cleanPhone = String(phone || '919994243899').replace(/\D/g, '');
  const href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent('Hello Udhaya Toys, I would like to enquire about your handcrafted miniatures.')}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="ut-floating-whatsapp"
      aria-label="Chat with Udhaya Toys on WhatsApp"
      title="Chat on WhatsApp"
    >
      <svg viewBox="0 0 32 32" width="28" height="28" fill="#FFFFFF" xmlns="http://www.w3.org/2000/svg">
        <path d="M16.01 3.2C8.95 3.2 3.21 8.94 3.21 16c0 2.26.59 4.47 1.71 6.42L3.1 29.06l6.8-1.78a12.74 12.74 0 0 0 6.11 1.56h.01c7.05 0 12.8-5.74 12.8-12.8 0-3.42-1.33-6.64-3.75-9.05A12.71 12.71 0 0 0 16.01 3.2zm7.44 18.18c-.31.88-1.82 1.68-2.53 1.79-.64.1-1.46.14-2.36-.15-.55-.17-1.25-.41-2.15-.8-3.78-1.63-6.25-5.44-6.44-5.69-.19-.25-1.54-2.05-1.54-3.91 0-1.86.97-2.77 1.32-3.15.34-.38.75-.48 1-.48h.72c.23 0 .54-.09.85.64.31.75 1.07 2.61 1.16 2.8.09.19.16.41.03.66-.13.25-.19.41-.38.63-.19.22-.4.49-.57.66-.19.19-.39.4-.17.78.22.38.98 1.62 2.11 2.62 1.45 1.29 2.67 1.69 3.05 1.88.38.19.6.16.82-.09.22-.25.95-1.11 1.2-1.49.25-.38.51-.31.85-.19.35.13 2.2 1.04 2.58 1.23.38.19.63.28.72.44.09.16.09.91-.22 1.79z" />
      </svg>
    </a>
  );
};
