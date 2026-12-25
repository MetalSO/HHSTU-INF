import { render } from 'astro:content'
import type { Post } from './catalog'

export async function renderPost({ entry, legacyChapters }: Post) {
  const { Content, headings, remarkPluginFrontmatter } = await render(entry)
  const chapters = headings.filter((h) => h.depth === 2)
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
  return { Content, chapters, sections, demos: remarkPluginFrontmatter.demos }
}

export async function libraryEntry(p: Post) {
  const { id, title, legacy, legacyChapters, url } = p
  const { chapters } = await renderPost(p)
  return {
    id,
    title,
    legacy,
    legacyChapters,
    url,
    chapters: [{ slug: 'intro', text: '介绍' }, ...chapters.map(({ slug, text }) => ({ slug, text }))],
  }
}
export type LibraryEntry = Awaited<ReturnType<typeof libraryEntry>>
