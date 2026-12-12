import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseBlogFrontmatter } from './blog-lastmod.mjs';
import { formatPostDate, modifiedDate, publicationSchema } from './publication.mjs';
import { blogPostingSchema } from './schema';

describe('publication metadata', () => {
  const pubDate = new Date('2026-03-11T00:00:00Z');

  it('uses the UTC day for short and long dates', () => {
    const date = new Date('2026-03-10T23:30:00-07:00');
    expect(formatPostDate(date)).toBe('March 11, 2026');
    expect(formatPostDate(date, true)).toBe('Mar 11, 2026');
  });

  it('keeps publication and modification dates distinct', () => {
    const updatedDate = new Date('2026-04-01T00:00:00Z');
    const schema = blogPostingSchema({ title: 'Post', description: 'Example', url: '/blog/post/', pubDate, updatedDate });
    expect(schema.datePublished).toBe(pubDate.toISOString());
    expect(schema.dateModified).toBe(updatedDate.toISOString());
    expect(modifiedDate({ pubDate })).toBe(pubDate.toISOString());
    expect(publicationSchema.safeParse({ pubDate, updatedDate: new Date(0) }).success).toBe(false);
  });

  it('excludes drafts and honours the exact scheduled publication time', () => {
    const fixture = (name: string) => readFileSync(new URL(`../../tests/fixtures/_fixture-${name}.mdx`, import.meta.url), 'utf8');
    const scheduled = new Date('2030-01-01T00:00:00Z');
    expect(parseBlogFrontmatter(fixture('draft'), scheduled)).toBeNull();
    expect(parseBlogFrontmatter(fixture('future'), pubDate)).toBeNull();
    expect(parseBlogFrontmatter(fixture('future'), scheduled)?.pubDate).toEqual(scheduled);
  });
});
