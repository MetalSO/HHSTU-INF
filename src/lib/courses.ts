import { categoryId, courseUrl } from './routes'
import { z } from 'astro/zod'
import records from '../../content/courses.json'
export const icons = {
  // 三个相交的集合对应离散数学的容斥原理。
  venn: 'M80 10a40 40 0 1 0 0 80a40 40 0 1 0 0-80M53 56a40 40 0 1 0 0 80a40 40 0 1 0 0-80M107 56a40 40 0 1 0 0 80a40 40 0 1 0 0-80',
  tree: 'M80 25 40 76m40-51 40 51M40 76l-22 44m22-44 22 44m58-44-22 44m22-44 22 44',
  database: 'M22 32a58 20 0 1 0 116 0a58 20 0 1 0-116 0v78a58 20 0 0 0 116 0V32M22 71a58 20 0 0 0 116 0',
  globe:
    'M18 76a62 62 0 1 0 124 0a62 62 0 1 0-124 0M80 14c-67 0-67 124 0 124s67-124 0-124M18 76h124M30 40q50 25 100 0M30 112q50-25 100 0',
  book: 'M80 42Q51 18 12 26v88q39-8 68 16 29-24 68-16V26Q109 18 80 42v88M28 49l33 7m-33 14 33 7m38-21 33-7m-33 28 33-7',
  spark: 'M80 12Q85 70 144 76 85 82 80 140 75 82 16 76 75 70 80 12Z',
}
const schema = z.object({
  id: z
    .string()
    .regex(/^[a-z][a-z0-9-]*$/)
    .refine((id) => id !== 'all'),
  title: z.string().trim().min(1),
  legacyTitles: z.array(z.string().trim().min(1)).default([]),
  description: z.string().trim().min(1),
  color: z.string().regex(/^#[\da-f]{6}$/i),
  icon: z.enum(['tree', 'database', 'globe', 'book', 'spark', 'venn']),
})
export const courses = schema
  .array()
  .parse(records)
  .map((course) => ({
    ...course,
    url: courseUrl(course.id),
  }))
for (const key of ['id', 'title'] as const)
  if (new Set(courses.map((c) => c[key])).size !== courses.length) throw Error('Duplicate course ' + key)
export function courseFor(id: string) {
  const course = courses.find((c) => c.id === id)
  if (!course) throw Error('Unknown course: ' + id)
  return course
}

export const categories = courses.flatMap((c) => [c.title, ...c.legacyTitles])
export const courseAnchors = categories.map(categoryId)
if (new Set(courseAnchors).size !== courseAnchors.length) throw Error('Duplicate course anchor')
