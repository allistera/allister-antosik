import sharp from 'sharp';
import items from '@/data/carousel.json';
import { responsiveCarouselImage, screenshotPath } from '@/lib/carousel-images';

export async function getStaticPaths() {
  const images = new Set(items.flatMap((item) => item.images));
  const sources = await Promise.all([...images].map(async (image) => {
    const { variants } = await responsiveCarouselImage(image);
    return variants.map(({ src, width }) => ({
      params: { name: src.slice('/screenshots/'.length, -'.webp'.length) },
      props: { image, width },
    }));
  }));
  return sources.flat();
}

export async function GET({ props }: { props: { image: string; width: number } }) {
  const data = await sharp(screenshotPath(props.image))
    .resize({ width: props.width, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/webp' } });
}
