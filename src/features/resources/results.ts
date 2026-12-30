import { excerpt } from '../search/excerpt'
import type { Hit } from '../search/engine'

export function showArticle(
  card: HTMLAnchorElement, url: string, anchor: string, hits: Hit[], query: string,
  editions?: Set<string>,
) {
  const item = card.closest<HTMLElement>('.resource-item')!
  const lead = card.querySelector<HTMLElement>('.chapter-hit')!
  const others = item.querySelector<HTMLElement>('.other-hits')!
  lead.replaceChildren()
  others.replaceChildren()
  card.href = url + anchor
  // 一篇讲义按一项分页。只在指定版本时隐藏同篇的其他下载项。
  for (const link of item.querySelectorAll<HTMLElement>('[data-edition]')) {
    link.hidden = !!editions && !editions.has(link.dataset.edition!)
  }
  item.classList.toggle('edition-match', !!editions)
  for (const hit of hits) {
    if (!hit.chapter) continue
    const main = '#' + hit.anchor === anchor
    const target = main ? lead : document.createElement('a')
    if (target instanceof HTMLAnchorElement) {
      target.href = url + '#' + hit.anchor
      others.append(target)
    }
    // 章节是首要跳转目标，所属讲义和命中片段紧随其后。
    const title = document.createElement(main ? 'h3' : 'strong')
    title.textContent = hit.chapter
    target.append(title)
    if (main) {
      const source = document.createElement('span')
      source.textContent = hit.title.includes(hit.category) ? hit.title : hit.category + ' / ' + hit.title
      target.append(source)
    }
    if (hit.text) target.append(excerpt(hit.text, query))
  }
  // 宽泛关键词可能命中整本书，保留其余章节的直达链接但不挤走下一篇。
  if (others.childElementCount > 3) {
    const more = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = '另有 ' + (others.childElementCount - 2) + ' 个匹配章节'
    more.append(summary, ...[...others.children].slice(2))
    others.append(more)
  }
  lead.hidden = !lead.childElementCount
  others.hidden = !others.childElementCount
}
