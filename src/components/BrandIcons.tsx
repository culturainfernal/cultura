import React from 'react';

interface IconProps {
  className?: string;
}

/** Estrella amarilla inspirada en la identidad visual de Cultura Infernal */
export const BrandStarIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 1.8l2.92 6.46 7.08.77-5.26 4.78 1.46 6.96L12 17.24l-6.2 3.53 1.46-6.96L2 9.03l7.08-.77L12 1.8z" />
  </svg>
);

/** Triángulo amarillo limpio tipo "play" sin letras para fichas con video */
export const BrandPlayTriangleIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M6.5 4.25a.75.75 0 0 1 1.13-.65l12.25 7.75a.75.75 0 0 1 0 1.3L7.63 20.4a.75.75 0 0 1-1.13-.65V4.25z" />
  </svg>
);
