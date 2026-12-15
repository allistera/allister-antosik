import { test, expect } from '@playwright/test';

test.describe('Feature 4: Astro Markdown Blog (R4) - Tier 1 & Tier 2', () => {

  // TC-F4-01: Blog Index Listing
  test('TC-F4-01: Blog Index Listing', async ({ page }) => {
    await page.goto('/blog/');
    
    const mainHeading = page.locator('h1');
    await expect(mainHeading).toBeVisible();
    await expect(mainHeading).toContainText('SRE & AIOps Insights');

    const articleCards = page.locator('#blog-posts-list .blog-post-card');
    // Real articles from allistera.github.io (draft/future fixtures excluded)
    const count = await articleCards.count();
    expect(count).toBeGreaterThanOrEqual(4);

    await expect(page.locator('text=Two-Way iMessage/SMS for Home Assistant via Sendblue')).toBeVisible();
    await expect(page.locator('text=Clean Up Your GitHub Account')).toBeVisible();
    await expect(page.locator('text=Mass Uninstall iOS Apps with Apple Configurator on Mac')).toBeVisible();
    await expect(page.locator('text=Zero-Downtime Deployments with Kubernetes Rolling Updates')).toBeVisible();
    await expect(page.locator('text=Installing OpenClaw on Unraid')).toBeVisible();
    await expect(page.locator('text=Hono + Datastar: A Future-Resilient TypeScript Web Stack')).toBeVisible();
  });

  test('TC-F4-12: Canonical blog URLs use trailing slashes', async ({ page }) => {
    await page.goto('/blog/');

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://allisterantosik.com/blog/',
    );

    const postLinks = page.locator('#blog-posts-list .blog-post-card > div a');
    const hrefs = await postLinks.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    );
    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs.every((href) => /^\/blog\/[^/]+\/$/.test(href ?? ''))).toBe(true);
  });

  // TC-F4-02: Blog Post Metadata
  test('TC-F4-02: Blog Post Metadata', async ({ page }) => {
    await page.goto('/blog/');
    
    const firstCard = page.locator('#blog-posts-list .blog-post-card').first();
    await expect(firstCard).toBeVisible();

    // Tags are optional: a post published by email arrives without any.
    const taggedCard = page
      .locator('#blog-posts-list .blog-post-card')
      .filter({ has: page.locator('.blog-card-tag') })
      .first();
    await expect(taggedCard.locator('.blog-card-tag').first()).toBeVisible();
    
    const readingTime = firstCard.locator('.reading-time');
    await expect(readingTime).toBeVisible();
    await expect(readingTime).toContainText(/min read/);

    const cardContent = await firstCard.textContent();
    expect(cardContent).toMatch(/(January|February|March|April|May|June|July|August|September|October|November|December) \d+, \d{4}/);
  });

  // TC-F4-03: Blog Post Redirection
  test('TC-F4-03: Blog Post Redirection', async ({ page }) => {
    await page.goto('/blog/');
    
    const titleLink = page.locator('#blog-posts-list .blog-post-card a').first();
    const href = await titleLink.getAttribute('href');
    expect(href).not.toBeNull();
    expect(href).toContain('/blog/');

    await titleLink.click();
    await page.waitForURL(`**${href}`);
    
    const backBtn = page.locator('text=Back to Blog');
    await expect(backBtn).toBeVisible();
  });

  // TC-F4-04: Markdown Rendering Elements
  test('TC-F4-04: Markdown Rendering Elements', async ({ page }) => {
    await page.goto('/blog/zero-downtime-kubernetes-deployments/');
    
    const article = page.locator('article');
    await expect(article).toBeVisible();

    const h2 = article.locator('h2').first();
    await expect(h2).toBeVisible();
    await expect(h2).toContainText('How Rolling Updates Work');

    const p = article.locator('p').first();
    await expect(p).toBeVisible();

    const li = article.locator('li').first();
    await expect(li).toBeVisible();
    await expect(li).toContainText('maxSurge');

    const codeBlock = article.locator('pre').first();
    await expect(codeBlock).toBeVisible();
    await expect(codeBlock).toContainText('apiVersion: apps/v1');
  });

  // TC-F4-05: Blog Tag Filtering
  test('TC-F4-05: Blog Tag Filtering', async ({ page }) => {
    await page.goto('/blog/');
    
    const tagButton = page.locator('.tag-filter-btn[data-tag="Kubernetes"]');
    await expect(tagButton).toBeVisible();

    await tagButton.click();
    await page.waitForTimeout(200);

    const visibleCards = page.locator('#blog-posts-list .blog-post-card:not(.hidden)');
    const totalCards = await visibleCards.count();
    expect(totalCards).toBeGreaterThanOrEqual(1);
    
    for (let i = 0; i < totalCards; i++) {
      const cardTags = await visibleCards.nth(i).locator('.blog-card-tag').allTextContents();
      const hasTag = cardTags.some(t => t.includes('#Kubernetes'));
      expect(hasTag).toBe(true);
    }
  });

  // TC-F4-06: Future-Dated Posts Exclusion
  test('TC-F4-06: Future-Dated Posts Exclusion', async ({ page }) => {
    await page.goto('/blog/');
    
    const futurePost = page.locator('text=Fixture Future Post');
    await expect(futurePost).toBeHidden();
  });

  // TC-F4-07: Draft Status Exclusion
  test('TC-F4-07: Draft Status Exclusion', async ({ page }) => {
    await page.goto('/blog/');
    
    const draftPost = page.locator('text=Fixture Draft Post');
    await expect(draftPost).toBeHidden();
  });

  // TC-F4-08: Reading time present on longer posts
  test('TC-F4-08: Reading time on longer posts', async ({ page }) => {
    await page.goto('/blog/');
    
    const longPost = page.locator('.blog-post-card', { hasText: 'Two-Way iMessage/SMS for Home Assistant via Sendblue' });
    await expect(longPost).toBeVisible();

    const readingTime = longPost.locator('.reading-time');
    await expect(readingTime).toBeVisible();
    // Longer article should show more than 1 minute
    const text = await readingTime.textContent();
    const minutes = parseInt(text?.match(/(\d+)/)?.[1] || '0', 10);
    expect(minutes).toBeGreaterThanOrEqual(2);
  });

  // TC-F4-09: Real article slugs navigate correctly
  test('TC-F4-09: Real article slug navigation', async ({ page }) => {
    await page.goto('/blog/');
    
    const postLink = page.locator('.blog-post-card', { hasText: 'Clean Up Your GitHub Account' }).locator('a').first();
    await expect(postLink).toBeVisible();

    const href = await postLink.getAttribute('href');
    expect(href).toContain('/blog/clean-up-your-github-account');
    
    await postLink.click();
    await page.waitForURL('**/blog/clean-up-your-github-account/');
    
    const heading = page.locator('main h1').first();
    await expect(heading).toBeVisible();
    await expect(heading).toContainText('Clean Up Your GitHub Account');
  });

  // TC-F4-11: OpenClaw on Unraid article renders structured installation steps
  test('TC-F4-11: OpenClaw on Unraid article', async ({ page }) => {
    await page.goto('/blog/installing-openclaw-on-unraid/');

    const article = page.locator('article');
    await expect(page.locator('main h1').first()).toHaveText('Installing OpenClaw on Unraid');
    await expect(article.locator('h2', { hasText: 'Create the Docker Compose file' })).toBeVisible();
    await expect(article.locator('pre').filter({ hasText: 'openclaw-gateway:' }).first()).toBeVisible();
    await expect(article.locator('text=Security recommendations')).toBeVisible();
  });

  test('TC-F4-13: Hono and Datastar article renders with SEO metadata', async ({ page }) => {
    await page.goto('/blog/hono-datastar-future-resilient-stack/');

    await expect(page.locator('main h1').first()).toHaveText(
      'Hono + Datastar: A Future-Resilient TypeScript Web Stack',
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      'Build server-driven TypeScript apps with Hono and Datastar using HTML-first updates, portable Web APIs, and SSE only when streaming earns its keep.',
    );

    const article = page.locator('article');
    await expect(article.locator('h2', { hasText: 'What are Hono and Datastar?' })).toBeVisible();
    await expect(article.locator('h2', { hasText: 'Production guardrails' })).toBeVisible();
    await expect(
      article
        .locator('pre')
        .filter({ hasText: "import { streamSSE } from 'hono/streaming';" })
        .first(),
    ).toBeVisible();
  });

  test('TC-F4-14: wide article tables stay within the mobile page', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/blog/self-hosted-ai-developer-stack/');

    const table = page.locator('article table').first();
    await expect(table).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    const dimensions = await table.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);
  });


  // TC-F4-10: Blog 404 Routing
  test('TC-F4-10: Blog 404 Routing', async ({ page }) => {
    const response = await page.goto('/blog/invalid-slug/');
    
    expect(response?.status()).toBe(404);

    const errorBlock = page.locator('text=Error: Resource Not Found');
    await expect(errorBlock).toBeVisible();

    const returnBtn = page.locator('text=Return to Blog');
    await expect(returnBtn).toBeVisible();
    await expect(returnBtn).toHaveAttribute('href', '/blog/');

    const homeBtn = page.locator('main a', { hasText: 'Go home' });
    await expect(homeBtn).toBeVisible();
    await expect(homeBtn).toHaveAttribute('href', '/');
  });

  // TC-F4-15: Tag filter buttons expose their pressed state
  test('TC-F4-15: Tag filter buttons expose their pressed state', async ({ page }) => {
    await page.goto('/blog/');

    const allButton = page.locator('.tag-filter-btn[data-tag="all"]');
    const tagButton = page.locator('.tag-filter-btn[data-tag="Kubernetes"]');
    await expect(allButton).toHaveAttribute('aria-pressed', 'true');
    await expect(tagButton).toHaveAttribute('aria-pressed', 'false');

    await tagButton.click();
    await expect(tagButton).toHaveAttribute('aria-pressed', 'true');
    await expect(allButton).toHaveAttribute('aria-pressed', 'false');

    await allButton.click();
    await expect(allButton).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#blog-posts-list .blog-post-card.hidden')).toHaveCount(0);
  });

  // TC-F4-16: Markdown tables render with padded, bordered cells
  test('TC-F4-16: Markdown tables render with padded, bordered cells', async ({ page }) => {
    await page.goto('/blog/conventional-commits-for-sres/');

    const table = page.locator('article table').first();
    await expect(table).toBeVisible();

    const headerCell = table.locator('th').first();
    await expect(headerCell).toContainText('Type');

    const bodyCell = table.locator('tbody td').first();
    await expect(bodyCell).toBeVisible();

    const cellStyle = await bodyCell.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return {
        paddingLeft: parseFloat(style.paddingLeft),
        paddingTop: parseFloat(style.paddingTop),
        borderWidth: parseFloat(style.borderBottomWidth),
      };
    });
    expect(cellStyle.paddingLeft).toBeGreaterThan(0);
    expect(cellStyle.paddingTop).toBeGreaterThan(0);
    expect(cellStyle.borderWidth).toBeGreaterThan(0);
  });

  // TC-F4-17: Table of contents links to article sections
  test('TC-F4-17: Table of contents links to article sections', async ({ page }) => {
    await page.goto('/blog/installing-openclaw-on-unraid/');

    const toc = page.getByRole('navigation', { name: /contents/i });
    await expect(toc).toBeVisible();

    const firstLink = toc.locator('a').first();
    const href = await firstLink.getAttribute('href');
    expect(href).toMatch(/^#.+/);

    // Heading ids can start with a digit, so match by attribute rather than a CSS id selector
    const target = page.locator(`article [id="${href!.slice(1)}"]`);
    await expect(target).toHaveCount(1);

    await firstLink.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });


  test('TC-F4-18: Copy buttons copy only code and reset after success', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async (text: string) => { document.documentElement.dataset.copiedCode = text; } },
      });
    });
    await page.goto('/blog/zero-downtime-kubernetes-deployments/');
    const block = page.locator('.code-block-wrap').first();
    const expected = await block.locator('code').textContent();
    const button = block.getByRole('button', { name: 'Copy code' });
    await button.click();
    await expect(button).toHaveText('Copied');
    await expect(button).toBeDisabled();
    expect(await page.locator('html').getAttribute('data-copied-code')).toBe(expected);
    await expect(button).toHaveText('Copy');
    await expect(button).toBeEnabled();
  });

  test('TC-F4-19: Copy failures recover without an unhandled error', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async () => { throw new Error('Clipboard denied'); } },
      });
    });
    await page.goto('/blog/zero-downtime-kubernetes-deployments/');
    const button = page.getByRole('button', { name: 'Copy code' }).first();
    await button.click();
    await expect(button).toHaveText('Failed');
    await expect(button).toHaveText('Copy');
    await expect(button).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test('TC-F4-20: Latest Writing links to the three newest blog posts in order', async ({ page }) => {
    await page.goto('/blog/');
    const newest = await page.locator('#blog-posts-list .blog-post-card a').evaluateAll(
      (links) => links.slice(0, 3).map((link) => link.getAttribute('href')),
    );
    await page.goto('/');
    const latest = page.locator('section').filter({ hasText: 'Latest Writing' }).locator('article a');
    await expect(latest).toHaveCount(3);
    expect(await latest.evaluateAll((links) => links.map((link) => link.getAttribute('href')))).toEqual(newest);
  });

  test('TC-F4-21: Spatial SQL shows the charger query, results and both diagrams', async ({ page }) => {
    await page.goto('/blog/spatial-sql-for-postgresql/');
    const article = page.locator('article');
    await expect(article.locator('pre').filter({ hasText: 'WITH driver AS' })).toContainText(
      'ST_DWithin(c.location, d.location, 1000)',
    );
    await expect(article.locator('tbody td')).toHaveText(['Library', '313', 'Mill Road', '626']);
    for (const name of [/PostGIS runs inside PostgreSQL/, /27 matches/]) {
      const diagram = article.getByRole('img', { name });
      await diagram.scrollIntoViewIfNeeded();
      await expect(diagram).toHaveAttribute('srcset', /\.webp/);
      await expect.poll(() => diagram.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
  });
});
