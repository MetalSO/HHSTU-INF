import courses from '../content/courses.json' with { type: 'json' }
import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('local campus links update in the input event before full-text search', async ({ page }) => {
  await page.goto('./')
  await page.keyboard.press('k')
  const field = page.locator('dialog input')
  await field.evaluate((input) => {
    input.addEventListener('input', () => {
      input.setAttribute('data-first-match', document.querySelector('dialog a')?.textContent ?? '')
    })
  })
  await field.fill('顺丰')
  await expect(field).toHaveAttribute('data-first-match', /新 19 号宿舍楼东侧/)
  await field.fill('no-results')
  await expect(field).toHaveAttribute('data-first-match', '')
})

test('campus search works without the full-text index', async ({ page }) => {
  await page.route('**/pagefind/**', (route) => route.abort())
  await page.goto('./')
  await page.keyboard.press('k')
  await page.locator('dialog input').fill('顺丰')
  await expect(page.locator('dialog a')).toContainText('新 19 号宿舍楼东侧')
  await page.keyboard.press('Enter')
  await expect(page.locator('.choices :checked')).toHaveValue('services')
  await expect(page.locator('#search')).toBeVisible()
  await page.keyboard.press('k')
  await page.locator('dialog input').fill('家人开车')
  await page.locator('dialog a').click()
  await expect(page.locator('#driving p')).toBeVisible()
  await page.reload()
  await expect(page.locator('#driving p')).toBeInViewport()
})

test('resource links restore filters and sort, reset keeps unrelated parameters', async ({ page }) => {
  await page.goto('resources/?from=home#AI')
  await page.locator('#sort').selectOption('old')
  await page.locator('[data-filter="智能体"]').click()
  await page.locator('#resource-query').fill('智能体')
  await expect(page.locator('.card:visible')).toHaveCount(2)
  const url = new URL(page.url())
  expect(url.searchParams.get('q')).toBe('智能体')
  expect(url.searchParams.get('tag')).toBe('智能体')
  await page.goto('./')
  await page.goto(url.href)
  await expect(page.locator('#sort')).toHaveValue('old')
  await expect(page.locator('#resource-query')).toHaveValue('智能体')
  await expect(page.locator('[data-filter="智能体"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.card:visible')).toHaveCount(2)
  await page.locator('#reset').click()
  await expect(page.locator('.subject:visible')).toHaveCount(courses.length)
  await expect(page.locator('.card:visible')).toHaveCount(0)
  await expect(page).toHaveURL(/resources\/?\?from=home&sort=old$/)
})

test('skip navigation preserves the selected chapter', async ({ page }) => {
  await page.goto('read/final-review/#chapter-three')
  await page.locator('.skip').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
  await expect(page).toHaveURL(/#chapter-three$/)
  await expect(page.locator('#chapter-three')).toBeVisible()
})

test('only the selected map loads and home uses a lightweight preview', async ({ page }) => {
  const images: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/maps/')) images.push(request.url().split('/').pop()!)
  })
  await page.goto('campus/#services')
  await page.locator('.services img').evaluate((img: HTMLImageElement) => img.decode())
  expect(images).toEqual(['services.jpg'])
  await page.goto('./')
  const preview = page.locator('.plate img[src*="/maps/"]')
  await preview.scrollIntoViewIfNeeded()
  await preview.evaluate((img: HTMLImageElement) => img.decode())
  expect(images).toContain('campus-preview.webp')
  expect(images).not.toContain('campus.png')
})
