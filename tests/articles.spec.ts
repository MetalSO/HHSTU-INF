import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('about desk, projects and mobile layout', async ({ page }, info) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto('about/')
  const lamp = page.getByRole('button', { name: '台灯' })
  const initial = await lamp.getAttribute('aria-pressed')
  await lamp.focus()
  await page.keyboard.press('Space')
  await expect(lamp).toHaveAttribute('aria-pressed', String(initial !== 'true'))
  await page.getByRole('button', { name: '摸摸小黑猫' }).click()
  await expect(page.locator('.desk')).toHaveClass(/happy/)
  await page.screenshot({ path: info.outputPath('desktop.png'), animations: 'disabled', fullPage: true })
  await expect(page.locator('.chapter svg:visible').filter({ has: page.locator('.ball') })).toHaveCount(
    1,
  )
  await page.locator('.life').screenshot({ path: info.outputPath('life.png'), animations: 'disabled' })
  await page.locator('#articles').screenshot({ path: info.outputPath('archive.png') })
  const projects = page.locator('.project')
  await expect(projects.locator('h3')).toHaveText(['Sapper', 'HHSTU', 'XiaoXiaoPet'])
  await expect(projects.first()).toHaveAttribute('href', 'https://github.com/MetalSO/sapper')
  await expect(projects.nth(1)).toHaveAttribute('href', /\/resources\/$/)
  await expect(projects.last()).toHaveAttribute('href', 'https://github.com/MetalSO/XiaoXiaoPet')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('about/')
  await page.locator('#theme').click()
  await expect(page.locator('.tail')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.chapter:visible')).toHaveCount(4)
  await expect(page.locator('.life')).not.toBeInViewport()
  await page.screenshot({ path: info.outputPath('mobile.png') })
})

test('about first screen and Beijing sky across the day', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date('2026-06-01T06:00:00+08:00'))
  await page.goto('about/')
  for (const [width, height] of [
    [320, 720],
    [390, 844],
    [768, 1024],
    [1920, 1200],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('.life')).not.toBeInViewport()
    expect((await page.locator('.bio').boundingBox())!.height).toBeGreaterThanOrEqual(height)
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('.clouds').first()).toHaveCSS('animation-iteration-count', 'infinite')
  for (const [hour, period] of [
    ['06', 'dawn'],
    ['12', 'day'],
    ['18', 'sunset'],
    ['23', 'night'],
  ]) {
    await page.clock.setFixedTime(new Date(`2026-06-01T${hour}:00:00+08:00`))
    await expect(page.locator('.desk')).toHaveAttribute('data-period', period)
    await page
      .locator('.desk')
      .screenshot({ path: info.outputPath(period + '.png'), animations: 'disabled' })
  }
})

test('about articles combine topic and keyword, clear and open', async ({ page }) => {
  await page.goto('about/#articles')
  const rows = page.locator('#articles .entry:visible')
  const total = (await (await page.request.get('library.json')).json()).length
  const topic = page.getByLabel('文章主题')
  const search = page.getByRole('searchbox', { name: '搜索文章' })
  await search.fill('思政')
  await expect(rows).toHaveCount(1)
  await topic.selectOption('AI')
  await expect(rows).toHaveCount(0)
  await page.getByRole('button', { name: '查看全部文章' }).click()
  await expect(rows).toHaveCount(total)
  await search.fill('怎么验证成果')
  await expect(rows).toHaveCount(1)
  await rows.getByRole('button', { name: '同主题文章' }).click()
  await expect(topic).toHaveValue('AI')
  await expect(search).toHaveValue('')
  await expect(rows).toHaveCount(2)
  await rows.first().getByText('阅读全文', { exact: false }).click()
  await expect(page).toHaveURL(/\/read\/agent-/)
})
