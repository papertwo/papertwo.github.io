import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    pubDate: z.coerce.date(),
    // 文章语言：zh 放 src/content/blog/zh/，en 放 src/content/blog/en/
    lang: z.enum(['zh', 'en']),
    tags: z.array(z.string()).optional(),
    draft: z.boolean().optional(),
    // 可选合集：同一 slug 的文章会出现在同一个合集页，order 控制篇章顺序
    collection: z.object({
      name: z.string(),
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      order: z.number().int().positive().optional(),
    }).optional(),
  }),
});

export const collections = { blog };
