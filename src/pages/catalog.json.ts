import { renderPost } from '../lib/markdown'
import { posts } from '../lib/catalog'
import { files } from '../lib/attachments'
import { base } from '../lib/routes'

// The same Markdown pass assigns chapter anchors and extracts searchable text.
export async function GET() {
  const articles = await Promise.all(
    posts.map(async (post) => {
      const { title, url, tags, legacy, category } = post
      const { sections } = await renderPost(post)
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
