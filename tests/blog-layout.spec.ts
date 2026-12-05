import { test, expect } from '@playwright/test';

test.describe('Blog column alignment', () => {
  for (const width of [320, 768, 1440]) {
    test(`TC-BLOG-LAYOUT-01: Prose matches the contents width at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const slug of ['coordinating-hardware-and-software-releases-at-scale', 'ai-within-kubernetes']) {
        await page.goto(`/blog/${slug}/`);
        const contents = await page.locator('.toc').boundingBox();
        expect(contents).not.toBeNull();
        const blocks = await page.locator('article > :is(p, ul, ol, blockquote)').all();
        expect(blocks.length).toBeGreaterThan(0);
        for (const block of blocks) {
          const box = await block.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.x).toBeCloseTo(contents!.x, 0);
          expect(box!.width).toBeCloseTo(contents!.width, 0);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      }
    });
  }

  test('TC-BLOG-LAYOUT-02: Responsive images use the full article column', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/blog/self-hosted-ai-developer-stack/');
    const contents = await page.locator('.toc').boundingBox();
    const image = page.locator('article img').first();
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    await expect(image).toHaveAttribute('sizes', '(min-width: 816px) 768px, (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)');
    const box = await image.boundingBox();
    expect(box).not.toBeNull();
    expect(contents).not.toBeNull();
    expect(box!.width).toBeCloseTo(contents!.width, 0);
    expect(box!.width).toBe(768);
  });
});
