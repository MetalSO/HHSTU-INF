import { courseFor } from './courses'
import { getCollection } from 'astro:content'
import { files } from './attachments'
import { href } from './routes'

const ids = new Set<string>()
function reserve(id: string) {
  if (ids.has(id)) throw Error('Duplicate resource: ' + id)
  ids.add(id)
}
const byId = new Map(files.map((file) => [file.id, file]))
for (const file of files) reserve(file.id)
export const posts = (await getCollection('library'))
  .filter((p) => !p.data.draft)
  .sort((a, b) => b.data.date.localeCompare(a.data.date) || a.data.id.localeCompare(b.data.id))
  .map((entry, i) => {
    const d = entry.data
    reserve(d.id)
    const course = courseFor(d.courseId)
    const downloads = d.attachments.map((id) => {
      const f = byId.get(id)
      if (!f) throw Error(entry.id + ': unknown attachment ' + id)
      return f
    })
    return {
      ...d,
      entry,
      course,
      category: course.title,
      downloads,
      url: href('read/' + d.id + '/'),
      cover: { type: i % 3, label: '学习笔记', ...d.cover, i },
    }
  })

export type Post = (typeof posts)[number]
export function resourcesFor(courseId?: string) {
  return {
    posts: posts.filter((p) => !courseId || p.courseId === courseId),
    files: files.filter((f) => !courseId || f.courseId === courseId),
  }
}
