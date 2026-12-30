import { expect, test } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

for (const width of [1280, 390]) {
  test(`滚动进度控制区块渐显与回退（${width}px）`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('./')
    await expect(page.locator('.welcome [data-reveal], .welcome[data-reveal]')).toHaveCount(0)
    const plate = page.locator('.plate')
    const opacity = () => plate.evaluate((node) => Number(getComputedStyle(node).opacity))
    // 用静止的父容器定位，避免渐显位移影响滚动距离。
    const enter = (pixels: number) =>
      page.locator('.guide').evaluate((node, distance) => {
        scrollBy(0, node.getBoundingClientRect().top - innerHeight + distance)
      }, pixels)

    await enter(64)
    await expect.poll(opacity).toBeCloseTo(64 / (800 * 0.18), 1)
    const partial = await opacity()
    await enter(240)
    await expect.poll(opacity).toBe(1)
    await enter(64)
    await expect.poll(opacity).toBeCloseTo(partial, 2)
    await plate.evaluate((link) => link.focus({ preventScroll: true }))
    await expect(plate).toHaveCSS('opacity', '1')
    await plate.blur()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(plate).toHaveCSS('animation-name', 'none')
    await expect(plate).toHaveCSS('opacity', '1')
  })
}

test('资源分类首屏保留原有入场，屏幕下方的分类随滚动渐显', async ({ page }) => {
  // 两列目录在普通手机上已能完整呈现，短视口仍需验证屏外项随滚动渐显。
  await page.setViewportSize({ width: 390, height: 440 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('resources/')
  const subjects = page.locator('.categories .subject')
  await expect(subjects.first()).toHaveCSS('animation-name', 'subject-in')
  await expect(subjects.last()).toHaveCSS('opacity', '0')
  await subjects.last().scrollIntoViewIfNeeded()
  await expect(subjects.last()).toHaveCSS('opacity', '1')
})

test('锚点直达的答疑和文章正文不受渐显影响', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('faq/#dorm')
  await expect(page.locator('section:has(#dorm)')).toHaveCSS('animation-name', 'none')
  await page.goto('read/final-review/')
  await expect(page.locator('main [data-reveal]')).toHaveCount(0)
})
