import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const common = z.object({
  title: z.string(),
  date: z.coerce.date(),
  description: z.string(),
  draft: z.boolean().default(false),
  sample: z.boolean().default(false),
});

const note = common.extend({
  category: z.string(),
  tags: z.array(z.string()).default([]),
  pinned: z.boolean().default(false),
  featured: z.number().positive().optional(),
  image: z.string().optional(),
  imageAlt: z.string().optional(),
});

const loader = (name: string) => glob({
  base: './src/content/' + name,
  pattern: ['**/*.md', '!**/*.draft.md', '!**/_drafts/**', '!**/drafts/**', '!**/private/**'],
});

export const collections = {
  blog: defineCollection({ loader: loader('blog'), schema: note }),
  research: defineCollection({ loader: loader('research'), schema: note.extend({
    authors: z.string().optional(),
    venue: z.string().optional(),
    original: z.url({protocol:/^https$/}).optional(),
    pdf: z.string().regex(/^(?:https:\/\/[^\s]+|media\/[\w-]+\.pdf)$/).optional(),
  }) }),
  literature: defineCollection({
    loader: loader('literature'),
    schema: common.extend({ book: z.string(), chapter: z.number().int().positive() }),
  }),
};
