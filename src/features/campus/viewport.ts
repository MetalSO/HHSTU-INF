// 缩放、拖动和地点定位共用同一张图纸。旋转只作用于底图，标记使用正向坐标。
export function mapViewport(panel: HTMLElement) {
  const controls = panel.querySelector<HTMLElement>('.zoom')!
  const viewport = panel.querySelector<HTMLElement>('.viewport')!
  const sheet = panel.querySelector<HTMLElement>('.sheet')!
  const minus = controls.querySelector<HTMLButtonElement>('[data-zoom="out"]')!
  const reset = controls.querySelector<HTMLButtonElement>('[data-zoom="reset"]')!
  const plus = controls.querySelector<HTMLButtonElement>('[data-zoom="in"]')!
  const selection = panel.querySelector<HTMLElement>('.selection')!
  const recenter = panel.querySelector<HTMLButtonElement>('.recenter')!
  const help = panel.querySelector<HTMLElement>('.map-help')!
  const error = panel.querySelector<HTMLElement>('.map-error')!
  const image = sheet.querySelector('img')!
  controls.hidden = help.hidden = false
  let scale = 1
  const marker = sheet.querySelector<HTMLElement>('.marker')!

  function zoom(next: number, cx = viewport.clientWidth / 2, cy = viewport.clientHeight / 2) {
    if (sheet.hidden) return
    next = Math.min(5, Math.max(1, next))
    if (next === scale) return
    // 使用实际渲染宽高，滚动条出现时也保持指针下的内容不偏移。
    const x = (viewport.scrollLeft + cx) / sheet.clientWidth
    const y = (viewport.scrollTop + cy) / sheet.clientHeight
    scale = next
    sheet.style.width = reset.textContent = scale * 100 + '%'
    viewport.scrollTo(x * sheet.clientWidth - cx, y * sheet.clientHeight - cy)
    viewport.classList.toggle('zoomed', scale > 1)
    reset.setAttribute('aria-label', '重置缩放，当前 ' + reset.textContent)
    minus.disabled = scale === 1
    plus.disabled = scale === 5
  }
  minus.onclick = () => zoom(scale - 0.5)
  reset.onclick = () => zoom(1)
  plus.onclick = () => zoom(scale + 0.5)
  viewport.onkeydown = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
    if (!['+', '=', '-', '0'].includes(event.key)) return
    event.preventDefault()
    zoom(event.key === '0' ? 1 : scale + (event.key === '-' ? -0.5 : 0.5))
  }
  viewport.ondblclick = (event) => {
    const rect = viewport.getBoundingClientRect()
    zoom(scale + 1, event.clientX - rect.left - viewport.clientLeft, event.clientY - rect.top - viewport.clientTop)
  }
  // 只捕获鼠标主键，触摸设备保留原生惯性滚动和浏览器缩放。
  viewport.onpointerdown = (event) => {
    if (scale === 1 || event.pointerType !== 'mouse' || event.button !== 0) return
    viewport.setPointerCapture(event.pointerId)
    const x = viewport.scrollLeft + event.clientX
    const y = viewport.scrollTop + event.clientY
    viewport.onpointermove = (move) => {
      if (move.pointerId === event.pointerId) viewport.scrollTo(x - move.clientX, y - move.clientY)
    }
  }
  viewport.onlostpointercapture = () => { viewport.onpointermove = null }

  function center() {
    if (sheet.hidden || marker.hidden || !viewport.clientWidth) return
    viewport.scrollTo(marker.offsetLeft - viewport.clientWidth / 2, marker.offsetTop - viewport.clientHeight / 2)
  }
  function locate() {
    // 小屏放大到接近原图分辨率，桌面上仍保留相邻地标。
    zoom(Math.max(1.5, Math.round(3000 / viewport.clientWidth) / 2))
    center()
  }
  recenter.onclick = locate
  new ResizeObserver(center).observe(viewport)

  // 展示副本失败时交给 picture 重新选择原图。原图也失败才显示重试，不循环请求。
  function fail() {
    const source = sheet.querySelector('source')
    if (source && image.currentSrc !== image.src) {
      source.remove()
      return
    }
    zoom(1)
    sheet.hidden = controls.hidden = help.hidden = recenter.disabled = true
    error.hidden = false
  }
  image.onerror = fail
  if (image.complete && !image.naturalWidth) fail()
  error.querySelector('button')!.onclick = () => {
    error.hidden = true
    sheet.hidden = controls.hidden = help.hidden = recenter.disabled = false
    image.src = image.src
    if (!marker.hidden) locate()
    viewport.focus({ preventScroll: true })
  }

  return (pin: HTMLElement | undefined, text: string, focus: boolean) => {
    marker.hidden = !pin
    selection.hidden = !pin
    viewport.setAttribute('aria-label', panel.getAttribute('aria-label') + '可滚动视图' + (pin ? '，' + text : ''))
    if (pin) {
      marker.style.left = pin.style.left
      marker.style.top = pin.style.top
      recenter.querySelector('span')!.textContent = text
      recenter.setAttribute('aria-label', '重新定位到' + text)
      locate()
    } else {
      zoom(1)
    }
    if (focus) viewport.focus({ preventScroll: true })
  }
}
