import type { createScene } from './reading-scene'

export function animateReading(
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  cat: HTMLButtonElement,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const { signal } = events
  let scene: Awaited<ReturnType<typeof createScene>> | undefined
  let attempted = false
  let visible = false
  let paused = false
  let frame = 0
  let last = 0

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    delete canvas.dataset.playing
  }

  function dispose() {
    stop()
    canvas.hidden = true
    observer.disconnect()
    events.abort()
    scene?.destroy()
    scene = undefined
  }

  function render() {
    if (!scene || reduced.matches) return
    try {
      scene.render()
      canvas.hidden = false
    } catch {
      dispose()
    }
  }

  function tick(now: number) {
    if (!scene) return
    if (reduced.matches || document.hidden) return sync()
    frame = requestAnimationFrame(tick)
    if (now - last < 1000 / 30 - 1) return
    scene.pose.step(Math.min(now - last, 66) / 1000)
    last = now
    render()
  }

  async function load() {
    attempted = true
    try {
      const { createScene } = await import('./reading-scene')
      if (signal.aborted) return
      const ready = await createScene(canvas)
      if (signal.aborted) return ready.destroy()
      scene = ready
      sync()
      if (import.meta.env.DEV && new URLSearchParams(location.search).has('motion')) {
        const { mountPanel } = await import('./reading-panel')
        if (!signal.aborted)
          mountPanel(
            ready.pose,
            signal,
            (value) => {
              paused = value
              sync()
            },
            render,
          )
      }
    } catch {
      dispose()
    }
  }

  function sync() {
    if (reduced.matches) canvas.hidden = true
    if (!visible || document.hidden || reduced.matches || !image.naturalWidth) {
      stop()
      return
    }
    if (!scene) {
      if (!attempted) void load()
      return
    }
    if (paused) stop()
    if (frame) return
    render()
    if (paused || signal.aborted) return
    canvas.dataset.playing = ''
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  observer.observe(image)
  image.addEventListener('load', sync, { signal })
  reduced.addEventListener('change', sync, { signal })
  document.addEventListener('visibilitychange', sync, { signal })
  canvas.addEventListener('webglcontextlost', dispose, { signal })
  window.addEventListener(
    'pagehide',
    (event) => {
      if (event.persisted) stop()
      else dispose()
    },
    { signal },
  )
  window.addEventListener('pageshow', sync, { signal })
  cat.addEventListener(
    'click',
    () => {
      if (frame) scene?.pose.trigger('pet')
    },
    { signal },
  )
}
