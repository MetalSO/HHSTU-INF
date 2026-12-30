import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, sep } from 'node:path'
import { load } from 'cheerio'

function pageLinks($) {
  const links = new Set()
  for (const element of $('a[href], img[src], script[src], link[href]').toArray()) {
    links.add(element.attribs.href ?? element.attribs.src)
  }
  // 地图的展示副本由 picture 选择，img 只指向可下载的原图。
  for (const source of $('picture source[srcset]').toArray()) {
    for (const candidate of source.attribs.srcset.split(/,\s+/)) links.add(candidate.trim().split(/\s+/)[0])
  }
  // 全站搜索的结果由 JSON 动态生成，静态链接扫描无法覆盖其中的答案和多版本讲义。
  for (const index of $('[data-search-index]').toArray()) {
    for (const entry of JSON.parse($(index).text())) {
      links.add(entry.url)
      for (const edition of entry.editions ?? []) links.add(edition.url)
    }
  }
  return links
}

export function validateLinks(base, articles, root = 'dist') {
  const anchors = new Map()
  const pages = new Map()
  for (const file of readdirSync(root, { recursive: true })) {
    const name = file.split(sep).join('/')
    if (name !== '404.html' && !/(^|\/)index\.html$/.test(name)) continue
    const path = name.replace(/index\.html$/, '')
    const $ = load(readFileSync(join(root, file), 'utf8'))
    const ids = new Set()
    for (const node of $('[id]').toArray()) {
      const id = node.attribs.id
      if (ids.has(id)) throw Error(path + ' duplicate id ' + id)
      ids.add(id)
    }
    // 只保留链接与锚点，在遍历长文章时及时释放页面 DOM。
    anchors.set(path, ids)
    pages.set(path, pageLinks($))
  }

  const checked = new Set()
  for (const [path, links] of pages) {
    for (const link of links) {
      if (typeof link !== 'string' || !link.trim()) throw Error(path + ' empty link')
      const url = new URL(link, 'https://local' + base + path)
      if (url.origin !== 'https://local') continue
      const dest = decodeURIComponent(url.pathname.slice(base.length))
      if (!url.pathname.startsWith(base) || /(^|[\\/])\.\.([\\/]|$)/.test(dest)) throw Error(path + ' broken link ' + url)
      if (!checked.has(dest)) {
        const info = statSync(join(root, dest), { throwIfNoEntry: false })
        if (!info?.isFile() && !anchors.has(dest)) throw Error(path + ' broken link ' + url)
        checked.add(dest)
      }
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
