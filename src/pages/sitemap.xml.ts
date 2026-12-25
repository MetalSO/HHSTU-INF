import { courses } from '../lib/courses'
import { posts } from '../lib/catalog'
import { sections } from '../lib/routes'
export function GET({ site }: { site: URL }) {
  const urls = [
    ...sections.map(([, url]) => url),
    ...courses.map(c => c.url),
    ...posts.map((p) => p.url),
  ].map((url) => `<url><loc>${new URL(url, site)}</loc></url>`)
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
  )
}
