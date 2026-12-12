# Allister Antosik

Personal portfolio and blog: [allisterantosik.com](https://allisterantosik.com)

Built with [Astro](https://astro.build), Tailwind CSS, MDX, and Pagefind.

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

`npm run build` runs Astro, then [Pagefind](https://pagefind.app) to index `dist/` for site search. Search is available in the header after a production build (dev server has no index until you build once).

## Blog dates

Use ISO dates in frontmatter. Set `pubDate` for publication and optionally
`updatedDate` for the latest revision. The sitemap and article JSON-LD use
the revision date when present. Display dates use UTC. A future post becomes
visible on the first build after its publication time.

## Publish by email

An email from `me@allisterantosik.com` to `blog@allisterantosik.com` becomes a post. The subject is the title and the body, converted to Markdown, is the content. The post is committed to `main` as `src/content/blog/<title-as-slug>.md`, and Vercel deploys it like any other commit.

- The description is the opening paragraph and the date is the time the email arrived.
- Posts arrive without tags. Add up to two by editing the file; the build rejects more.
- A title that is already taken is not overwritten, and nothing is published.
- Attachments and images embedded in the email are not published. Images linked by URL are kept.

The conversion runs in the `blog-email-publish` Cloudflare Worker, which lives in the [Cookie-Worker](https://github.com/allistera/Cookie-Worker) repository along with its setup notes.

## Deploy (Vercel)

This project uses [Vercel’s static Astro deployment](https://docs.astro.build/en/guides/deploy/vercel/). No server-rendering adapter is needed: every route is generated at build time. `vercel.json` explicitly runs `npm run build` and serves `dist/`, including the Pagefind index.

1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new)
2. Deploy using the checked-in settings (`npm run build`; output directory `dist`)
3. Attach `allisterantosik.com` under Project → Settings → Domains

Or from the CLI:

```bash
npx vercel
npx vercel --prod
```

## Article images and code blocks

- Import raster images from `src/assets/blog/` and render them with
  `BlogImage.astro` in MDX. It generates responsive WebP variants, reserves the
  image's aspect ratio, and lazy-loads by default. Set `loading="eager"` only for
  an image actually visible above the fold. The older public diagram URLs remain
  available for existing links.
- Keep SVG diagrams as vectors with explicit `width`/`height`, `loading="lazy"`,
  and `decoding="async"`.
- Shiki generates code wrappers and copy buttons at build time. One delegated
  browser handler performs clipboard writes; no code blocks are reparented on load.
- Add original WebP screenshots to `public/screenshots/` and reference them in
  `src/data/carousel.json`. The static screenshot route uses Sharp to generate
  640px, 960px and 1200px thumbnails below the original width. The lightbox
  uses the original. Only commit the originals.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run build
npx playwright install
npm test
```

`npm run typecheck` runs TypeScript 7 and checks Astro components with
`@astrojs/check`. The `tools/astro-check` npm workspace isolates the checker's
TypeScript 6 peer dependency. A root `npm ci` installs both.

See [PROJECT.md](PROJECT.md) for the current architecture and data flows.
