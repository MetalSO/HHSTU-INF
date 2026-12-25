import { render } from 'astro:content'
import type { Post } from './catalog'

export async function renderPost({ entry, legacyChapters }: Post) {
  const { Content, headings, remarkPluginFrontmatter } = await render(entry)
  const chapters = headings.filter((h) => h.depth === 2)
  for (const key of legacyChapters)
    if (!chapters.some((h) => h.slug === key)) throw Error('Missing legacy chapter ' + key)
  return { Content, chapters, demos: remarkPluginFrontmatter.demos }
}
