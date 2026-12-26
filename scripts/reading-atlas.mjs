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
    // Blue sky between individual sunlit strands should remain stationary.
    const blue = painting[p + 2] - painting[p]
    const key = sky ? Math.min(1, Math.max(0, (54 - blue) / 15)) : 1
    input[4 * i + 3] = mask ? Math.round(mask[i] * key) : 255
  }
  parts.push({ name, x, y, input, raw })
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
      painting[p] = alpha === 1 ? bg : Math.round((painting[p] - alpha * fg) / (1 - alpha))
    }
  }
}

// The two loose ends cross the roof. Trace them separately from the sky key.
await layer(
  'tips',
  940,
  438,
  92,
  98,
  'M1019 447 Q950 445 948 501 L953 502 L956 488 Q961 503 984 504 L982 499 Q943 477 1006 451 L1021 454 Z M1020 459 Q965 510 1000 530 L1004 526 Q974 501 1026 461 Z',
)
await layer(
  'fringe',
  936,
  265,
  206,
  185,
  'M943 443 Q943 358 1029 361 Q1077 370 1080 348 L1129 272 L1138 294 L1118 381 L1060 406 L1048 390 Q983 362 958 441 Z',
  true,
)
await layer(
  'wisp',
  902,
  380,
  280,
  98,
  'M908 465 Q896 426 960 399 Q1001 376 1047 395 C1093 428 1097 440 1172 410 L1160 433 Q1095 468 1033 405 Q962 375 918 462 Z',
  true,
)
await layer(
  'curl',
  975,
  387,
  248,
  144,
  'M980 451 L1002 399 L1047 392 L1102 439 L1198 394 L1214 427 Q1180 483 1101 486 L1096 502 L1080 503 L1045 510 L1031 524 L1006 500 L1020 461 Z',
  true,
)
await layer('sky', 895, 263, 330, 276)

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
  1338,
  378,
  161,
  129,
  'M1365 416 L1361 400 Q1397 368 1460 405 L1490 428 L1482 473 Q1439 462 1415 495 Q1380 513 1356 473 Q1342 444 1365 416',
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
await layer('shirt', 1240, 346, 390, 404)
await layer('tree', 826, 0, 292, 173)

// Store a single texture with transparent gutters between mesh frames.
const width = 1024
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
  .webp({ lossless: true })
  .toFile(dest + '.webp')
await writeFile(dest + '.json', JSON.stringify(frames, null, 2) + '\n')
