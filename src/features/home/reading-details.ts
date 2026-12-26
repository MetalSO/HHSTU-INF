type Brush = CanvasRenderingContext2D

// Trace the upper lid down to the lower lash line, leaving the iris in
// place underneath it. The far corner moves less in this three-quarter view.
export function drawBlink(ctx: Brush, closed: number) {
  if (closed < .01) return
  const y = 350 + 8 * closed
  const lash = new Path2D()
  lash.moveTo(1214, y + 6 - 5 * closed)
  lash.bezierCurveTo(1223, y + 3, 1221, y - 2, 1226, y - 3 + 5 * closed)
  lash.bezierCurveTo(1234, 343 + 20 * closed, 1247, 340 + 7 * closed, 1253, 332 + 3 * closed)
  const lid = new Path2D(lash)
  lid.lineTo(1254, 330)
  lid.quadraticCurveTo(1247, 332, 1215, 346)
  lid.closePath()
  ctx.save()
  ctx.globalAlpha = Math.min(1, closed * 4)
  const skin = ctx.createLinearGradient(1230, 339, 1236, 359)
  skin.addColorStop(0, '#e19773')
  skin.addColorStop(.62, '#ffc9a6')
  skin.addColorStop(1, '#e59476')
  ctx.fillStyle = skin
  ctx.fill(lid)
  lash.bezierCurveTo(1243, 345 + 8 * closed, 1236, 346 + 18 * closed, 1226, y + 1 + 3 * closed)
  lash.quadraticCurveTo(1220, y + 6, 1214, y + 6 - 5 * closed)
  ctx.fillStyle = '#562818'
  ctx.fill(lash)
  ctx.restore()
}

// Project a bending sheet from the fixed spine toward its free corner.
// The outer edge lags behind the binding, then catches up as the page lands.
export function turnPage(ctx: Brush, progress: number) {
  ctx.save()
  // The red covers and the two page stacks stay in front of the turning leaf.
  ctx.clip(new Path2D('M880 380 H1150 V501 L1086 505 Q989 518 969 557 Q965 526 929 500 L880 487 Z'))
  const edge = new Path2D()
  let x = 969
  let y = 557
  edge.moveTo(x, y)
  const segments = 32
  for (let i = 1; i <= segments; i++) {
    const radius = i / segments
    const phase = Math.max(0, Math.min(1, (progress - .19 * radius) / .81))
    const angle = Math.PI * phase ** 2 * (3 - 2 * phase)
    x += (39 + 78 * Math.cos(angle)) / segments
    y -= (55 + 53 * Math.sin(angle) + 25 * (1 - 2 * radius)) / segments
    edge.lineTo(x, y)
  }
  const sheet = new Path2D(edge)
  sheet.quadraticCurveTo(x + 17, y + 20, x + 42, y + 92)
  sheet.lineTo(969, 575)
  sheet.closePath()

  const paper = ctx.createLinearGradient(969, 557, x, y)
  paper.addColorStop(0, '#bb8156')
  paper.addColorStop(.44, '#f1d3a9')
  paper.addColorStop(.8, '#fff8e6')
  paper.addColorStop(1, '#fffef6')
  ctx.globalAlpha = Math.min(1, progress * 8, (1 - progress) * 8)
  ctx.fillStyle = paper
  ctx.strokeStyle = '#d4ac7b'
  ctx.lineWidth = .9
  ctx.fill(sheet)
  ctx.stroke(sheet)
  // Faint print follows the changing curvature of the paper.
  ctx.clip(sheet)
  ctx.globalAlpha *= .16
  ctx.strokeStyle = '#916548'
  ctx.setLineDash([2, 1, 5, 1])
  for (let row = 0; row < 12; row++) {
    ctx.translate(2.5, 5)
    if (row < 2) continue
    ctx.stroke(edge)
  }
  ctx.restore()
}
