import { posts } from '../lib/catalog'
import { base } from '../lib/routes'
const xml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export function GET({ site }: { site: URL }) {
  const items = posts.map((p) => {
    const link = new URL(p.url, site)
    return `<item><title>${xml(p.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${xml(p.summary)}</description></item>`
  })
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>HHSTU</title><link>${new URL(base, site)}</link><description>课程资料和技术文章</description>${items.join('')}</channel></rss>`,
  )
}
