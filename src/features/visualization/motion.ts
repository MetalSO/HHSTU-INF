import { gsap } from 'gsap'
import { animateDiagram } from './sequence'
import { deriveTimeline } from './derive'

// 每一秒是一个教学步骤。播放、回退和拖动都定位到同一条时间轴。
export function sceneTimeline(svg: SVGSVGElement) {
  if (svg.dataset.frames) return deriveTimeline(svg, JSON.parse(svg.dataset.frames))
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
  const select = (key: string) => svg.querySelectorAll('[data-' + key + ']')
  if (svg.dataset.steps) {
    animateDiagram(svg, timeline, Number(svg.dataset.steps))
  } else if (svg.classList.contains('venn')) {
    timeline
      .to(select('left'), { x: 34, duration: 0.7 }, 0)
      .to(select('right'), { x: -34, duration: 0.7 }, 0)
      .from(select('common'), { opacity: 0, duration: 0.35 }, 0.65)
      .to(select('original'), { opacity: 0, duration: 0.35 }, 1.1)
      .from(select('only'), { opacity: 0, y: 12, duration: 0.55 }, 1.45)
      .from(select('total'), { opacity: 0, y: 8, duration: 0.6 }, 2.4)
      .from(select('neither'), { opacity: 0, x: 8, duration: 0.6 }, 3.4)
  } else {
    const vectors = select('vector')
    const labels = select('label')
    for (let step = 1; step <= 3; step++) {
      timeline.to(labels[step - 1], { opacity: 0, duration: 0.2 }, step - 1)
        .from(labels[step], { opacity: 0, duration: 0.4 }, step - 0.4)
      if (step <= 2) {
        timeline.to(vectors[step - 1], { opacity: 0, y: -6, duration: 0.32 }, step - 1)
          .from(vectors[step], { opacity: 0, y: 8, duration: 0.4 }, step - 0.65)
      }
    }
    timeline.from(select('column'), { opacity: 0, duration: 0.4 }, 1.6)
    // 每项从对应的行移到下方，保留乘数，便于看清点积的来源。
    svg.querySelectorAll('[data-products] text').forEach((item, i) => {
      timeline.from(item, { opacity: 0, x: 30 - i * 60, y: i * 33 - 153, duration: 0.42 }, 2 + i * 0.1)
    })
    timeline.from(select('result'), { opacity: 0, duration: 0.28 }, 2.72)
  }
  return timeline
}

// 每一条保留在原位，色带从上一条移到下一条，长短文字切换时无需测量行高。
export function factsTimeline(items: HTMLButtonElement[]) {
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
  const bands = items.map(item => item.querySelector('.highlight')!)
  bands.forEach((band, i) => {
    gsap.set(band, { yPercent: i ? -100 : 0 })
    if (!i) return
    timeline.to(bands[i - 1], { yPercent: 100, duration: 0.7 }, i - 0.85)
      .to(band, { yPercent: 0, duration: 0.7 }, i - 0.85)
  })
  return timeline
}
