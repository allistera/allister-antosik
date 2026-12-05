import { test, expect } from '@playwright/test';

const route = '/blog/ai-within-kubernetes/';
const canonical = `https://allisterantosik.com${route}`;

test.describe('AI Training in Kubernetes article', () => {
  test('TC-AIK-01: The new article appears in the blog and latest writing', async ({ page }) => {
    await page.goto('/blog/');
    const card = page.locator('#blog-posts-list .blog-post-card').first();
    await expect(card.locator('h2')).toHaveText('AI Training in Kubernetes');
    await expect(card.locator('a')).toHaveAttribute('href', route);
    await expect(card.locator('.blog-card-tag')).toHaveText(['#Kubernetes', '#AI']);
    await expect(card.locator('.reading-time')).toContainText(/\d+ min read/);

    await page.goto('/');
    await expect(page.getByRole('link', { name: 'AI Training in Kubernetes', exact: true })).toHaveAttribute('href', route);
  });

  test('TC-AIK-02: The article renders with publication and SEO metadata', async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main h1')).toHaveText('AI Training in Kubernetes');
    await expect(page.locator('article h1')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /GPU scheduling.*checkpoints/);
    await expect(page.locator('main time')).toHaveAttribute('datetime', '2026-12-05T00:00:00.000Z');
    await expect(page.locator('article p').first()).toContainText('A training pod can be');
    await expect(page.locator('article')).toContainText('My starting point would be one GPU');
  });

  test('TC-AIK-03: Contents, training manifests and examples are rendered', async ({ page }) => {
    await page.goto(route);
    const article = page.locator('article');
    await expect(article.locator('h2')).toHaveCount(15);
    const contents = page.getByRole('navigation', { name: /contents/i });
    const checkpointLink = contents.getByRole('link', { name: '7. Data, storage and checkpoints', exact: true });
    await checkpointLink.click();
    await expect(page).toHaveURL(/#7-data-storage-and-checkpoints$/);
    await expect(article.locator('pre').filter({ hasText: 'name: incident-classifier-training' })).toContainText('nvidia.com/gpu: 1');
    await expect(article.locator('pre').filter({ hasText: 'model = load_base_model()' })).toContainText('loss.backward()');
    await expect(article.locator('table')).toHaveCount(2);
    await expect(article.locator('pre[data-language="mermaid"]')).toHaveCount(0);
  });

  test('TC-AIK-04: Static diagrams load with reserved dimensions', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(request.url());
    });
    await page.goto(route);
    const diagrams = page.locator('article img');
    await expect(diagrams).toHaveCount(2);
    for (const image of await diagrams.all()) {
      await expect(image).toHaveAttribute('src', /^\/blog\/ai-within-kubernetes-.*\.svg$/);
      await expect(image).toHaveAttribute('width', '800');
      await expect(image).toHaveAttribute('height', /^[1-9]\d*$/);
      await expect(image).toHaveAttribute('loading', 'lazy');
      await expect(image).toHaveAttribute('decoding', 'async');
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(800);
    }
    expect(scripts.some((url) => /mermaid/i.test(url))).toBe(false);
  });

  test('TC-AIK-05: Code, diagrams and tables fit a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(route);
    await page.locator('article').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    for (const image of await page.locator('article img').all()) {
      const box = await image.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeLessThanOrEqual(288);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    }
  });

  test('TC-AIK-06: The article is included in RSS, sitemap and search', async ({ page, request }) => {
    const rss = await request.get('/rss.xml');
    expect(rss.ok()).toBe(true);
    expect(await rss.text()).toContain(canonical);
    const sitemap = await request.get('/sitemap-0.xml');
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain(canonical);

    await page.goto(route);
    const urls = await page.evaluate(async () => {
      const modulePath = '/pagefind/pagefind.js';
      const pagefind = await import(modulePath);
      const search = await pagefind.search('AI Training in Kubernetes');
      const results = await Promise.all(search.results.map((result: { data: () => Promise<{ url: string }> }) => result.data()));
      return results.map((result: { url: string }) => result.url);
    });
    expect(urls).toContain(route);
  });
});
