import { groups, maps, stations } from '../../lib/campus'
import { posts } from '../../lib/catalog'
import { files } from '../../lib/attachments'
export const campusLinks = [
  ...maps.map(({ id, title, hint }) => ['campus/#' + id, '校园导航 / ' + title, hint]),
  ...stations.map(([name, place]) => ['campus/#services', '快递取件 / ' + name, place]),
  ...groups.flatMap(({ items }) =>
    items.map(({ id, question, answer }) => ['faq/#' + id, '新生答疑 / ' + question, answer]),
  ),
]
export const resourceLinks = [
  ...posts.map((p) => ({ url: p.url, title: p.category + ' / ' + p.title, download: false })),
  ...files.map((f) => ({ url: f.url, title: f.category + ' / ' + f.name, download: true })),
]
