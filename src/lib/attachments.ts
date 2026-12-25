import { courseFor } from './courses'
import { href } from './routes'
import { statSync } from 'node:fs'
import records from '../../content/files.json'
export const files = records.map(({ id, courseId, file }) => {
  const category = courseFor(courseId).title
  if (
    !/^[a-z][a-z0-9-]*$/.test(id) ||
    !category ||
    file.split('/').some((s) => !s || s === '..' || s.includes('\\'))
  )
    throw Error(file)
  const stat = statSync('public/' + file)
  if (!stat.isFile()) throw Error(file)
  return {
    id,
    category,
    courseId,
    name: file.split('/').at(-1)!,
    url: href(file),
    size: Math.ceil(stat.size / 1024),
    type: file.split('.').at(-1)!.toUpperCase(),
  }
})
