import { render } from 'astro:content'
import type { Post } from './catalog'

export async function renderPost({ entry, legacyChapters, topics, handout }: Post) {
  const { Content, headings, remarkPluginFrontmatter } = await render(entry)
  const titles = headings.filter((h) => h.depth === 2)
  // 目录只编一次号。教材章号、译文步骤沿用作者的编号，正文和锚点不变。
  const authored = titles.some(({ text }) => /^(第[一二三四五六七八九十百\d]+章|\d+\.)\s/.test(text))
  const chapters = titles.map((h, i) => {
    const number = authored ? '' : String(i + 1).padStart(2, '0')
    const label = number && h.text.startsWith(number + ' ') ? h.text.slice(number.length + 1) : h.text
    return { ...h, number, label }
  })
  for (const topic of topics) {
    for (const slug of topic.chapters) {
      if (!chapters.some((h) => h.slug === slug)) throw Error(entry.id + ' 找不到主题章节 ' + slug)
    }
  }
  for (const key of legacyChapters)
    if (!chapters.some((h) => h.slug === key)) throw Error('Missing legacy chapter ' + key)
  const sections = remarkPluginFrontmatter.searchSections
  const anchors = ['intro', ...chapters.map((h) => h.slug)]
  if (
    !Array.isArray(sections) ||
    sections.length !== anchors.length ||
    sections.some((section, i) => section.anchor !== anchors[i])
  )
    throw Error('Invalid search chapters: ' + entry.id)
  const exerciseCount: number = remarkPluginFrontmatter.exercises?.length ?? 0
  // 课程目录与正文页展示同一份统计，章节、图解和题目均来自实际内容。
  const demos = remarkPluginFrontmatter.demos
  const stats = [
    chapters.length + (handout ? ' 章' : ' 节'),
    demos.length && demos.length + ' 个图解',
    exerciseCount && exerciseCount + ' 道随堂题',
  ].filter(Boolean).join(' · ')
  return { Content, chapters, sections, demos, exerciseCount, stats }
}

export async function libraryEntry(p: Post) {
  const { id, title, legacy, legacyChapters, url } = p
  const { chapters } = await renderPost(p)
  return {
    id,
    title,
    category: p.category,
    courseId: p.courseId,
    legacy,
    legacyChapters,
    url,
    chapters: [{ slug: 'intro', text: '介绍' }, ...chapters.map(({ slug, text }) => ({ slug, text }))],
  }
}
export type LibraryEntry = Awaited<ReturnType<typeof libraryEntry>>
