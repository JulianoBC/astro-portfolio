import { defineCollection, z } from 'astro:content';

const blogCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    titleEn: z.string().optional(),
    description: z.string(),
    descriptionEn: z.string().optional(),
    pubDate: z.coerce.date(),
    tags: z.array(z.string()),
  }),
});

const casesCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    titleEn: z.string().optional(),
    summary: z.string(),
    summaryEn: z.string().optional(),
    pubDate: z.coerce.date(),
    category: z.string(),
    density: z.array(z.string()).default([]),
    repo: z.string().optional(),
    proprietary: z.boolean().default(false),
    tags: z.array(z.string()).optional(),
  }),
});

const blogEnCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    tags: z.array(z.string()),
  }),
});

const casesEnCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    pubDate: z.coerce.date(),
    category: z.string(),
    density: z.array(z.string()).default([]),
    repo: z.string().optional(),
    proprietary: z.boolean().default(false),
    tags: z.array(z.string()).optional(),
  }),
});

export const collections = {
  blog: blogCollection,
  blogEn: blogEnCollection,
  cases: casesCollection,
  casesEn: casesEnCollection,
};
