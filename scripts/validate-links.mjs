import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { sep } from 'node:path'
import { load } from 'cheerio'
export function validateLinks(base, articles) {
  const html = (path) => load(readFileSync('dist/' + path + 'index.html', 'utf8'))

  const pages = new Map()
  for (const file of readdirSync('dist', { recursive: true })) {
    const name = file.split(sep).join('/')
    if (!/(^|\/)index\.html$/.test(name)) continue
    const path = name.slice(0, -'index.html'.length)
    pages.set(path, html(path))
  }

  const anchors = new Map()
  for (const [path, $] of pages) {
    const ids = new Set()
    for (const node of $('[id]').toArray()) {
      const id = $(node).attr('id')
      if (ids.has(id)) throw Error(path + ' duplicate id ' + id)
      ids.add(id)
    }
    for (const choice of $('.choices input').toArray()) ids.add(choice.attribs.value)
    anchors.set(path, ids)
  }
  for (const [path, $] of pages) {
    for (const item of $('a[href],img[src]').toArray()) {
      const url = new URL($(item).attr('href') ?? $(item).attr('src'), 'https://local' + base + path)
      if (url.origin !== 'https://local') continue
      const dest = decodeURIComponent(url.pathname.slice(base.length))
      if (!url.pathname.startsWith(base) || !existsSync('dist/' + dest))
        throw Error(path + ' broken link ' + url)
      const ids = anchors.get(dest.replace(/(^|\/)index\.html$/, '$1'))
      if (ids && url.hash && !ids.has(decodeURIComponent(url.hash.slice(1))))
        throw Error(path + ' missing anchor ' + url)
    }
  }

  for (const { path, sections } of articles) {
    for (const { anchor } of sections)
      if (!anchors.get(path)?.has(anchor)) throw Error('Missing indexed anchor ' + path + '#' + anchor)
  }
}
