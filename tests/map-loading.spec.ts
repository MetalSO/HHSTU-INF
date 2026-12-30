import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('校园全图只取轻量副本，下载保留原始文件', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/maps/')) requests.push(request.url().split('/').pop()!)
  })
  await page.goto('campus/#campus-east')
  const image = page.locator('.campus img')
  await image.evaluate((img: HTMLImageElement) => img.decode())
  expect(requests).toEqual(['campus-display.webp'])
  // 从链接打开地点时，常用桌面尺寸下标题不应被吸顶导航切断。
  const header = (await page.locator('header').boundingBox())!
  const title = (await page.locator('h1').boundingBox())!
  expect(title.y).toBeGreaterThanOrEqual(header.y + header.height)
  await expect(page.locator('.campus .map-actions')).toBeInViewport({ ratio: 1 })
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.campus a[download]').click(),
  ])
  expect(download.suggestedFilename()).toBe('校园地图.png')
  expect(readFileSync('public/maps/campus.png').equals(readFileSync(await download.path()))).toBe(true)
})

test('展示图不可用时自动改用原图，保留定位和缩放', async ({ page }) => {
  await page.route('**/maps/campus-display.webp', route => route.abort())
  await page.goto('campus/#campus-east')
  const image = page.locator('.campus img')
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1523)
  expect(await image.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/campus\.png$/)
  await expect(page.locator('.campus .marker')).toBeInViewport()
  await expect(page.locator('.campus .map-error')).toBeHidden()
})

test('网络恢复后可重试原图，期间仍能查找地点和切换地图', async ({ page }) => {
  // 首次加载故意同时阻断两种格式，排查图片报错早于页面脚本执行的情况。
  const route = '**/maps/campus*'
  await page.route(route, request => request.abort())
  await page.goto('campus/#campus-east')
  const retry = page.getByRole('button', { name: '重新加载地图' })
  await expect(retry).toBeVisible()
  await expect(page.locator('.campus .zoom')).toBeHidden()
  await page.getByLabel('查找校园地点').fill('顺丰')
  await page.locator('.place-matches a').click()
  await expect(page.locator('.services .selection')).toContainText('新 19 号宿舍楼东侧')
  await page.goBack()
  await page.unroute(route)
  await retry.click()
  await page.locator('.campus img').evaluate((img: HTMLImageElement) => img.decode())
  await expect(page.locator('.campus .marker')).toBeInViewport()
  await expect(page.locator('.campus .viewport')).toBeFocused()
  await expect(page.locator('.campus .zoom')).toBeVisible()
  await expect(retry).toBeHidden()
})
