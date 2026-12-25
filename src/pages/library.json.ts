import { posts } from '../lib/catalog'
import { libraryEntry } from '../lib/markdown'

export async function GET() {
  return Response.json(await Promise.all(posts.map(libraryEntry)))
}
