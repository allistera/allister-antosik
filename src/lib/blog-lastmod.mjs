import { readdirSync, readFileSync } from 'node:fs';
import { load as loadYaml } from 'js-yaml';
import { publicationSchema, isPublished, modifiedDate } from './publication.mjs';

/**
 * Parses a blog post's raw file content and returns its pubDate if it's a
 * published, already-live post, or null if it's a draft, scheduled for the
 * future, or has frontmatter that doesn't match the real content schema.
 */
export function parseBlogFrontmatter(raw, now = new Date()) {
  const frontmatterBlock = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  if (!frontmatterBlock) return null;

  const parsed = publicationSchema.safeParse(loadYaml(frontmatterBlock));
  if (!parsed.success || !isPublished(parsed.data, now)) return null;

  return parsed.data;
}

/** Sitemap <lastmod> for blog posts under `blogDir`, keyed by URL path. */
export function getBlogLastmod(blogDir) {
  const now = new Date();
  const lastmodByPath = new Map();

  for (const file of readdirSync(blogDir)) {
    if (!/\.(md|mdx)$/.test(file)) continue;
    const raw = readFileSync(new URL(file, blogDir), 'utf-8');
    const result = parseBlogFrontmatter(raw, now);
    if (!result) continue;

    const slug = file.replace(/\.(md|mdx)$/, '');
    lastmodByPath.set(`/blog/${slug}/`, modifiedDate(result));
  }

  return lastmodByPath;
}
