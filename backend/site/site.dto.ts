import { z } from 'zod';

const id = z.string().trim().min(1).max(64);
const itemSchema = z.record(z.string().max(40), z.string().max(5000)).refine(item => typeof item.id === 'string' && item.id.length > 0, 'Each item needs an id');

/** Section data: texts, image URLs and lists of items. Rendered as text only, never as HTML. */
const sectionSchema = z.object({
  id,
  type: z.enum(['hero', 'features', 'about', 'blog', 'contact', 'cta', 'text']),
  visible: z.boolean(),
  data: z.record(z.string().max(40), z.union([z.string().max(10000), z.array(itemSchema).max(40)])),
});

export const siteContentSchema = z.object({ sections: z.array(sectionSchema).max(30) })
  .refine(content => JSON.stringify(content).length <= 400_000, 'The page is too large');

const blockSchema = z.object({
  id,
  type: z.enum(['paragraph', 'heading', 'quote', 'image', 'list']),
  text: z.string().max(20000).optional(),
  url: z.string().max(1000).optional(),
  caption: z.string().max(500).optional(),
});

export const blogPostSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  author: z.string().trim().max(120).optional(),
  slug: z.string().trim().max(120).default(''),
  excerpt: z.string().trim().max(600).default(''),
  coverUrl: z.string().trim().max(1000).nullable().default(null),
  blocks: z.array(blockSchema).max(300),
  published: z.boolean(),
});

export const assetSchema = z.object({
  mime: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  /** Base64 file contents (without the data: prefix). */
  data: z.string().min(10).max(8_000_000),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  contact: z.string().trim().min(5, 'Phone number or email is required').max(160),
  organization: z.string().trim().max(200).default(''),
  kind: z.enum(['partnership', 'study', 'other']),
  message: z.string().trim().min(5, 'Message is too short').max(3000),
  website: z.string().max(200).optional(),
});

export const messageUpdateSchema = z.object({ read: z.boolean() });

export const commentSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  email: z.union([z.literal(''), z.string().trim().max(160).pipe(z.email('Email is not valid'))]).optional(),
  content: z.string().trim().min(2, 'Comment is too short').max(2000),
  website: z.string().max(200).optional(),
});
export const commentUpdateSchema = z.object({ hidden: z.boolean() });
