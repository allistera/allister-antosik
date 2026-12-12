import { defineCollection } from 'astro:content';
import { z } from 'zod';
import { publicationSchema } from './lib/publication.mjs';
import { glob } from 'astro/loaders';

/**
 * Blog articles live only under `src/content/blog/`.
 * Supports Markdown (`.md`) and MDX (`.mdx`).
 */
const blog = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/blog',
  }),
  schema: publicationSchema.safeExtend({
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()).max(2),
  }),
});

export const collections = { blog };
