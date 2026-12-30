import type { Post } from './catalog'
import { href } from './routes'

// 同一篇课程的各个版本共用标题和课程名。按用途排列，避免依赖编译器的字段顺序。
const order = ['notes', 'drills', 'sprint', 'practice', 'answers']
export function handouts(p: Post) {
  if (!p.handout) return []
  const main = {
    key: 'full',
    name: '完整讲义',
    label: '讲义 PDF',
    url: href('handouts/' + p.id + '.pdf'),
    filename: p.title + '.pdf',
  }
  const rank = (key: string) => order.includes(key) ? order.indexOf(key) : order.length
  const variants = [...p.variants].sort((a, b) => rank(a.key) - rank(b.key))
  return [main, ...variants.map(({ key, name }) => ({
    key,
    name,
    label: key === 'notes' ? '一页速记' : key === 'drills' ? '练习册' : name,
    url: href('handouts/' + p.id + '.' + key + '.pdf'),
    filename: p.category + '-' + name + '.pdf',
  }))]
}
