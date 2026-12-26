// Run with node scripts/reading-atlas.mjs after changing the original or tracing.
// All outlines use the painting's coordinates. Peel from front to back so that
// each mesh samples the repaired surface underneath its neighbours.
import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'

const dest = 'src/features/home/reading-atlas'
const { data: painting, info } = await sharp('public/academic-hall.webp')
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
if (info.width !== 1672 || info.height !== 941)
  throw Error('Update the reading rig for the new painting')
const parts = []

async function layer(name, x, y, width, height, outline, sky = false) {
  const input = Buffer.alloc(width * height * 4)
  const raw = { width, height, channels: 4 }
  const mask =
    outline &&
    (await sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}"><path fill="white" d="${outline}"/></svg>`,
      ),
    )
      .extractChannel('alpha')
      .raw()
      .toBuffer())
  const offset = (i) => ((y + Math.floor(i / width)) * info.width + x + (i % width)) * 3
  for (let i = 0; i < width * height; i++) {
    const p = offset(i)
    painting.copy(input, i * 4, p, p + 3)
    // 卷发末端掠过浅灰色屋檐。逐渐收窄蓝色阈值，避免把楼顶的一小块带到天上。
    let key = 1
    if (sky) {
      const blue = painting[p + 2] - painting[p]
      const px = x + (i % width)
      const py = y + Math.floor(i / width)
      const roof = Math.min(1, Math.max(0, Math.min((py - 465) / 12, (988 - px) / 17)))
      key = Math.min(1, Math.max(0, (38 - 18 * roof - blue) / (14 + 3 * roof)))
    }
    input[4 * i + 3] = mask ? Math.round(mask[i] * key) : 255
  }
  if (name) parts.push({ name, x, y, input, raw })
  if (!mask) return

  // Extend colours under the cut edge from the nearest unmasked pixels.
  // Inverse distance weighting retains both sides of fine lines and highlights.
  const under = Buffer.alloc(width * height * 3)
  for (let i = 0; i < width * height; i++) {
    const alpha = input[i * 4 + 3] / 255
    if (!alpha) {
      input.copy(under, i * 3, i * 4, i * 4 + 3)
      continue
    }
    const rgb = [0, 0, 0]
    let sum = 0
    for (const step of [1, -1, width, -width]) {
      let j = i
      while (input[4 * j + 3] > 0) j += step
      if (j < 0 || j >= width * height) continue
      const weight = (step / (j - i)) ** 2
      for (let c = 0; c < 3; c++) rgb[c] += input[4 * j + c] * weight
      sum += weight
    }
    for (let c = 0; c < 3; c++) {
      under[i * 3 + c] = Math.round(rgb[c] / sum)
    }
  }
  const soft = await sharp(under, { raw: { width, height, channels: 3 } })
    .blur(sky ? 2 : 3)
    .raw()
    .toBuffer()
  for (let i = 0; i < width * height; i++) {
    const alpha = input[4 * i + 3] / 255
    if (!alpha) continue
    for (let c = 0; c < 3; c++) {
      const p = offset(i) + c
      const bg = soft[i * 3 + c]
      const fg = Math.max(0, Math.min(255, Math.round(bg + (painting[p] - bg) / alpha)))
      input[4 * i + c] = fg
      painting[p] =
        alpha === 1
          ? bg
          : Math.max(0, Math.min(255, Math.round((painting[p] - alpha * fg) / (1 - alpha))))
    }
  }
}

// Split only at clear sky or pinned roots. Both sides of the crossing by
// (970, 400) belong to the wisp so the strands cannot open up at that joint.
await layer(
  'fringe',
  962,
  340,
  164,
  66,
  'M975 394 Q995 357 1032 362 L1109 344 L1116 392 L1060 395 Q1009 373 975 394 Z',
)
await layer(
  'wisp',
  896,
  366,
  199,
  102,
  'M902 464 Q898 419 960 391 L982 378 Q1031 376 1081 411 L1070 447 Q1011 421 970 446 L938 439 L921 461 Z',
)
await layer(
  'curl',
  932,
  426,
  192,
  106,
  'M939 506 Q940 439 1015 440 L1045 431 L1110 443 L1101 485 L1042 509 L1026 502 L1003 529 L984 526 L982 503 Z',
  true,
)

// The fine lock on the cheek ends above the smile. Its root remains pinned
// where it crosses the longer strand from the temple.
await layer(
  'forelock',
  1280,
  349,
  33,
  57,
  'M1285 355 L1291 352 Q1305 365 1307 393 L1303 402 L1287 402 Q1301 382 1285 355 Z',
)

// Paws rest on the shirt. The closer one occludes the chin even during a nod.
await layer(
  'paw',
  1398,
  460,
  116,
  80,
  'M1406 516 Q1413 478 1442 470 Q1486 458 1508 505 Q1467 483 1448 505 Q1441 541 1415 529 Q1406 525 1406 516',
)
await layer('ear', 1430, 397, 82, 66, 'M1435 423 Q1460 407 1504 406 Q1508 420 1480 458 L1453 453 Z')
await layer('farEar', 1354, 357, 72, 78, 'M1364 413 Q1361 383 1370 364 Q1384 365 1420 400 L1399 428 Z')
await layer(
  'head',
  1322,
  378,
  177,
  129,
  'M1365 416 L1361 400 Q1397 368 1460 405 L1490 428 L1482 473 Q1439 462 1415 495 Q1380 513 1356 473 Q1346 466 1335 470 Q1336 463 1352 463 L1352 458 L1333 450 L1351 453 Q1347 434 1365 416',
)
await layer(
  'farPaw',
  1326,
  455,
  96,
  106,
  'M1334 525 Q1338 488 1377 469 L1416 487 Q1379 501 1370 524 C1372 566 1327 556 1334 525',
)
await layer(
  'back',
  1432,
  390,
  175,
  166,
  'M1437 450 L1467 419 Q1498 393 1541 416 Q1600 446 1584 521 L1541 547 Q1506 486 1451 489 Z',
)
// 飞鸟在运行时独立掠过天空，底图只保留补好的云层。
for (const [x, y] of [
  [850, 151],
  [757, 205],
  [787, 231],
]) {
  await layer(null, x - 22, y - 17, 44, 34, `M${x - 17} ${y} a17 13 0 1 0 34 0 a17 13 0 1 0 -34 0`)
}
// 连续底图避免树冠、长发和衣领跨越旧切片时出现接缝。
await layer('garden', 0, 0, info.width, info.height)

// Store a single texture with transparent gutters between mesh frames.
const width = 2048
let left = 2,
  top = 2,
  row = 0
const frames = {}
const overlays = parts
  .sort((a, b) => b.raw.height - a.raw.height)
  .map(({ name, x, y, input, raw }) => {
    if (left + raw.width + 2 > width) {
      left = 2
      top += row + 4
      row = 0
    }
    frames[name] = { x, y, left, top, width: raw.width, height: raw.height }
    const part = { input, raw, left, top }
    left += raw.width + 4
    row = Math.max(row, raw.height)
    return part
  })
await sharp({ create: { width, height: top + row + 2, channels: 4, background: '#0000' } })
  .composite(overlays)
  .webp({ quality: 96, alphaQuality: 100, smartSubsample: true })
  .toFile(dest + '.webp')
await writeFile(dest + '.json', JSON.stringify(frames, null, 2) + '\n')
