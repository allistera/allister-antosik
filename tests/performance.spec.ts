import { test, expect } from '@playwright/test';

test.describe('Performance loading boundaries', () => {
  test('TC-PERF-01: Below-the-fold services stay off the initial request path', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', request => requests.push(request.url()));

    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(500);

    expect(requests.some(url => url.includes('/pagefind/pagefind-component-ui'))).toBe(false);
    expect(requests.some(url => url.includes('/vendor/htmx.min.js'))).toBe(false);
    expect(requests.some(url => url.includes('/api/projects/'))).toBe(false);
  });

  test('TC-PERF-02: Search assets load on search interaction', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    const searchScript = page.waitForResponse('**/pagefind/pagefind-component-ui.js');
    await page.locator('.site-search-trigger').click();
    await searchScript;

    await expect.poll(() => page.evaluate(() => Boolean(customElements.get('pagefind-modal-trigger')))).toBe(true);
    await expect(page.locator('pagefind-modal dialog[open]')).toBeVisible();
  });

  test('TC-PERF-02A: Search has one keyboard-operable control before loading', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    const trigger = page.locator('.site-search-trigger');
    await expect(trigger).not.toHaveAttribute('role');
    await expect(trigger).not.toHaveAttribute('tabindex');

    const button = trigger.locator('button');
    await expect(button).toBeVisible();
    await button.focus();
    await page.keyboard.press('Enter');

    await expect(page.locator('pagefind-modal dialog[open]')).toBeVisible();
  });

  test('TC-PERF-02C: Search control shows a focus indicator for keyboard users', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    const trigger = page.locator('.site-search-trigger');
    await expect(trigger).toHaveCSS('outline-style', 'none');

    await page.locator('header a[href="/"]').first().focus();
    await page.keyboard.press('Tab');

    await expect(trigger.locator('button')).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'solid');
  });

  test('TC-PERF-02B: Search retries after its script fails to load', async ({ page }) => {
    let attempts = 0;
    const pageErrors: string[] = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('**/pagefind/pagefind-component-ui.js*', route => {
      attempts += 1;
      return attempts === 1 ? route.abort() : route.continue();
    });
    await page.goto('/', { waitUntil: 'load' });

    const initialButton = page.locator('.site-search-trigger button');
    await initialButton.dispatchEvent('click');
    await expect(page.locator('#site-search-status')).toContainText('failed to load');

    await initialButton.dispatchEvent('click');
    await expect(page.locator('pagefind-modal dialog[open]')).toBeVisible();
    expect(attempts).toBe(2);
    expect(pageErrors).toEqual([]);
  });

  test('TC-PERF-03: Carousel uses responsive lazy-loaded images', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const image = page.locator('#carousel-container .carousel-slide.active .carousel-image');
    await expect(image).toHaveAttribute('loading', 'lazy');
    await expect(image).toHaveAttribute('fetchpriority', 'low');
    await expect(image).toHaveAttribute('src', '/screenshots/cookie-web-640.webp');
    await expect(image).toHaveAttribute('srcset', /cookie-web-960\.webp 960w/);
    await expect(image).toHaveAttribute('srcset', /cookie-web-1200\.webp 1200w/);
  });

  test('TC-PERF-04: Projects need no client-side request', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', request => requests.push(request.url()));
    await page.goto('/', { waitUntil: 'load' });
    await page.locator('#projects-list').scrollIntoViewIfNeeded();
    await expect(page.locator('#projects-list .project-card')).toHaveCount(6);
    expect(requests.some(url => url.includes('/api/projects/'))).toBe(false);
    expect(requests.some(url => url.includes('/vendor/htmx.min.js'))).toBe(false);
  });

  test('TC-PERF-05: Pages do not initialize or request Sentry', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', request => {
      if (request.resourceType() === 'script') scripts.push(request.url());
    });

    await page.goto('/', { waitUntil: 'load' });

    await expect(page.locator('meta[name="sentry-route-name"]')).toHaveCount(0);
    expect(scripts.some(url => /sentry|telemetry|\/_astro\/page\.[^/]+\.js$/i.test(url))).toBe(false);
    expect(await page.evaluate(() => '__SENTRY__' in window)).toBe(false);
  });

  test('TC-PERF-06: High-density mobile screens use the intermediate carousel image', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
    try {
      const page = await context.newPage();
      await page.goto('/');
      const image = page.locator('.carousel-slide.active .carousel-image');
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.currentSrc)).toContain('-960.webp');
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    } finally {
      await context.close();
    }
  });

  for (const slug of [
    'self-hosted-ai-developer-stack',
    'one-place-to-rule-them-all-mcp-and-skill-centralisation',
    'mass-uninstall-ios-apps-apple-configurator',
    'aws-lambda-microvms-browser-for-ai-agents',
    'coordinating-hardware-and-software-releases-at-scale',
  ]) {
    test(`TC-PERF-07: ${slug} images reserve space and load lazily`, async ({ page }) => {
      await page.goto(`/blog/${slug}/`);
      const images = page.locator('article img');
      expect(await images.count()).toBeGreaterThan(0);
      for (const image of await images.all()) {
        await expect(image).toHaveAttribute('width', /^[1-9]\d*$/);
        await expect(image).toHaveAttribute('height', /^[1-9]\d*$/);
        await expect(image).toHaveAttribute('loading', 'lazy');
        await expect(image).toHaveAttribute('decoding', 'async');
        await image.scrollIntoViewIfNeeded();
        await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
        const src = await image.getAttribute('src');
        if (src?.endsWith('.webp')) {
          await expect(image).toHaveAttribute('src', /^\/_astro\//);
          await expect(image).toHaveAttribute('srcset', /400w.*640w/);
          await expect(image).toHaveAttribute('sizes', /512px/);
        }
      }
    });
  }

  test('TC-PERF-08: Code wrappers exist before JavaScript runs', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto('/blog/zero-downtime-kubernetes-deployments/');
      const blocks = page.locator('article pre.astro-code');
      const count = await blocks.count();
      expect(count).toBeGreaterThan(0);
      await expect(page.locator('.code-block-wrap > pre.astro-code')).toHaveCount(count);
      await expect(page.locator('.code-block-wrap > .copy-code-btn')).toHaveCount(count);
      await expect(blocks.first()).toContainText('apiVersion: apps/v1');
      await expect(page.locator('.copy-code-btn').first()).toBeHidden();
    } finally {
      await context.close();
    }
  });
});
