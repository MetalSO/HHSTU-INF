import { Container, MeshPlane, type Texture } from 'pixi.js'
import { clamp, type ReadingPose } from './reading-pose'

// 椭圆内侧保持同一速度，外圈逐渐过渡到邻近材质。
function patch(x: number, y: number, rx: number, ry: number) {
  return clamp((1 - (x / rx) ** 2 - (y / ry) ** 2) * 1.6)
}

export function surface(stage: Container, texture: Texture, left = 0, top = 0) {
  const plane = stage.addChild(
    new MeshPlane({
      texture,
      verticesX: Math.ceil(texture.width / 10) + 1,
      verticesY: Math.ceil(texture.height / 10) + 1,
    }),
  )
  plane.position.set(left, top)
  const geometry = plane.geometry
  plane.on('destroyed', () => geometry.destroy())
  const points = geometry.positions
  const rest = points.slice()

  // 只在装配时计算每个动作影响的顶点。相交的动作累加到原画坐标，避免逐帧漂移。
  function region(weight: (x: number, y: number) => number) {
    const indices: number[] = []
    const weights: number[] = []
    for (let i = 0; i < rest.length; i += 2) {
      const x = left + rest[i],
        y = top + rest[i + 1]
      const w = weight(x, y)
      if (!w) continue
      indices.push(i)
      weights.push(w)
    }
    return (dx: number, dy: number) => {
      for (let j = 0; j < indices.length; j++) {
        const i = indices[j]
        points[i] += dx * weights[j]
        points[i + 1] += dy * weights[j]
      }
    }
  }

  return {
    region,
    reset(offsetY = 0) {
      plane.y = top + offsetY
      points.set(rest)
    },
    update() {
      geometry.getBuffer('aPosition').update()
    },
  }
}

// 发根跨越底图和三层发丝，按相同的原画坐标求位移，防止交界处错位。
export function hairRoots({ region }: ReturnType<typeof surface>) {
  const bangs = region((x, y) => patch(x - 1130, y - 300, 74, 86) * clamp((1190 - x) / 55))
  const side = region((x, y) => patch(x - 1138, y - 438, 91, 78))
  const sweep = region((x, y) => patch(x - 1034, y - 405, 112, 82))
  return ([a, b, c]: number[]) => {
    bangs(-2.2 * a, -1.4 * b)
    side(-2.6 * b, -3.2 * c)
    sweep(-2.8 * b, -4.6 * c)
  }
}

export function garden(stage: Container, texture: Texture) {
  const base = surface(stage, texture)
  const { region } = base
  const roots = hairRoots(base)

  // 沿真实叶缘分区，树杈比叶尖硬。在头顶、发箍和树干前收住位移。
  function canopy(x: number, y: number) {
    const edge = Math.max(
      patch(x - 820, y, 220, 120),
      patch(x - 987, y - 25, 159, 145),
      patch(x - 1225, y, 240, 130),
      patch(x - 1435 - 0.54 * y, y - 52, 118, 201),
      patch(x - 1620, y, 123, 170),
    )
    const wood = patch(x - 1480 - 0.72 * y, y, 74, 209)
    const head = patch(x - 1310, y - 292, 218, 177)
    return edge * (1 - head) * (1 - 0.91 * wood)
  }
  const crown = region((x, y) => canopy(x, y) * clamp((x - 1050) / 405) * clamp((1672 - x) / 40))
  const middle = region((x, y) => canopy(x, y) * clamp(1 - Math.abs(x - 1050) / (x < 1050 ? 350 : 405)))
  const outer = region((x, y) => canopy(x, y) * clamp((1050 - x) / 350))
  const flutter = region((x, y) => canopy(x, y) * Math.sin(x / 20 + y / 38) * clamp((1672 - x) / 46))
  const droop = region((x, y) => canopy(x, y) * clamp(y / 66) * (0.8 + 0.28 * Math.sin(x / 33)))

  // 树干沿右侧斜向下延伸，直到肩部才被发梢遮住。轮廓内侧留出柔和过渡。
  function hairEdge(x: number, y: number) {
    const edge = 1518 + 0.22 * y + 52 * clamp((y - 320) / 95)
    return clamp((edge - x) / 38)
  }
  const flowing = region(
    (x, y) => patch(x - 1504, y - 270 - 0.45 * (x - 1504), 166, 92) * hairEdge(x, y),
  )
  const ends = region(
    (x, y) => patch(x - 1607, y - 387, 63, 126) * clamp((y - 275) / 70) * hairEdge(x, y),
  )
  const shoulder = region(
    (x, y) =>
      clamp((x - 1140) / 180) *
      clamp((1610 - x) / 89) *
      clamp((y - 390) / 93) *
      clamp((754 - y) / 194) *
      clamp((x - 1150 - (y - 586) * 0.75) / 64),
  )
  const blouse = region(
    (x, y) => patch(x - 1308, y - 587, 125, 116) * clamp((x - 1180 - (y - 600)) / 60),
  )
  const bow = region((x, y) => patch(x - 1276, y - 613, 59, 77))
  const lawn = region(
    (x, y) =>
      clamp((y - 630) / 62) *
      clamp((941 - y) / 167) *
      clamp((x - 273) / 125) *
      clamp((817 - x - (y - 650) * 0.68) / 48),
  )
  const daisies = region((x, y) => patch(x - 1576, y - 832, 109, 104) * clamp((1672 - x) / 56))
  const shade = region((x, y) => patch(x - 474, y - 700, 300, 53))
  // 云层位移在发丝上方收束，以免慢速云影牵动发根。
  const clouds = region(
    (x, y) => patch(x - 664, y - 311, 415, 168) * clamp((421 - y) / 70) * clamp((936 - x) / 110),
  )
  const water = region((x, y) => patch(x - 517, y - 611, 84, 33) * Math.sin(x * 0.19))
  return (p: ReadingPose) => {
    base.reset()
    crown(-4.6 * p.branch, 0)
    middle(-7 * p.twig, 0)
    outer(-9 * p.tips, 0)
    flutter(1.35 * p.ripple, 0)
    droop(0, -3 * p.branch - 2 * p.tips + 0.68 * p.ripple)
    const [a, b, c, d] = p.locks
    roots(p.locks)
    flowing(-3.8 * a, -5.6 * b)
    ends(-3.6 * c, -5.2 * d)
    shoulder(0, p.shoulder)
    blouse(0.48 * p.shoulder, 0.18 * p.shoulder)
    bow(-1.4 * c, -0.7 * d)
    lawn(-8 * p.grass, 1.7 * p.tips)
    daisies(-5.3 * p.tips, 1.6 * p.grass)
    shade(-7 * p.twig, 1.8 * p.branch)
    clouds(-17 * Math.sin(p.time * 0.08), 1.7 * Math.sin(p.time * 0.16))
    water(0, 1.5 * Math.sin(p.time * 5))
    base.update()
  }
}
