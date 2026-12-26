import { Container, ImageSource, MeshPlane, Rectangle, Sprite, Texture, WebGLRenderer } from 'pixi.js'
import frames from './reading-atlas.json'
import atlasUrl from './reading-atlas.webp?url'
import { fallingLeaves, readingDetails } from './reading-details'
import { clamp, createPose } from './reading-pose'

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

  const tree = mesh(
    'tree',
    (x, y) => clamp(y / 95) * clamp((173 - y) / 37) * clamp((x - 826) / 59) * clamp((1118 - x) / 110),
  )
  part('sky')
  const curl = mesh('curl', (x) => clamp((1050 - x) / 93) ** 1.5)
  const wisp = mesh('wisp', (x) => clamp((981 - x) / 68) ** 1.45)
  const fringe = mesh('fringe', (x) => clamp((1044 - x) / 46) * clamp((x - 986) / 32))

  // Taper the cloth displacement into the stationary collar, book, sleeve and bench.
  const shirt = mesh(
    'shirt',
    (x, y) =>
      clamp((x - 1240) / 88) * clamp((1584 - x) / 58) * clamp((y - 402) / 86) * clamp((747 - y) / 157),
  )
  part('cheek')
  const forelock = mesh('forelock', (_, y) => clamp((y - 361) / 36) ** 1.5)
  const back = mesh('back', (x, y) => clamp((529 - y) / 89) * clamp((x - 1441) / 72))
  const farPaw = part('farPaw')
  const face = stage.addChild(new Container())
  face.pivot.set(1430, 476)
  part('head', 0, 0, face)
  const farEar = part('farEar', 1389, 409, face)
  const ear = part('ear', 1465, 442, face)
  const paw = part('paw')
  return (pose: ReturnType<ReturnType<typeof createPose>['sample']>) => {
    tree(-4 * pose.branch, 4.8 * pose.twig)
    const [a, b, c] = pose.locks
    fringe(-3 * a, -8 * a)
    forelock(-3.4 * b, -0.6 * b)
    wisp(-4 * b, -10 * b)
    curl(-2 * c, -6 * c)
    shirt(0, pose.shoulder)
    back(0, pose.back, pose.shoulder)
    // Both paws stay planted while the chest expands and the ears follow the skull.
    farPaw.y = paw.y = pose.shoulder
    face.position.set(1430, 476 + pose.shoulder + pose.head - 5 * pose.lift)
    face.rotation = 0.065 * pose.lift - 0.009 * pose.head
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
  stage.x = -700
  const source = new ImageSource({ resource: image })
  let details: ReturnType<typeof readingDetails> | undefined
  function destroy() {
    stage.destroy({ children: true, texture: true })
    details?.destroy()
    source.destroy()
    renderer.destroy()
  }
  try {
    await renderer.init({ canvas, width: 972, height: 750, backgroundAlpha: 0, antialias: true })
    const pose = createPose()
    const draw = rig(stage, source)
    const book = readingDetails(stage)
    details = book
    const leaves = fallingLeaves(stage)
    function render() {
      const frame = pose.sample()
      draw(frame)
      book.blink(frame.closed)
      book.turn(frame.page)
      leaves(frame.time)
      renderer.render(stage)
    }
    return { pose, render, destroy }
  } catch (error) {
    destroy()
    throw error
  }
}
