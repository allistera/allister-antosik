import { site } from './src/lib/site.mjs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { codeBlockChrome } from './src/lib/code-blocks.mjs';
import { getBlogLastmod } from './src/lib/blog-lastmod.mjs';

const blogLastmod = getBlogLastmod(new URL('./src/content/blog/', import.meta.url));

// https://astro.build/config
export default defineConfig({
  site: site.url,
  trailingSlash: 'always',
  output: 'static',
  // Explicit Shiki syntax highlighting for Markdown + MDX (not Prism)
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: {
      // Dark theme aligned with zinc/emerald site chrome
      theme: 'github-dark-dimmed',
      transformers: [codeBlockChrome],
      wrap: true,
      // Use Shiki defaults (full bundle) — explicit lang list breaks MDX blocks
      // like ```env which Shiki doesn't have. Keep env as plaintext alias.
      langs: [],
      langAlias: { env: 'plaintext' },
    },
  },
  integrations: [
    mdx({
      // Inherit markdown.shikiConfig from the root markdown config
      syntaxHighlight: 'shiki',
    }),
    sitemap({
      serialize(item) {
        const lastmod = blogLastmod.get(new URL(item.url).pathname);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Let browsers reuse hashed modules between static pages.
    build: { assetsInlineLimit: (path) => path.endsWith('.js') ? false : undefined },
  },
});
