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
const { data: background, info: size } = await sharp('scripts/reading-background.webp')
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
if (size.width !== info.width || size.height !== info.height)
  throw Error('Background must match the painting')
const parts = []
const clamp = (value) => Math.min(1, Math.max(0, value))

// 细发之间要透出天空。靠近楼檐时进一步排除蓝灰色的建筑边缘。
function hair(x, y, r, g, b) {
  const roof = clamp(Math.min((y - 465) / 12, (988 - x) / 17))
  return clamp((38 - 18 * roof - (b - r)) / (14 + 3 * roof))
}

async function layer(name, x, y, width, height, outline, key, plate = false) {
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
    const coverage = key && mask[i]
      ? key(x + (i % width), y + Math.floor(i / width), painting[p], painting[p + 1], painting[p + 2])
      : 1
    input[4 * i + 3] = mask ? Math.round(mask[i] * coverage) : 255
  }
  if (name) parts.push({ name, x, y, input, raw })
  if (!mask) return

  // 大面积遮挡直接使用补画，不能把发丝、树叶的颜色延伸到背景里。
  if (plate) {
    for (let i = 0; i < width * height; i++) {
      if (!input[4 * i + 3]) continue
      const p = offset(i)
      background.copy(painting, p, p, p + 3)
    }
    return
  }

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
    .blur(key ? 2 : 3)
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
  hair,
)
await layer(
  'wisp',
  896,
  366,
  199,
  102,
  'M902 464 Q898 419 960 391 L982 378 Q1031 376 1081 411 L1070 447 Q1011 421 970 446 L938 439 L921 461 Z',
  hair,
)
await layer(
  'curl',
  932,
  426,
  192,
  106,
  'M939 506 Q940 439 1015 440 L1045 431 L1110 443 L1101 485 L1042 509 L1026 502 L1003 529 L984 526 L982 503 Z',
  hair,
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
// 花朵穿过裙摆和手臂，先从原画取出，在花瓣下延续衣料和皮肤。
const flowerCenters = [
  [1359, 872, 9], [1432, 900, 15], [1471, 846, 5], [1510, 914, 12],
  [1556, 818, 13], [1625, 911, 9],
]
await layer(
  'flowers', 1200, 734, 472, 207,
  `M1205 941 Q1248 901 1318 882 L1332 857 L1384 852 L1397 839 L1451 834
   L1488 821 L1521 833 L1562 792 L1597 814 L1630 738 L1636 757 L1610 820
   L1672 794 V941 Z`,
  (x, y, r, g, b) => {
    const petal = clamp((Math.min(r, g, b) - 157) / 44)
    const blade = clamp((g - b - 16) / 22) * clamp((g - r + 23) / 20)
    // 花心的橙色和木板接近，按各朵花的透视范围保留。
    const center = flowerCenters.some(([cx, cy, radius]) =>
      ((x - cx) / radius) ** 2 + ((y - cy) / (radius * 0.65)) ** 2 <= 1,
    )
    const yellow = clamp((g - b - 60) / 35) * clamp((g - r + 81) / 42)
    return center ? 1 : Math.max(petal, blade, yellow)
  },
)

// 沿裙边、书沿、袖口和长椅的接触轮廓提取人物。发间的天空和远处黄绿色叶子留在背后。
await layer(
  'reader', 608, 120, 1064, 821,
  `M627 941 Q753 734 837 666 Q872 623 950 648 L936 609 L945 602
   L893 516 L931 496 L991 509 L1037 457 L1035 351 L1102 286 L1127 228
   L1145 210 L1129 170 L1176 169 L1200 153 L1222 131 L1257 139
   Q1343 125 1417 201 Q1496 210 1559 279 L1596 329 L1608 381
   Q1680 416 1665 500 L1646 540 L1580 557 L1533 569
   Q1521 581 1530 638 Q1537 720 1480 746 L1462 756 L1445 794
   L1429 793 Q1411 883 1395 905 L1405 941 Z`,
  (x, y, r, g, b) => {
    if (x > 937 && x < 1050 && y > 475 && y < 553 && b > r + 6) return 0
    if (y < 508 && x < 1200 && b > 140) return hair(x, y, r, g, b)
    if (y < 391 && x > 1220) {
      const sky = clamp((b - r + 11) / 22)
      const leaf = clamp((g - r + 24) / 18) * clamp((g - b + 7) / 17)
      return 1 - clamp((g - 105) / 58) * Math.max(sky, leaf)
    }
    return 1
  }, true,
)

// 草叶和花心比广场偏黄绿，花瓣则比地面更白。根部固定在画面下边缘。
await layer(
  'grass', 260, 642, 575, 299,
  'M270 941 L339 847 L520 758 L695 650 L819 643 L832 666 L679 941 Z',
  (x, y, r, g, b) => {
    const blade = clamp((g - b - 15) / 13) * clamp((g - r + 24) / 19)
    const petal = clamp((Math.min(r, g, b) - 211) / 26) * clamp((y - 765) / 15)
    const roots = clamp((y - 1105 + x * 0.5) / 30)
    const hem = clamp((850 - x - (y - 665) * 0.68) / 14)
    return Math.max(blade, petal, roots) * hem
  }, true,
)

// 木质主干留在底图上，亮叶和枝杈独立。顶部与侧边超出画布的叶子在运行时固定边缘。
await layer(
  'canopy', 640, 0, 968, 380,
  `M640 0 H1530 L1530 65 L1470 0 H1418
   Q1489 48 1531 135 Q1584 220 1599 379 L1436 312 L1295 135
   L1074 124 L966 159 L680 89 Z`,
  (x, y, r, g, b) => {
    const foliage = clamp((g - b + 11) / 35) * clamp((g - r + 35) / 23)
    const branch = clamp((172 - Math.max(r, g, b)) / 62)
    return Math.max(foliage, branch)
  }, true,
)

// 将遮挡范围向外扩几像素，再与原画渐变衔接，消除原轮廓的抗锯齿残边。
// 保留原画的建筑外墙、树皮和广场。右侧木板接缝须一直延伸至袖口下面。
const clean = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1672" height="941">
  <path fill="white" d="M608 0 H1398 L1480 75 L1538 155 L1576 258 L1600 390 L1664 475
    L1672 538 V941 H240 L316 846 L510 748 L680 640 L866 641 L954 668 L1030 553 L1045 512
    L942 477 L886 466 L948 340 L1090 246 L1097 160 L890 156 L615 63 Z"/>
  <path fill="white" d="M818 648 L940 629 L880 507 L1011 488 L1174 498 L1244 791 Z"/>
</svg>`)).extractChannel('alpha').blur(6).raw().toBuffer()
for (let i = 0; i < clean.length; i++) {
  const opacity = clean[i] / 255
  if (!opacity) continue
  for (let c = i * 3; c < i * 3 + 3; c++) {
    painting[c] = Math.round(painting[c] * (1 - opacity) + background[c] * opacity)
  }
}

// 树影只改变地面明暗。保留底图上的砖缝，半透明投影本身不携带地砖纹理。
const shadow = { width: 562, height: 154, channels: 4 }
const tint = Buffer.alloc(shadow.width * shadow.height * 4)
for (let i = 0; i < shadow.width * shadow.height; i++) {
  const x = i % shadow.width
  const y = Math.floor(i / shadow.width)
  const p = ((y + 649) * info.width + x + 140) * 3
  const fade = clamp(Math.min(x, y, shadow.width - x, shadow.height - y) / 26)
  const opacity = clamp((painting[p + 2] - painting[p]) / 35) * fade
  tint.set([54, 86, 137, Math.round(155 * opacity)], i * 4)
}
parts.push({ name: 'shade', x: 140, y: 649, input: tint, raw: shadow })

await layer('garden', 0, 0, info.width, info.height)

// Store a single texture with transparent gutters between mesh frames.
const width = 2048
const frames = {}
const heights = new Uint16Array(width)
const overlays = []
// 从宽到窄放入最低的可用位置，留两像素透明边，避免线性过滤采到相邻图块。
for (const { name, x, y, input, raw } of parts.sort((a, b) => b.raw.width - a.raw.width)) {
  let top = Infinity
  let left = 0
  const span = raw.width + 4
  if (span > width) throw Error(`Layer too wide: ${name}`)
  for (let i = 0; i <= width - span; i++) {
    let level = 0
    for (let j = i; j < i + span; j++) level = Math.max(level, heights[j])
    if (level < top) {
      left = i
      top = level
    }
  }
  heights.fill(top + raw.height + 4, left, left + span)
  left += 2
  top += 2
  frames[name] = { x, y, left, top, width: raw.width, height: raw.height }
  overlays.push({ input, raw, left, top })
}
const height = Math.max(...heights)
if (height > 2048) throw Error(`Atlas exceeds 2048px: ${height}`)
await sharp({ create: { width, height, channels: 4, background: '#0000' } })
  .composite(overlays)
  .webp({ quality: 96, alphaQuality: 100, smartSubsample: true })
  .toFile(dest + '.webp')
await writeFile(dest + '.json', JSON.stringify(frames, null, 2) + '\n')
