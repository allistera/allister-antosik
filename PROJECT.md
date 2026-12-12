# Bloggy architecture

Bloggy is a statically generated Astro 7 portfolio and MDX blog. Vercel serves `dist/` directly without a server-rendering adapter; there is no application server or database at runtime.

## Main data flows

- `src/pages/index.astro` renders the homepage and project cards at build time. Project content is maintained in `src/data/projects.ts` and needs no browser request.
- `src/content/blog/` contains MDX posts, and plain Markdown posts published by email (see the README). Astro's content collection validates frontmatter, filters unpublished posts, and generates the blog index, post routes, RSS feed, sitemap entries, and JSON-LD metadata.
- `src/data/carousel.json` is imported by `src/components/Carousel.astro` during the build. The component renders complete slide HTML; the lazy client module in `src/scripts/carousel.ts` only adds navigation and the screenshot dialog.
- Article raster images use `BlogImage.astro` and assets in `src/assets/blog/` for build-time responsive WebP generation. SVG diagrams keep their vector format and explicit dimensions. Shiki generates code-block chrome during the build, with a delegated clipboard handler in the browser.
- Pagefind indexes the generated `dist/` directory after the Astro build. `src/scripts/search.ts` loads its browser component on search interaction. Shared scripts use hashed URLs for caching across pages.
- `src/lib/site.mjs` defines site and author metadata. `src/lib/publication.mjs` shares publication rules, UTC formatting and revision dates between Astro and the sitemap. Publication fixtures live outside the content collection in `tests/fixtures/`.

## Runtime boundaries

The browser receives static HTML, CSS, images, and small interaction modules. The carousel module loads when its section approaches the viewport, and Pagefind loads on search interaction. No authentication, tenant data, uploads, background jobs, server endpoints, or runtime GitHub API calls exist.

## Source layout

```text
src/
├── assets/blog/      Source raster images for build-time optimization
├── components/       Astro UI components
├── content/blog/     MDX posts
├── data/             Build-time carousel and project data
├── layouts/          Shared document layout
├── lib/              Content, SEO, schema, and build-time helpers
├── pages/            Static routes, screenshot variants and RSS
├── scripts/          Lazy browser interaction modules
└── styles/           Global Tailwind styles
tests/                Playwright browser tests
```

See `README.md` for setup, deployment and validation commands.
