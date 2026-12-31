import { el } from '../../scripts/dom'

// 只在用户调整排版时定位一次。标题与图解按块对齐，跨屏长段落尽量跟住正在读的那一行。
function readingReference(section: HTMLElement, line: number): Element | Range {
  const block = [...section.children].find(child => {
    const rect = child.getBoundingClientRect()
    return rect.height > 0 && rect.bottom > line
  }) ?? section
  const rect = block.getBoundingClientRect()
  if (rect.top < line - 40 && block.matches('p, ul, ol, blockquote')) {
    const caret = document.caretPositionFromPoint?.(rect.left + rect.width / 2, line)
    if (caret?.offsetNode instanceof Text && block.contains(caret.offsetNode)) {
      const range = document.createRange()
      range.setStart(caret.offsetNode, caret.offset)
      range.collapse(true)
      if (range.getClientRects().length) return range
    }
  }
  return block
}

// 小屏只固定一条阅读栏，向上回看时才重新露出站点导航。
export function readingBar(links: HTMLAnchorElement[]) {
  const mobile = matchMedia('(max-width: 800px)')
  const menu = el<HTMLDetailsElement>('.reader-bar details')
  const summary = el('.reader-bar summary')
  const toc = el('.toc')
  const now = el('.now-reading')
  const count = el('.chapter-count')
  const mobileTitle = el('.mini-title')
  const bar = el('.reader-bar')
  let current = 0
  let previousY = scrollY
  let distance = 0
  let readingLine = 0

  function resetNavigation() {
    distance = 0
    previousY = scrollY
    document.body.classList.remove('reader-nav')
  }
  // 仅在断点改变时读取一次样式，不在每个滚动事件中反复触发布局。
  function resize() {
    readingLine = parseFloat(getComputedStyle(el('#intro')).scrollMarginTop) + 8
    menu.open = !mobile.matches
    resetNavigation()
  }
  resize()
  mobile.addEventListener('change', resize)

  addEventListener('scroll', () => {
    if (!mobile.matches) return
    const y = Math.max(scrollY, 0)
    const dy = y - previousY
    previousY = y
    if (!y) return resetNavigation()
    if (menu.open || !dy) return
    // 清除反方向的累计距离，手指轻微抖动时不来回切换。
    if (distance * dy < 0) distance = 0
    distance += dy
    if (distance < -56) document.body.classList.add('reader-nav')
    if (distance > 16) document.body.classList.remove('reader-nav')
  }, { passive: true })

  function centerChapter() {
    if (!menu.open) return
    const link = links[current]
    toc.scrollTop = link.offsetTop - (toc.clientHeight - link.offsetHeight) / 2
  }

  menu.addEventListener('toggle', () => {
    if (!menu.open) return
    // 短屏上从封面打开时，先给目录腾出可用高度。
    if (mobile.matches && bar.getBoundingClientRect().bottom > innerHeight * .4)
      bar.scrollIntoView({ block: 'start' })
    centerChapter()
  })
  function closeOutside(event: Event) {
    if (mobile.matches && menu.open && !menu.contains(event.target as Node)) menu.open = false
  }
  document.addEventListener('click', closeOutside)
  document.addEventListener('focusin', closeOutside)
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !mobile.matches || !menu.open) return
    menu.open = false
    summary.focus({ preventScroll: true })
  })

  return {
    select(index: number) {
      current = index
      const name = links[index].dataset.label ?? '介绍'
      now.textContent = name
      mobileTitle.textContent = index ? name : ''
      count.textContent = links[index].querySelector('span') ? index + ' / ' + (links.length - 1) : ''
      summary.setAttribute('aria-label', '目录，当前为' + name)
      centerChapter()
    },
    navigate(target: HTMLElement | null) {
      if (mobile.matches) menu.open = false
      if (!target) return
      // 跳到前面的章节不能触发上滑时的导航，否则标题会被挡住。
      resetNavigation()
      target.scrollIntoView()
      previousY = scrollY
    },
    preserve(section: HTMLElement, change: () => void, enteringArticle = false) {
      const line = mobile.matches ? Math.max(readingLine, bar.getBoundingClientRect().bottom + 8) : readingLine
      const reference = readingReference(section, line)
      const before = reference.getBoundingClientRect().top
      change()
      let shift = reference.getBoundingClientRect().top - before
      // 独立展示的短章可能原先整章都在首屏。切到连续阅读时不能选中上一章的末尾。
      if (enteringArticle) shift = Math.max(shift, section.getBoundingClientRect().top - readingLine + 8)
      window.scrollBy(0, shift)
      // 排版引起的滚动不计入用户手势，否则缩小字号会意外唤出移动端导航。
      previousY = scrollY
      distance = 0
    },
    // 进度指示与原生锚点使用同一条阅读线，避免章节标题还没出现就切换书签目标。
    line() {
      return readingLine
    },
  }
}
