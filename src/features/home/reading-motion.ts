import { drawBlink, turnPage } from './reading-details'

type Brush = CanvasRenderingContext2D

// All anchors are in academic-hall.webp's 1672 × 941 coordinates. Only the
// rectangle from (700, 0) to (1672, 576) needs a transparent drawing surface.
function createScene(ctx: Brush, image: HTMLImageElement) {
  ctx.translate(-700, 0)

  // Cache small pieces with feathered margins around the moving silhouettes.
  // Transparent areas show the original painting, including the stationary paws.
  function layer(x: number, y: number, width: number, height: number, outline: string, feather = 3) {
    const part = document.createElement('canvas')
    part.width = width
    part.height = height
    const brush = part.getContext('2d')!
    // Cast just the soft shadow onto the mask. This also works in browsers
    // without CanvasRenderingContext2D.filter.
    brush.save()
    brush.translate(-x - 2 * width, -y)
    brush.shadowColor = 'black'
    brush.shadowBlur = feather * 2
    brush.shadowOffsetX = 2 * width
    brush.fill(new Path2D(outline))
    brush.restore()
    brush.globalCompositeOperation = 'source-in'
    brush.drawImage(image, x, y, width, height, 0, 0, width, height)
    return () => ctx.drawImage(part, x, y)
  }

  const branch = layer(838, 14, 245, 142,
    'M855 108 L886 64 L920 36 L1040 29 L1070 94 L993 148 L950 141 Z')
  const twig = layer(945, 38, 91, 120,
    'M954 117 L987 77 L1003 45 L1018 49 L1024 119 L988 147 L957 144 Z')
  const locks = layer(884, 312, 284, 177,
    'M896 465 Q905 366 1025 340 L1122 350 L1144 409 L1063 444 L932 446 L927 469 Z', 5)
  const curl = layer(938, 421, 247, 106,
    'M945 477 Q963 433 1064 437 Q1135 446 1171 429 L1153 464 L1080 483 L1030 489 L973 496 L953 483 Z')
  const back = layer(1460, 379, 160, 168,
    'M1470 403 Q1580 368 1603 479 L1590 517 L1533 533 L1480 490 Z', 5)
  const head = layer(1332, 338, 193, 175,
    'M1340 463 L1358 405 L1355 347 L1423 376 L1517 396 L1488 465 L1449 471 L1407 502 L1363 488 Z')
  const ear = layer(1440, 389, 88, 79,
    'M1450 416 L1518 396 L1503 440 L1480 459 L1461 441 Z', 2)

  function pivot(x: number, y: number, radians: number) {
    ctx.translate(x, y)
    ctx.rotate(radians)
    ctx.translate(-x, -y)
  }

  return (time: number, sincePet: number) => {
    ctx.clearRect(700, 0, 972, 576)
    // One gust reaches the branch, its tips and the loose hair in succession.
    const wind = (delay: number) => {
      const t = time - delay
      return (.7 + .3 * Math.sin(.65 * t)) * Math.sin(1.52 * t) + .2 * Math.sin(3.4 * t)
    }
    ctx.save()
    pivot(1015, 43, wind(0) * .034)
    branch()
    pivot(993, 73, wind(.22) * .066)
    twig()
    ctx.restore()

    ctx.save()
    pivot(1120, 371, wind(.38) * .046)
    locks()
    ctx.restore()
    ctx.save()
    pivot(1155, 448, wind(.62) * .027)
    curl()
    ctx.restore()

    // A slow sleeping breath, with the head following the rib cage. A touch
    // lifts the chin and flicks the near ear before the kitten settles again.
    const inhale = .5 - .5 * Math.cos(1.86 * time + .18 * Math.sin(time))
    const lift = pulse(sincePet, 1.35)
    const twitch = pulse(sincePet, .33) + pulse(sincePet - .37, .22) * .45
    const nod = pulse((time + 9) % 12.7, 2.1)
    ctx.save()
    ctx.translate(0, -2.6 * inhale)
    back()
    ctx.restore()
    ctx.save()
    ctx.translate(0, -1.4 * inhale - 2 * lift + 1.6 * nod)
    pivot(1430, 476, .047 * lift - .031 * nod + .008 * inhale)
    head()
    pivot(1466, 442, .17 * twitch + .095 * pulse((time + 4) % 11.4, .4))
    ear()
    ctx.restore()

    const blink = time % 16
    drawBlink(ctx, pulse(blink - 2.3, .26) + pulse(blink - 7.9, .32) + pulse(blink - 12, .27))
    const page = (time + 16) % 21
    if (page < 2.6) turnPage(ctx, page / 2.6)
  }
}

function pulse(elapsed: number, duration: number) {
  return elapsed < 0 || elapsed >= duration ? 0 : Math.sin(Math.PI * elapsed / duration) ** 2
}

export function animateReading(image: HTMLImageElement, canvas: HTMLCanvasElement, cat: HTMLButtonElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paint: ReturnType<typeof createScene> | undefined
  let visible = false
  let frame = 0
  let last = 0
  let time = 0
  let pet = -10

  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    if (now - last < 1000 / 30 - 1) return
    time += Math.min(now - last, 80) / 1000
    last = now
    paint!(time, time - pet)
  }

  function sync() {
    if (!visible || reduced.matches || document.hidden || !image.naturalWidth) {
      cancelAnimationFrame(frame)
      frame = 0
      canvas.hidden = true
      return
    }
    if (frame) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    paint ??= createScene(ctx, image)
    last = performance.now()
    canvas.hidden = false
    frame = requestAnimationFrame(tick)
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(image)
  image.addEventListener('load', sync)
  reduced.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  cat.addEventListener('click', () => {
    if (frame && time - pet > 1.35) pet = time
  })
}
