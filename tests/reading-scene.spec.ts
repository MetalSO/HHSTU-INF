import { chromium, expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'

test.use({
  baseURL: async ({}, use) => use(process.env.PREVIEW_URL!),
  reducedMotion: 'no-preference',
  viewport: { width: 1366, height: 844 },
})

const atlas = /reading-atlas[^/]*\.webp/
const catName = '摸摸小黑猫'

test('reading scene moves the hair, shirt, cat and tree while the cover stays still', async ({
  page,
}, info) => {
  await page.goto('./?motion')
  await expect(page.getByText('阅读动画调试')).toHaveCount(0)
  await expect(page.locator('.landscape canvas')).toBeVisible()
  const art = page.locator('.landscape')
  await art.evaluate((node) =>
    Promise.all(node.getAnimations().map((animation) => animation.finished)).then(() => {}),
  )
  const box = (await art.boundingBox())!
  const scale = box.width / 1672
  const regions = {
    hair: [903, 385, 93, 93],
    // 检查头发两侧和整片树冠，避免只靠落叶或一束碎发通过测试。
    longHair: [1450, 250, 121, 81],
    shirt: [1360, 554, 141, 99],
    back: [1510, 402, 78, 78],
    tree: [918, 65, 110, 82],
    leftCanopy: [714, 39, 113, 53],
    rightCanopy: [1364, 66, 124, 67],
    grass: [547, 774, 123, 86],
    // 同时检查前景旁的静物，防止树叶、衣袖或草尖重新拉动背景。
    sky: [824, 88, 42, 22],
    bench: [1556, 606, 46, 25],
    paving: [432, 650, 104, 10],
    trunk: [1638, 267, 27, 58],
    cover: [998, 558, 81, 54],
  }
  async function capture(name: string) {
    const frame = await page.screenshot({ path: info.outputPath(name + '.png') })
    return Promise.all(
      Object.values(regions).map(([x, y, w, h]) =>
        sharp(frame)
          .extract({
            left: Math.round(box.x + x * scale),
            top: Math.round(box.y + y * scale),
            width: Math.round(w * scale),
            height: Math.round(h * scale),
          })
          .greyscale()
          .raw()
          .toBuffer(),
      ),
    )
  }
  const still = await capture('first')
  const moved = new Set<string>()
  await expect
    .poll(async () => {
      const frame = await capture('later')
      Object.keys(regions).forEach((name, i) => {
        const count = frame[i].reduce(
          (sum, value, j) => sum + Number(Math.abs(value - still[i][j]) > 5),
          0,
        )
        if (count > frame[i].length * 0.01) moved.add(name)
      })
      return [...moved].sort()
    })
    .toEqual(['back', 'grass', 'hair', 'leftCanopy', 'longHair', 'rightCanopy', 'shirt', 'tree'])
  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect(art).not.toBeInViewport()
  await page.locator('.hero h1').scrollIntoViewIfNeeded()
  await expect(page.locator('.landscape canvas')).toBeInViewport()
})

test.describe('touch and theme', () => {
  test.use({ hasTouch: true })
  for (const width of [390, 1366, 1920]) {
    test(`the cat stays on the painted shoulder at ${width}px`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 844 })
      let release!: () => void
      const gate = new Promise<void>((resolve) => (release = resolve))
      await page.route(atlas, async (route) => {
        await gate
        await route.continue()
      })
      const requested = page.waitForRequest(atlas)
      await page.goto('./', { waitUntil: 'domcontentloaded' })
      await requested
      const copy = page.locator('.hero h1, .hero .lookup')
      const layout = () =>
        copy.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()))
      await page.evaluate(() => document.fonts.ready)
      const initial = await layout()
      const loaded = page.waitForResponse(atlas)
      release()
      const response = await loaded
      expect(response.ok()).toBe(true)
      expect(await response.finished()).toBeNull()
      await expect(page.locator('.landscape canvas')).toBeVisible()
      expect(await layout()).toEqual(initial)
      await expect(page.locator('.quick-links a')).toHaveCount(3)
      const cat = page.getByRole('button', { name: catName })
      const art = (await page.locator('.landscape').boundingBox())!
      await page.touchscreen.tap(art.x + (art.width * 1400) / 1672, art.y + (art.height * 449) / 941)
      await expect(cat.getByText('喵！')).toBeVisible()
      await page.screenshot({ path: info.outputPath('day.png') })
      await page.locator('#theme').tap()
      await expect(page.locator('html')).toHaveClass(/dark/)
      await expect(page.locator('.moonlight')).toBeVisible()
      await expect(page.locator('.firefly').first()).toHaveCSS('animation-play-state', 'running')
      await expect(page.locator('.landscape canvas')).toBeVisible()
      await cat.tap()
      await expect(cat).toHaveAttribute('aria-pressed', 'false')
      await page.screenshot({ path: info.outputPath('night.png') })
    })
  }
})

