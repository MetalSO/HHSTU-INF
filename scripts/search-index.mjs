import * as pagefind from 'pagefind'
import { tokens } from '../src/lib/tokens.mjs'

export async function writeIndex(articles) {
  const { index, errors } = await pagefind.createIndex()
  if (errors.length) throw Error(errors.join('\n'))
  try {
    for (const { path, title, category, tags, sections } of articles) {
      for (const { chapter, anchor, text } of sections) {
        const { errors } = await index.addCustomRecord({
          url: '/' + path + '#' + anchor,
          language: 'en',
          content: tokens([title, category, tags, chapter, text].join(' '), true),
          meta: { path, title, chapter, anchor, category, tags, text },
        })
        if (errors.length) throw Error(errors.join('\n'))
      }
    }
    const result = await index.writeFiles({ outputPath: 'dist/pagefind' })
    if (result.errors.length) throw Error(result.errors.join('\n'))
  } finally {
    await index.deleteIndex()
    await pagefind.close()
  }
}
