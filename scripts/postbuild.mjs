import { readFileSync, writeFileSync } from 'node:fs'
import { writeRedirects } from './legacy-redirects.mjs'
import { writeIndex } from './search-index.mjs'
import { validateLinks } from './validate-links.mjs'

const { base, articles, attachments } = JSON.parse(readFileSync('dist/catalog.json', 'utf8'))
writeRedirects(base, articles)
validateLinks(base, articles)
const resources = articles.map(({ path, title, category, tags }) => ({ path, title, category, tags }))
writeFileSync('dist/resources.json', JSON.stringify([...resources, ...attachments]))
await writeIndex(articles)
console.log('Checked links and indexed', articles.length, 'articles')
