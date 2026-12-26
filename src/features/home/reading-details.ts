import { Container, FillGradient, Graphics } from 'pixi.js'
import { clamp } from './reading-pose'

export function readingDetails(stage: Container) {
  const skin = new FillGradient({
    start: { x: 1230, y: 337 },
    end: { x: 1236, y: 361 },
    textureSpace: 'global',
    colorStops: [
      { offset: 0, color: 0xe19773 },
      { offset: 0.67, color: 0xffc9a6 },
      { offset: 1, color: 0xf3a17f },
    ],
  })
  const lid = stage.addChild(new Graphics())
  function blink(closed: number) {
    if (!closed && !lid.visible) return
    lid.clear()
    lid.visible = closed > 0
    if (!lid.visible) return
    const y = 346 + 14 * closed
    lid.alpha = Math.min(1, closed * 5)
    // The far corner stays by the bridge of the nose. Cover the iris from above.
    lid
      .moveTo(1214, 359)
      .lineTo(1219, 344)
      .quadraticCurveTo(1237, 334, 1254, 330)
      .bezierCurveTo(1244, 341 + 7 * closed, 1236, y + 4, 1232, y + 2)
      .quadraticCurveTo(1223, y + 1, 1214, 359)
      .fill(skin)
    lid
      .moveTo(1213, 359)
      .quadraticCurveTo(1219, 356, 1218, 350 + 9 * closed)
      .bezierCurveTo(1228, y - 2 + 4 * closed, 1235, 343 + 17 * closed, 1254, 331 + 3 * closed)
      .bezierCurveTo(1242, 346 + 10 * closed, 1236, y + 4, 1229, y + 3)
      .quadraticCurveTo(1221, 354 + 8 * closed, 1213, 359)
      .fill(0x5b2c1d)
  }

  const paper = new FillGradient({
    start: { x: 0.5, y: 1 },
    end: { x: 0.5, y: 0 },
    colorStops: [
      { offset: 0, color: 0xbb8156 },
      { offset: 0.55, color: 0xf1d3a9 },
      { offset: 1, color: 0xfffef6 },
    ],
  })
  const sheet = stage.addChild(new Graphics())
  const stacks = stage.addChild(new Graphics())
  stacks
    .moveTo(880, 380)
    .lineTo(1150, 380)
    .lineTo(1150, 501)
    .lineTo(1086, 505)
    .quadraticCurveTo(989, 518, 969, 557)
    .quadraticCurveTo(965, 526, 929, 500)
    .lineTo(880, 487)
    .closePath()
    .fill(0xffffff)
  sheet.mask = stacks

  function turn(progress: number) {
    if (progress === 1 && !sheet.visible) return
    sheet.clear()
    sheet.visible = progress > 0 && progress < 1
    if (!sheet.visible) return
    sheet.alpha = Math.min(1, progress * 8, (1 - progress) * 8)
    // Integrate the edge from the spine. The free corner follows later.
    let x = 969,
      y = 557
    const edge = [{ x, y }]
    sheet.moveTo(x, y)
    for (let i = 1; i <= 32; i++) {
      const radius = i / 32
      const phase = clamp((progress - 0.19 * radius) / 0.81)
      const angle = Math.PI * phase ** 2 * (3 - 2 * phase)
      x += (39 + 78 * Math.cos(angle)) / 32
      y -= (55 + 53 * Math.sin(angle) + 25 * (1 - 2 * radius)) / 32
      edge.push({ x, y })
      sheet.lineTo(x, y)
    }
    sheet
      .quadraticCurveTo(x + 17, y + 20, x + 42, y + 92)
      .lineTo(969, 575)
      .closePath()
      .fill(paper)
      .stroke({ color: 0xd4ac7b, width: 0.9 })
    for (let row = 2; row < 12; row++) {
      for (let i = 5; i < 30; i += 2) {
        sheet
          .moveTo(edge[i].x + row * 2, edge[i].y + row * 5)
          .lineTo(edge[i + 1].x + row * 2, edge[i + 1].y + row * 5)
      }
    }
    sheet.stroke({ color: 0x916548, alpha: 0.16, width: 0.8 })
  }
  return {
    blink,
    turn,
    destroy() {
      skin.destroy()
      paper.destroy()
    },
  }
}

export function fallingLeaves(stage: Container) {
  const leaves = [0x8cab39, 0xc4bd46, 0x719c42].map((color) => {
    const leaf = stage.addChild(new Graphics())
    leaf
      .moveTo(0, 10)
      .quadraticCurveTo(5, -4, 24, 2)
      .quadraticCurveTo(15, 16, 0, 10)
      .fill(color)
      .moveTo(0, 10)
      .quadraticCurveTo(9, 8, 22, 3)
      .stroke({ color: 0xfff6ad, width: 1 })
    leaf.pivot.set(12, 6)
    return leaf
  })
  return (time: number) => {
    leaves.forEach((leaf, i) => {
      const t = ((time + [0, 6, 10][i]) / [12, 16, 14][i]) % 1
      leaf.alpha = 0.85 * Math.min(clamp(t * 5), clamp((0.8 - t) * 4))
      leaf.position.set([1003, 942, 1087][i] - 255 * t - 43 * Math.sin(14 * t), 65 + 358 * t)
      leaf.rotation = -0.5 + t * 7
      leaf.scale.set(0.86, 0.86 * Math.cos(8 * t))
    })
  }
}
