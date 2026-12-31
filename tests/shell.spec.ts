import { expect, test } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!), reducedMotion: 'reduce' })

test('冷启动等待布局脚本时，快捷入口和插画的位置保持稳定', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  let resume!: () => void
  const ready = new Promise<void>((resolve) => { resume = resolve })
  await page.route('**/_astro/Layout*.js', async (route) => {
    await ready
    await route.continue()
  })
  // 阻塞模块脚本时 DOMContentLoaded 也会等待，因此在 HTML 提交后直接测量静态布局。
  await page.goto('./', { waitUntil: 'commit' })
  await expect(page.locator('.quick-links')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const positions = () => page.locator('.quick-links, .landscape').evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().y),
  )
  const before = await positions()
  await expect(page.locator('.lookup')).toBeHidden()
  resume()
  await expect(page.locator('.lookup')).toBeVisible()
  expect(await positions()).toEqual(before)
})

for (const [path, module, control, target] of [
  ['resources/', 'Shelf', '.controls', '.categories'],
  ['campus/', 'campus', '.place-search', '.campus .viewport'],
  ['faq/', 'faq', '.expand', '#registration'],
]) {
  test(`手机冷启动等待 ${module} 脚本时，页面首项不会因控件出现而跳动`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    let resume!: () => void
    const ready = new Promise<void>(resolve => { resume = resolve })
    await page.route('**/_astro/' + module + '.*.js', async route => {
      await ready
      await route.continue()
    })
    const top = () => page.locator(target).evaluate(node => node.getBoundingClientRect().top)
    let before: number
    try {
      await page.goto(path, { waitUntil: 'commit' })
      await expect(page.locator(target)).toBeVisible()
      await expect(page.locator(control)).toBeHidden()
      await page.evaluate(() => document.fonts.ready)
      before = await top()
    } finally {
      resume()
    }
    await expect(page.locator(control)).toBeVisible()
    expect(Math.abs(await top() - before)).toBeLessThan(1)
  })
}

test('最长课程标题的图标在断点两侧都不会覆盖文字或检索框', async ({ page }) => {
  await page.goto('resources/computer-networks/')
  await expect(page.locator('.controls')).toBeVisible()
  for (const width of [320, 375, 600, 800, 801, 980, 1280, 1600]) {
    await page.setViewportSize({ width, height: 800 })
    const heading = page.locator('.course-heading')
    const icon = (await heading.locator('svg').boundingBox())!
    const title = (await heading.locator('h1').boundingBox())!
    const controls = (await page.locator('.controls').boundingBox())!
    expect(icon.x).toBeGreaterThanOrEqual(title.x + title.width)
    expect(icon.x + icon.width <= controls.x || icon.y + icon.height <= controls.y).toBe(true)
    expect(await heading.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1)
  }
})

test('竖屏快捷链接与插画互不遮挡，横屏也能直接使用搜索和摸猫按钮', async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [[320, 568], [375, 667], [390, 844], [540, 720], [768, 1024], [812, 375], [667, 375]]) {
    await page.setViewportSize({ width, height })
    const links = page.locator('.quick-links')
    const painting = page.locator('.landscape')
    await expect(links).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.lookup')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.landscape button')).toBeInViewport({ ratio: 1 })
    if (height > width) {
      const box = (await links.boundingBox())!
      expect((await painting.boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height - 1)
    }
    const header = page.getByRole('navigation', { name: '主导航' })
    expect(await header.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    if (width <= 600) {
      for (const tab of await page.locator('.tabs a').all()) {
        const area = (await tab.boundingBox())!
        expect(area.width).toBeGreaterThanOrEqual(44)
        expect(area.height).toBeGreaterThanOrEqual(44)
      }
    }
  }
})

test('主题默认跟随系统，手动选择覆盖系统变化并在标签页之间同步', async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('./')
  const toggle = page.locator('#theme')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(toggle.locator('.moon')).toBeVisible()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  const other = await context.newPage()
  await other.goto('resources/')
  await expect(other.locator('html')).toHaveClass(/dark/)
  await other.locator('#theme').click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(toggle.locator('.sun')).toBeVisible()
})

test('禁用持久存储时，本次手动选定的主题仍优先于系统设置', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw Error('禁用存储') } })
  })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('faq/')
  const toggle = page.locator('#theme')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await toggle.click()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.storage-warning')).toContainText('仅本次有效')
})