test('夜景在首屏离开视口或启用减少动态效果时停止萤火虫', async ({ page }) => {
  await page.goto('./')
  await page.locator('#theme').click()
  const fly = page.locator('.firefly').first()
  await expect(fly).toHaveCSS('animation-play-state', 'running')
  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect(fly).toHaveCSS('animation-play-state', 'paused')
  await page.locator('.hero h1').scrollIntoViewIfNeeded()
  await expect(fly).toHaveCSS('animation-play-state', 'running')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.landscape canvas')).toBeHidden()
  await expect(page.locator('.moonlight')).toBeVisible()
  await expect(fly).toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(fly).toHaveCSS('animation-play-state', 'running')
  await page.locator('#theme').click()
  await expect(page.locator('.moonlight')).toBeHidden()
})

async function checkFallback(page: Page) {
  await expect(page.locator('.landscape img')).toHaveJSProperty('naturalWidth', 1672)
  await expect(page.locator('.landscape canvas')).toBeHidden()
  const cat = page.getByRole('button', { name: catName })
  await cat.press('Space')
  await expect(cat.getByText('喵！')).toBeVisible()
  await cat.press('Enter')
  await expect(cat.getByText('喵！')).toBeHidden()
  const trigger = page.locator('.lookup')
  await trigger.click()
  const input = page.getByRole('dialog').getByRole('searchbox')
  await input.fill('顺丰')
  await expect(page.locator('dialog a').first()).toContainText('顺丰')
  await input.clear()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.locator('.landscape canvas')).toBeHidden()
  await page.locator('.quick-links a').first().click()
  await expect(page).toHaveURL(/campus\/$/)
}

test('reduced motion keeps the cat and search without downloading the scene', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const downloads: string[] = []
  page.on('request', (request) => {
    if (/reading-(scene|atlas)\./.test(request.url())) downloads.push(request.url())
  })
  await page.goto('./')
  await checkFallback(page)
  expect(downloads).toEqual([])
})

test('blocked reading atlas preserves the painting, cat and search', async ({ page }) => {
  await page.route(atlas, (route) => route.abort())
  const failure = page.waitForEvent('requestfailed', (req) => atlas.test(req.url()))
  await page.goto('./')
  await failure
  await checkFallback(page)
})

test('reading scene falls back without WebGL', async ({ baseURL }, info) => {
  const browser = await chromium.launch({ channel: info.project.use.channel, args: ['--disable-webgl'] })
  try {
    const page = await browser.newPage({ baseURL, reducedMotion: 'no-preference' })
    const response = page.waitForResponse(atlas)
    await page.goto('./')
    expect((await response).ok()).toBe(true)
    await checkFallback(page)
  } finally {
    await browser.close()
  }
})

test.describe('scripts disabled', () => {
  test.use({ javaScriptEnabled: false })
  test('reading illustration and shortcuts are usable without JavaScript', async ({ page }) => {
    await page.goto('./')
    await expect(page.locator('.landscape img')).toHaveJSProperty('naturalWidth', 1672)
    await expect(page.locator('.landscape canvas')).toBeHidden()
    await expect(page.locator('.landscape button')).toBeHidden()
    await page.locator('.quick-links a').first().click()
    await expect(page).toHaveURL(/campus\/$/)
  })
})
