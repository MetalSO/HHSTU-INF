import { groups, maps, stations } from '../../lib/campus'
import { posts } from '../../lib/catalog'
import { files } from '../../lib/attachments'
import { courseUrl } from '../../lib/routes'
import { handouts } from '../../lib/handouts'
export const campusLinks = [
  ...maps.map(({ id, title, hint }) => ['campus/#' + id, '校园导航 / ' + title, hint]),
  ...stations.map(([name, place]) => ['campus/#services', '快递取件 / ' + name, place]),
  ...groups.flatMap(({ items }) =>
    items.map(({ id, question, answer }) => ['faq/#' + id, '新生答疑 / ' + question, answer]),
  ),
]
export const resourceLinks = [
  ...posts.map((p) => ({ url: p.url, title: p.category + ' / ' + p.title, download: false })),
  // 判断卷与答案页题号不同，先进入同一处下载区看提醒，避免按同号核对。
  ...files.map((f) => f.paper?.id === 'net-judge'
    ? { url: courseUrl(f.courseId) + '#net-judge', title: f.category + ' / ' + f.name + '（题号不同，查看对照）', download: false }
    : { url: f.url, title: f.category + ' / ' + f.name, download: true }),
]

// 版本名可脱离全文索引直接匹配，文件名沿用阅读页的中文下载名。
export const editionLinks = posts.flatMap(p => handouts(p).map(pdf => ({
  ...pdf,
  parent: [p.category, p.title, ...p.tags].join(' '),
  title: p.title,
})))
