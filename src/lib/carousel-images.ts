import sharp from 'sharp';
import { resolve } from 'node:path';

export const carouselImageSizes = '(min-width: 1280px) 576px, (min-width: 768px) calc(50vw - 4rem), calc(100vw - 5rem)';

export function screenshotPath(image: string) {
  return resolve('public', image.slice(1));
}

export async function responsiveCarouselImage(image: string) {
  if (!image.startsWith('/screenshots/') || !image.endsWith('.webp')) {
    return { src: image, srcset: '', variants: [] };
  }

  const { width, height } = await sharp(screenshotPath(image)).metadata();
  const variants = [640, 960, 1200]
    .filter((size) => size < width)
    .map((size) => ({ src: image.replace(/\.webp$/, `-${size}.webp`), width: size }));
  const candidates = [...variants];
  if (width <= 1200) candidates.push({ src: image, width });
  const thumbnail = candidates[0]!;
  return {
    src: thumbnail.src,
    width: thumbnail.width,
    height: Math.round(height * thumbnail.width / width),
    srcset: candidates.map((item) => `${item.src} ${item.width}w`).join(', '),
    variants,
  };
}
