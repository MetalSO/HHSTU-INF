import { el } from '../../scripts/dom'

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
    // 进度指示与原生锚点使用同一条阅读线，避免章节标题还没出现就切换书签目标。
    line() {
      return readingLine
    },
  }
}
