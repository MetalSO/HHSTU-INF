import {
  Container,
  Graphics,
  ImageSource,
  MeshPlane,
  Rectangle,
  Sprite,
  Texture,
  WebGLRenderer,
} from 'pixi.js'
import frames from './reading-atlas.json'
import atlasUrl from './reading-atlas.webp?url'
import { campusLight, fallingLeaves, readingDetails } from './reading-details'
import { garden } from './reading-garden'
import { clamp, createPose, type ReadingPose } from './reading-pose'

type Frame = keyof typeof frames

function rig(stage: Container, source: ImageSource) {
  function texture(name: Frame) {
    const { left, top, width, height } = frames[name]
    return new Texture({ source, frame: new Rectangle(left, top, width, height) })
  }
  function part(name: Frame, pivotX = 0, pivotY = 0, parent = stage) {
    const { x, y } = frames[name]
    const sprite = parent.addChild(new Sprite(texture(name)))
    sprite.pivot.set(pivotX - x, pivotY - y)
    sprite.position.set(pivotX, pivotY)
    return sprite
  }

  // Keep the rest grid immutable. Each weight is evaluated once, in painting space.
  function mesh(name: Frame, weight: (x: number, y: number) => number) {
    const { x, y, width, height } = frames[name]
    const plane = stage.addChild(
      new MeshPlane({
        texture: texture(name),
        verticesX: Math.ceil(width / 12) + 1,
        verticesY: Math.ceil(height / 12) + 1,
      }),
    )
    plane.position.set(x, y)
    const geometry = plane.geometry
    const points = geometry.positions
    const rest = points.slice()
    const weights = new Float32Array(points.length / 2)
    for (let i = 0; i < weights.length; i++) weights[i] = weight(x + rest[i * 2], y + rest[i * 2 + 1])
    plane.on('destroyed', () => geometry.destroy())
    return (dx: number, dy: number, offsetY = 0) => {
      plane.y = y + offsetY
      for (let i = 0; i < weights.length; i++) {
        points[2 * i] = rest[2 * i] + weights[i] * dx
        points[2 * i + 1] = rest[2 * i + 1] + weights[i] * dy
      }
      geometry.getBuffer('aPosition').update()
    }
  }

  const drawGarden = garden(stage, texture('garden'))
  const curl = mesh('curl', (x) => clamp((1050 - x) / 93) ** 1.5)
  const wisp = mesh('wisp', (x) => clamp((981 - x) / 68) ** 1.45)
  const fringe = mesh('fringe', (x) => clamp((1044 - x) / 46) * clamp((x - 986) / 32))

  const forelock = mesh('forelock', (_, y) => clamp((y - 361) / 36) ** 1.5)
  const back = mesh('back', (x, y) => clamp((529 - y) / 89) * clamp((x - 1441) / 72))
  const farPaw = mesh('farPaw', (_, y) => clamp((y - 497) / 43))
  const face = stage.addChild(new Container())
  face.pivot.set(1430, 476)
  part('head', 0, 0, face)
  // 眼角固定在原画睫线上，睁眼时露出少许琥珀色，随头部一起转动。
  const eyes = face.addChild(new Container())
  for (const [x, y, angle, width] of [
    [1380, 448, 0.76, 10],
    [1425, 462, -0.08, 13],
  ]) {
    const eye = eyes.addChild(new Graphics())
    eye.position.set(x, y)
    eye.rotation = angle
    eye
      .moveTo(-width, 0)
      .quadraticCurveTo(0, -8, width, 0)
      .quadraticCurveTo(0, 7, -width, 0)
      .fill(0x171311)
      .ellipse(0, 0, 6, 3.2)
      .fill(0xbe9053)
      .ellipse(-1, 0, 3.6, 3.5)
      .fill(0x1c1917)
      .circle(-3, -1, 1)
      .fill(0xfff6de)
  }
  const farEar = part('farEar', 1389, 409, face)
  const ear = part('ear', 1465, 442, face)
  const paw = mesh('paw', (x, y) => clamp((y - 489) / 36) * clamp((1460 - x) / 29))
  return (pose: ReadingPose) => {
    drawGarden(pose)
    // 水平牵引早于发尾上扬，回落时沿弧线收束。
    const [a, b, c, d] = pose.locks
    fringe(-4 * a, -9 * b)
    forelock(-3.4 * b, -0.6 * c)
    wisp(-5 * b, -12 * c)
    curl(-3 * c, -8 * d)
    back(0, pose.back, pose.shoulder)
    // 交替收爪时保持腕部贴在肩上。
    farPaw(2.7 * pose.farPaw, -1.6 * pose.farPaw, pose.shoulder)
    paw(3.3 * pose.paw, -1.8 * pose.paw, pose.shoulder)
    face.position.set(1430 - 5 * pose.nuzzle, 476 + pose.shoulder + pose.head - 5 * pose.lift)
    face.rotation = 0.065 * pose.lift - 0.009 * pose.head - 0.086 * pose.nuzzle
    eyes.visible = pose.peek > 0.02
    eyes.alpha = clamp(pose.peek * 2)
    for (const eye of eyes.children) eye.scale.y = pose.peek
    ear.rotation = 0.16 * pose.twitch
    farEar.rotation = -0.065 * pose.twitch
  }
}

export async function createScene(canvas: HTMLCanvasElement) {
  const image = new Image()
  image.src = atlasUrl
  await image.decode()
  const attributes: WebGLContextAttributes = { alpha: true, antialias: true, stencil: true }
  const context = canvas.getContext('webgl2', attributes) ?? canvas.getContext('webgl', attributes)
  if (!context || !('getContextAttributes' in context) || !context.getContextAttributes()?.stencil)
    throw Error('WebGL stencil unavailable')
  const renderer = new WebGLRenderer()
  const stage = new Container()
  const source = new ImageSource({ resource: image })
  let details: ReturnType<typeof readingDetails> | undefined
  let light: ReturnType<typeof campusLight> | undefined
  function destroy() {
    stage.destroy({ children: true, texture: true })
    details?.destroy()
    light?.destroy()
    source.destroy()
    renderer.destroy()
  }
  try {
    await renderer.init({
      canvas,
      width: frames.garden.width,
      height: frames.garden.height,
      backgroundAlpha: 0,
      antialias: true,
    })
    const pose = createPose()
    const draw = rig(stage, source)
    const campus = campusLight(stage)
    light = campus
    const book = readingDetails(stage)
    details = book
    const leaves = fallingLeaves(stage)
    function render() {
      const frame = pose.sample()
      draw(frame)
      book.blink(frame.closed)
      book.turn(frame.page)
      campus.draw(frame, document.documentElement.classList.contains('dark'))
      leaves(frame)
      renderer.render(stage)
    }
    return { pose, render, destroy }
  } catch (error) {
    destroy()
    throw error
  }
}
