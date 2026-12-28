import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const CATEGORIES = [
  'Christian Living',
  'Faith & Salvation',
  'Healing',
  'Family',
  'Church Life',
  'Leadership',
  'Weekly Encouragement',
] as const;

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    date: z.coerce.date(),
    category: z.enum(CATEGORIES),
    // Only breaks ties between posts that share a date. Lower comes first.
    order: z.number().default(0),
    description: z.string().max(160),
    author: z.string().default('Roger Loomis'),
  }),
});

export const collections = { posts };
