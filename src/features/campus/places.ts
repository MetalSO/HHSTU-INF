import data from '../../../content/campus/places.json'

// 与构建校验共用同一份地点表。浏览器只加载静态数据，不引入服务端校验库。
type Place = { id: string; name: string; note?: string; aliases?: string }
function record({ id, name, note = '', aliases = '' }: Place, map: string, label: string) {
  const compact = (s: string) => s.toLowerCase().replace(/\s/g, '')
  const title = compact(name)
  return {
    id: map + '-' + id, map, label, name, note,
    title,
    keywords: [title, compact(note), compact(aliases), label].join(' '),
  }
}
const directory = data.flatMap(({ map, label, items }) => items.map((item) => record(item, map, label)))

// 宿舍号按完整数字匹配，避免「新 1 号」命中新 11 号，或把 19 号当作 9 号。
export function findPlaces(input: string) {
  const query = input.normalize('NFKC').trim().toLowerCase()
    .replace(/(新|职院)\s+(?=\d)/g, '$1')
    .replace(/(\d+)\s*(?:#|栋|号楼|号|(?=宿舍|寝室))/g, '$1号')
    .replace(/寝室/g, '宿舍')
    .replace(/\b(\d+)号\s+(?=宿舍)/g, '$1号')
  if (!query) return []
  const words = query.split(/\s+/)
  const numbers = query.match(/\d+/g) ?? []
  const ranked = directory.map((place) => {
    if (numbers.some((n) => !place.keywords.match(/\d+/g)?.includes(n))) return { place, rank: 0 }
    if (place.title === query) return { place, rank: 4 }
    if (place.title.startsWith(query)) return { place, rank: 3 }
    if (words.every((word) => place.title.includes(word))) return { place, rank: 2 }
    return { place, rank: words.every((word) => place.keywords.includes(word)) ? 1 : 0 }
  })
  return ranked.filter(({ rank }) => rank > 0).sort((a, b) => b.rank - a.rank).map(({ place }) => place)
}
