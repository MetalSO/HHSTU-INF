import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('只有偏好或已删书签时无需请求目录，另一标签页首次阅读会自动同步', async ({ page, context }) => {
  let requests = 0
  await page.route('**/library.json', route => { requests++; return route.continue() })
  await page.addInitScript(() => {
    localStorage.setItem('reader:final-review:mode', 'book')
    localStorage.setItem('reader:final-review:marks:exam', '0')
    localStorage.setItem('recent', '[]')
  })
  await page.goto('resources/')
  await expect(page.locator('.personal')).toBeHidden()
  expect(requests).toBe(0)
  const other = await context.newPage()
  await other.goto('read/final-review/#chapter-three')
  await expect(page.locator('.continue-reading')).toHaveAttribute('href', /final-review\/#chapter-three$/)
  await other.locator('.bookmark').click()
  await expect(page.locator('.saved a')).toHaveCount(1)
  await other.locator('.bookmark').click()
  await expect(page.locator('.saved')).toBeHidden()
  expect(requests).toBe(1)
})

test('只有书签也能重试加载，失败时仍可访问课程，恢复后焦点回到书签', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => localStorage.setItem('reader:final-review:marks:exam', '1'))
  await page.route('**/library.json', route => route.abort(), { times: 1 })
  await page.goto('resources/')
  const retry = page.getByRole('button', { name: '重试加载阅读记录' })
  await expect(retry).toBeVisible()
  await expect(page.locator('.recent')).toBeHidden()
  await expect(page.locator('.categories')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await retry.focus()
  await retry.press('Enter')
  await expect(page.locator('.saved summary')).toBeFocused()
  await expect(page.locator('.saved a')).toHaveAttribute('href', /final-review\/#exam$/)
  await expect(page.locator('.library-error')).toBeHidden()
})

test('阻止浏览器存储时不请求个人目录，也不显示虚假的加载错误', async ({ page }) => {
  let requested = false
  page.on('request', request => { if (request.url().endsWith('/library.json')) requested = true })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('存储不可用', 'SecurityError') } })
  })
  await page.goto('resources/ai/')
  await expect(page.locator('.card:visible')).toHaveCount(2)
  await expect(page.locator('.personal')).toBeHidden()
  expect(requested).toBe(false)
})
