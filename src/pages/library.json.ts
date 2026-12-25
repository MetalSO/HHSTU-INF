import { posts } from '../lib/catalog'
import { renderPost } from '../lib/markdown'
export async function GET() {
  const library = await Promise.all(
    posts.map(async (p) => {
      const { id, title, legacy, legacyChapters, url } = p
      const { chapters } = await renderPost(p)
      return {
        id,
        title,
        legacy,
        legacyChapters,
        url,
        chapters: [
          { slug: 'intro', text: '介绍' },
          ...chapters.map(({ slug, text }) => ({ slug, text })),
        ],
      }
    }),
  )

  return Response.json(library)
}
