import { findPlaces } from '../campus/places'
import { matches, matchesEdition } from './matches'

export type SearchLink = {
  kind: '地图' | '地点' | '答疑' | '课程' | '阅读' | '下载' | '对照'
  url: string
  title: string
  note?: string
  keywords?: string
  filename?: string
  editions?: { name: string; url: string; filename: string }[]
}

// 标题、版本、附件和地点在本地同步匹配。正文索引晚到或不可用时，直接链接仍可操作。
export function directResults(index: SearchLink[], q: string, base: string): SearchLink[] {
  if (!q) return []
  const editions: SearchLink[] = []
  const links = index.filter(({ title, note, keywords, editions: variants }) => {
    const text = [title, note, keywords].join(' ')
    for (const pdf of variants ?? []) {
      if (matchesEdition(text, pdf.name + ' PDF', q)) {
        editions.push({ kind: '下载', title: pdf.name + ' PDF', note: title, url: pdf.url, filename: pdf.filename })
      }
    }
    return matches(text, q)
  })
  const places: SearchLink[] = findPlaces(q).map(({ id, name, note, label }) => ({
    kind: '地点', url: base + 'campus/#' + id, title: name, note: note || (label.includes('宿舍') ? '新生路线图' : label),
  }))
  // 搜「宿舍」时先给出找楼号的办法，避免几十栋楼把答疑挤到列表末尾。
  if (places.length > 5) return [...editions, ...links, ...places]
  return [...editions, ...places, ...links]
}
