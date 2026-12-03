import React from 'react';

/**
 * Official Nhaka Construction Supplies logo (transparent PNG in /public/brand).
 *
 * Size it on one axis only (e.g. `h-9 w-auto sm:h-11`) and leave the other `auto`; the
 * intrinsic width/height attributes reserve the correct box before the image
 * loads, so the logo never stretches or shifts the layout.
 *
 * The artwork has dark green lettering, so on dark surfaces pass `plate` to
 * sit it on a white card where it stays legible.
 */
export const LOGO_SRC = '/brand/nhaka-logo.png';
const LOGO_W = 800;
const LOGO_H = 364;

export const BrandLogo: React.FC<{
  className?: string;
  plate?: boolean;
  plateClassName?: string;
  alt?: string;
}> = ({ className = 'h-10 w-auto', plate = false, plateClassName = '', alt = 'Nhaka Construction Supplies (Pvt) Ltd' }) => {
  const img = (
    <img
      src={LOGO_SRC}
      width={LOGO_W}
      height={LOGO_H}
      alt={alt}
      decoding="async"
      draggable={false}
      className={`block max-w-full select-none object-contain ${className}`}
    />
  );
  if (!plate) return img;
  return <span className={`inline-flex items-center rounded-[8px] bg-white px-2.5 py-1.5 shadow-sm ${plateClassName}`}>{img}</span>;
};
