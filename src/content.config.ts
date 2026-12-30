import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
const key = z.string().regex(/^[a-z][a-z0-9-]*$/)
const label = z.string().trim().min(1)
const library = defineCollection({
  loader: glob({ base: './content', pattern: '**/*.md', generateId: ({ entry }) => entry }),
  schema: z.object({
    id: key,
    title: label,
    courseId: key,
    summary: z.string().default(''),
    date: z.iso.date(),
    // 仅在单门课的默认目录中使用，例如先读基础讲义再做专项练习。
    courseOrder: z.number().int().nonnegative().default(0),
    tags: z
      .array(label)
      .default([])
      .transform((tags) => [...new Set(tags)]),
    // 主题和章节标识随讲义维护，课程页只负责展示。
    topics: z.array(z.object({ name: label, chapters: z.array(key).min(1) })).default([]),
    layout: z.enum(['article', 'book']).default('article'),
    draft: z.boolean().default(false),
    cover: z.object({ type: z.number().int().min(0).max(2), label: z.string() }).optional(),
    legacy: z.string().optional(),
    legacyChapters: z.array(key).default([]),
    // 只为编译后的课程提供讲义下载。
    handout: z.boolean().default(false),
    variants: z.array(z.object({ key, name: label })).default([]),
    attachments: z
      .array(key)
      .default([])
      .transform((ids) => [...new Set(ids)]),
  }),
})
export const collections = { library }
