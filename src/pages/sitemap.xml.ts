import { courses } from '../lib/courses'
import { posts, base } from '../lib/catalog'
export function GET({ site }: { site: URL }) {
  const urls = [
    base,
    base + 'resources/',
    ...courses.map(c=>c.url),
    base + 'campus/',
    base + 'faq/',
    base + 'about/',
    base + 'contact/',
    ...posts.map((p) => p.url),
  ].map((url) => `<url><loc>${new URL(url, site)}</loc></url>`)
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
  )
}
