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
    const title = document.createElement('strong')
    title.textContent = hit.chapter
    target.append(title)
    if (hit.text) target.append(excerpt(hit.text, query))
  }
  lead.hidden = !lead.childElementCount
  others.hidden = !others.childElementCount
}
