import { courseFor } from './courses'
import { href } from './routes'
import { statSync } from 'node:fs'
import records from '../../content/files.json'

// 题卷与答案仍是两个独立下载项，按清单关联，避免依赖文件名或录入顺序。
const papers = new Map<string, { id: string; title: string; count: number; answer: string }>()
for (const { id, courseId, paper } of records) {
  if (!paper) continue
  const answer = records.find((item) => item.id === paper.answer)
  if (!answer || answer.courseId !== courseId || answer.paper || papers.has(paper.answer))
    throw Error('题卷缺少唯一的同课程答案：' + id)
  const pair = { id, ...paper }
  papers.set(id, pair)
  papers.set(paper.answer, pair)
}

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
    paper: papers.get(id),
    url: href(file),
    size: Math.ceil(stat.size / 1024),
    type: file.split('.').at(-1)!.toUpperCase(),
  }
})

export type Attachment = (typeof files)[number]

// 只组合本页同时收录的文件，单独引用答案时仍保留下载链接。
export function groupFiles(items: Attachment[]) {
  const groups = new Map<string, Attachment[]>()
  for (const item of items) {
    const key = item.paper?.id ?? item.id
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(item)
  }
  return [...groups.values()].map((group) => {
    const paper = group[0].paper
    if (paper && group[0].id === paper.answer) group.reverse()
    return { paper, group }
  })
}
