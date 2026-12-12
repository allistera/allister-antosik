import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { carouselImageSizes, responsiveCarouselImage } from './carousel-images';
import items from '../data/carousel.json';

describe('carousel image sources', () => {
  it('caps each source set at the original width', async () => {
    for (const item of items) {
      for (const image of item.images) {
        const responsive = await responsiveCarouselImage(image);
        const { width } = await sharp(`public${image}`).metadata();
        expect(responsive.variants.map((variant) => variant.width))
          .toEqual([640, 960, 1200].filter((size) => size < width));
        if (width <= 1200) expect(responsive.srcset).toContain(`${image} ${width}w`);
      }
    }
    expect(carouselImageSizes).toContain('calc(100vw - 5rem)');
  });

  it('keeps external and non-screenshot sources unchanged', async () => {
    for (const image of ['https://example.com/image.webp', '/blog/diagram.svg', '']) {
      expect(await responsiveCarouselImage(image)).toEqual({ src: image, srcset: '', variants: [] });
    }
  });
});
