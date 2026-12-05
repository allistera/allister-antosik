/** Shared by the server markup and client-side screenshot navigation. */
export const carouselImageSizes = '(min-width: 1280px) 576px, (min-width: 768px) calc(50vw - 4rem), calc(100vw - 5rem)';

export const responsiveCarouselImage = (image: string) => {
  if (!image.startsWith('/screenshots/') || !image.endsWith('.webp')) {
    return { src: image, srcset: '' };
  }

  const base = image.slice(0, -'.webp'.length);
  return {
    src: `${base}-640.webp`,
    srcset: [640, 960, 1200].map((width) => `${base}-${width}.webp ${width}w`).join(', '),
  };
};
