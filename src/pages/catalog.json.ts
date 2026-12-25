import { render } from 'astro:content'
import { posts } from '../lib/catalog'
import { files } from '../lib/attachments'
import { base } from '../lib/routes'

// The same Markdown pass assigns chapter anchors and extracts searchable text.
export async function GET() {
  const articles = await Promise.all(
    posts.map(async ({ entry, title, url, tags, legacy, category }) => {
      const { remarkPluginFrontmatter, headings } = await render(entry)
      const sections = remarkPluginFrontmatter.searchSections
      const anchors = ['intro', ...headings.filter((h) => h.depth === 2).map((h) => h.slug)]
      if (
        !Array.isArray(sections) ||
        sections.length !== anchors.length ||
        sections.some((section, i) => section.anchor !== anchors[i])
      )
        throw Error('Invalid search chapters: ' + entry.id)
      return { path: url.slice(base.length), title, category, tags: tags.join(' '), legacy, sections }
    }),
  )
  const attachments = files.map(({ url, category, name }) => ({
    path: url.slice(base.length),
    category,
    title: name,
  }))
  return Response.json({ base, articles, attachments })
}
