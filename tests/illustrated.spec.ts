import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('illustrated pages fill the viewport with distinct homepage typography', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 844 })
    let reference
    for (const path of ['about/', './', 'contact/']) {
      await page.goto(path)
      const hero = page.locator('.hero')
      expect((await hero.boundingBox())!.height).toBeGreaterThanOrEqual(844)
      if (path === './') {
        const frame = (await hero.locator('.panorama').boundingBox())!
        expect(frame.width).toBeCloseTo(width > 760 ? width * 0.75 : width, 0)
        const art = (await hero.locator('.landscape').boundingBox())!
        expect(art.x + art.width).toBeCloseTo(width, 0)
        expect(art.y + art.height).toBeCloseTo((await hero.boundingBox())!.height, 0)
        await expect(hero.locator('.landscape')).toHaveCSS('overflow', 'visible')
      }
      const type = await hero.locator('h1, p').evaluateAll(nodes => nodes.map(node => {
        const style = getComputedStyle(node)
        return [style.fontFamily, style.fontSize, style.fontWeight, style.color]
      }))
      if (path === './') {
        await expect(hero.locator('p')).toHaveCSS('writing-mode', 'vertical-rl')
        await expect(hero.locator('h1')).toHaveCSS('font-weight', '300')
        await expect(page.locator('nav')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
        await expect(hero.locator('img')).toHaveJSProperty('naturalWidth', 1672)
        expect(parseFloat(type[1][1])).toBeGreaterThan(parseFloat(reference![0][1]))
      } else {
        reference ??= type
        expect(type).toEqual(reference)
      }
      await page.screenshot({ path: info.outputPath((path === './' ? 'home' : path.slice(0, -1)) + width + '.png') })
    }
  }
})

test('course buttons animate and update the selected preview', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const group = page.getByRole('group', { name: '选择课程' })
  const database = group.getByRole('button', { name: '数据库' })
  await database.hover()
  await expect(database).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -2)')
  await database.click()
  await expect(database).toHaveAttribute('aria-pressed', 'true')
  await expect(group.getByRole('button', { pressed: true })).toHaveCount(1)
  await expect(page.locator('.course:visible h3')).toHaveText('数据库')
  await page.locator('.study').screenshot({ path: info.outputPath('courses.png') })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await database.hover()
  await expect(database).toHaveCSS('transform', 'none')
})
