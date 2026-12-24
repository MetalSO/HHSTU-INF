import {courseFor,courses} from './courses'
import { getCollection, render } from 'astro:content'
import { statSync } from 'node:fs'
import records from '../../content/files.json'
export const base = import.meta.env.BASE_URL
export const href = (path: string) => base + path.split('/').map(encodeURIComponent).join('/')
const ids = new Set<string>()
function reserve(id: string) {
  if (ids.has(id)) throw Error('Duplicate resource: ' + id)
  ids.add(id)
}
export const files = records.map(({ id, category, file }) => {
  reserve(id)
  category = courseFor(category.trim()).title
  if (!/^[a-z][a-z0-9-]*$/.test(id) || !category || file.split('/').some((s) => !s || s === '..' || s.includes('\\')))
    throw Error(file)
  const stat = statSync('public/' + file)
  if (!stat.isFile()) throw Error(file)
  return {
    id,
    category,
    name: file.split('/').at(-1)!,
    url: href(file),
    size: Math.ceil(stat.size / 1024),
    type: file.split('.').at(-1)!.toUpperCase(),
  }
})
export const posts = (await getCollection('library'))
  .filter((p) => !p.data.draft)
  .sort((a, b) => b.data.date.localeCompare(a.data.date) || a.data.id.localeCompare(b.data.id))
  .map((entry, i) => {
    const d = entry.data
    reserve(d.id)
    const course = courseFor(d.category)
    const downloads = d.attachments.map((id) => {
      const f = files.find((f) => f.id === id)
      if (!f) throw Error(entry.id + ': unknown attachment ' + id)
      return f
    })
    return {
      ...d,
      entry, course,
      downloads,
      url: href('read/' + d.id + '/'),
      cover: { type: i % 3, label: '学习笔记', ...d.cover, i },
    }
  })
export function categoryId(name: string) {
  if (!name) return 'all'
  return /^(all$|main$|sort$|clear-history$|resource-query$|campus-links$|search$|theme$|reset$|category-)|\s/.test(
    name,
  )
    ? 'category-' + encodeURIComponent(name)
    : name
}
export const categories = courses.map(c=>c.title)

export async function renderPost({ entry, legacyChapters }: typeof posts[number]) {
  const { Content, headings, remarkPluginFrontmatter } = await render(entry)
  const chapters = headings.filter(h => h.depth === 2)
  for (const key of legacyChapters)
    if (!chapters.some(h => h.slug === key)) throw Error('Missing legacy chapter ' + key)
  return { Content, chapters, demos: remarkPluginFrontmatter.demos }
}
