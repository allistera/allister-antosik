import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { carouselImageSizes, responsiveCarouselImage } from './carousel-images';
import items from '../data/carousel.json';

describe('carousel image sources', () => {
  it('includes the intermediate width in every local screenshot source set', () => {
    for (const item of items) {
      for (const image of item.images) {
        const responsive = responsiveCarouselImage(image);
        expect(responsive.srcset).toContain('-960.webp 960w');
        for (const candidate of responsive.srcset.split(', ')) {
          const url = candidate.split(' ')[0]!;
          expect(existsSync(new URL(`../../public${url}`, import.meta.url))).toBe(true);
        }
      }
    }
    expect(carouselImageSizes).toContain('calc(100vw - 5rem)');
  });

  it('keeps external and non-screenshot sources unchanged', () => {
    for (const image of ['https://example.com/image.webp', '/blog/diagram.svg', '']) {
      expect(responsiveCarouselImage(image)).toEqual({ src: image, srcset: '' });
    }
  });
});
