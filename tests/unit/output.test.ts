import { mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { expect, it, onTestFinished } from 'vitest'
import { buildMaps } from '../../scripts/build-maps.mjs'
import { validateLinks } from '../../scripts/validate-links.mjs'

// 使用独立目录构造不完整的发布产物，避免测试过程中覆盖正在预览的 dist。
function fixture() {
  const temp = mkdtempDisposableSync(join(tmpdir(), 'hhstu-test-'))
  onTestFinished(() => temp.remove())
  return temp.path
}

it('用转正后的宽高校验地图，生成同分辨率副本并原样保留下载文件', async () => {
  // Windows 无法清理仍被 libvips 操作缓存持有的图片，隔离此用例的磁盘句柄。
  sharp.cache(false)
  onTestFinished(() => { sharp.cache(true) })
  const root = fixture()
  const source = await sharp({ create: { width: 30, height: 20, channels: 3, background: 'white' } }).png().toBuffer()
  writeFileSync(join(root, 'map.png'), source)
  const map = { id: 'map', ext: 'png', width: 20, height: 30, sideways: true }
  await expect(buildMaps(root, [{ ...map, sideways: false }])).rejects.toThrow(/30×20.*20×30/)
  await buildMaps(root, [map])
  expect(await sharp(readFileSync(join(root, 'map-display.webp'))).metadata()).toMatchObject({ width: 30, height: 20, format: 'webp' })
  expect(readFileSync(join(root, 'map.png'))).toEqual(source)
})

it('检查内嵌答疑锚点、讲义版本及地图副本，兼容带编码的中文文件名', () => {
  const root = fixture()
  const check = () => validateLinks('/school/', [], root)
  function writePage(hash: string) {
    const index = [{ url: '/school/#' + hash, editions: [{ url: '/school/' + encodeURIComponent('讲义.pdf') }] }]
    writeFileSync(join(root, 'index.html'), `
      <div id="dorm"></div>
      <picture><source srcset="display.webp"><img src="original.png"></picture>
      <script type="application/json" data-search-index>${JSON.stringify(index)}</script>
    `)
  }
  writeFileSync(join(root, 'original.png'), '')
  writePage('missing')
  expect(check).toThrow(/broken link .*display\.webp/)
  writeFileSync(join(root, 'display.webp'), '')
  expect(check).toThrow(/missing anchor .*#missing/)
  writePage('dorm')
  expect(check).toThrow(/broken link .*\.pdf/)
  writeFileSync(join(root, '讲义.pdf'), '')
  expect(check).not.toThrow()
})

it('发布前拦下未生成的脚本、样式和指向空目录的链接', () => {
  const root = fixture()
  mkdirSync(join(root, 'missing'))
  const check = () => validateLinks('/school/', [], root)
  for (const source of ['<script src="app.js"></script>', '<link href="main.css" rel="stylesheet">', '<a href="/school/missing/">坏链接</a>']) {
    writeFileSync(join(root, 'index.html'), source)
    expect(check).toThrow(/broken link/)
  }
})
