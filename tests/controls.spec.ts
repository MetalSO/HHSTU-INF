import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('map choices and navigation animate without changing the selection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('campus/')
  const choices = page.locator('.choices label')
  await expect(choices).toHaveCount(3)
  for (const item of await page.locator('.choices label, .tabs a').all()) {
    await item.hover()
    await expect(item).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -2)')
    if (await item.evaluate((el) => el.matches('.tabs a'))) {
      await expect.poll(() => item.evaluate((el) =>
        parseFloat(getComputedStyle(el, '::after').width) / el.getBoundingClientRect().width
      )).toBeCloseTo(1)
    }
    await page.mouse.move(0, 0)
    await expect(item).toHaveCSS('transform', 'none')
  }
  await expect(page.getByRole('radio', { name: '校园地图' })).toBeChecked()
  await expect(page.locator('.tabs .active')).toHaveText('校园导航')
})

test('buttons lift on hover, settle on exit and respect reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('resources/')
  for (const button of [page.locator('.categories .btn').first(), page.locator('#theme')]) {
    await button.hover()
    await expect(button).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -2)')
    await expect(button).not.toHaveCSS('box-shadow', 'none')
    await page.mouse.move(0, 0)
    await expect(button).toHaveCSS('transform', 'none')
    await expect(button).toHaveCSS('box-shadow', 'none')
  }
  await page.goto('campus/')
  const disabled = page.getByRole('button', { name: '缩小', exact: true })
  await expect(disabled).toBeDisabled()
  await disabled.hover()
  await expect(disabled).toHaveCSS('transform', 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#theme').hover()
  await expect(page.locator('#theme')).toHaveCSS('transform', 'none')
})

test('card motion follows hover and search stays accessible with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('resources/')
  await page.locator('.subject').first().click()
  const card = page.locator('.card:visible').first()
  const cover = card.locator('.cover svg')
  await card.hover()
  await expect(cover).not.toHaveCSS('transform', 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(cover).toHaveCSS('transform', 'none')
  await expect(card.locator('.read-action')).toHaveCSS('transform', 'none')
  await page.getByRole('button', { name: '搜索文章' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveCSS('animation-name', 'none')
  await expect(dialog.getByRole('searchbox')).toBeFocused()
})

test('search opens and closes by keyboard and returns focus to its trigger', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./')
  const trigger = page.getByRole('button', { name: '搜索文章' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('searchbox')).toBeFocused()
  await page.keyboard.press('Tab')
  const close = dialog.getByRole('button', { name: '关闭' })
  await expect(close).toBeFocused()
  await expect(close).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Space')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('reading spacing exposes the restored toggle state', async ({ page }) => {
  await page.goto('read/final-review/')
  const spacing = page.getByRole('button', { name: '行距' })
  await expect(spacing).toHaveAttribute('aria-pressed', 'false')
  await spacing.click()
  await page.reload()
  await expect(spacing).toHaveAttribute('aria-pressed', 'true')
  await spacing.click()
  await expect(spacing).toHaveAttribute('aria-pressed', 'false')
})

test('actions keep native semantics and accessible names across pages', async ({ page }) => {
  for (const path of ['./', 'resources/', 'campus/', 'read/final-review/', 'contact/', 'about/']) {
    await page.goto(path)
    await expect(page.locator('button:not([type="button"], form button[type="submit"]), a.btn:not([href])')).toHaveCount(0)
    for (const control of await page.locator('.btn:visible').all()) {
      await expect(control).toHaveAccessibleName(/\S/)
    }
  }
})

test('press cancellation, campus illustration and reduced motion', async ({page}) => {
  await page.emulateMedia({ reducedMotion:'no-preference' })
  await page.goto('./')
  const button = page.locator('#theme')
  await button.hover()
  await page.mouse.down()
  await expect(button).toHaveCSS('opacity','0.78')
  await page.mouse.move(10,10)
  await page.mouse.up()
  await expect(button).toHaveCSS('transform','none')
  await expect(button).toHaveAttribute('aria-pressed','false')
  await expect(page.locator('.halo')).toHaveClass(/lit/)
  expect(await page.locator('.halo').evaluate(el=>getComputedStyle(el,'::before').content)).toBe('none')
  const panorama = page.locator('.landscape')
  await panorama.scrollIntoViewIfNeeded()
  await expect(panorama).toHaveCSS('animation-name','daylight')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(panorama).toHaveCSS('animation-name','none')
  await expect(page.locator('.halo')).toBeHidden()
})

test('home search, course previews and campus artwork work with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  const trigger = page.getByRole('button', { name: '搜索地点、课程、学习资料' })
  await trigger.click()
  const input = page.getByRole('dialog').getByRole('searchbox')
  await input.fill('顺丰')
  await expect(page.locator('dialog a').first()).toContainText('顺丰')
  await input.clear()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(trigger).toBeFocused()
  await page.getByRole('button', { name: '毛概' }).click()
  await expect(page.locator('.course:visible h3')).toHaveText('毛概')
  await expect(page.locator('.course:visible a[download]')).toHaveCount(2)
  await page.getByRole('button', { name: 'AI', exact: true }).click()
  await expect(page.locator('.course:visible h3')).toHaveText('AI')
  await page.locator('footer .back').click()
  await expect(trigger).toBeInViewport()
  await page.locator('.plate').click()
  await expect(page).toHaveURL(/campus\/$/)
  await expect(page.locator('.campus img').first()).toBeVisible()
})
test('home inscription, matching cat logos and latest publication shortcut', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('.stone text')).toHaveText('敢为天下先')
  const logo = page.locator('.logo img')
  const footer = page.locator('.brand img')
  await expect(footer).toHaveAttribute('src', (await logo.getAttribute('src'))!)
  await expect(footer).toHaveCSS('border-radius', '50%')
  await expect(footer).toHaveCSS('filter', 'none')
  const records = page.locator('.record')
  const latest = await records.first().getAttribute('data-date')
  await page.getByRole('button', { name: '看最新发布' }).click()
  await expect(page.locator('.dates .day[aria-pressed=true]')).toHaveAttribute('data-day', latest!)
  await expect(page.locator('.record:visible')).toHaveCount(await page.locator(`.record[data-date="${latest}"]`).count())
  await page.getByRole('button', { name: '显示全部文章' }).click()
  await expect(page.locator('.record:visible')).toHaveCount(await records.count())
})

test('shared footer links all six navigation pages and opens search', async ({ page }) => {
  await page.goto('./')
  const footer = page.getByRole('contentinfo')
  const paths = await page.locator('.tabs a').evaluateAll(links => links.map(a => a.getAttribute('href')))
  for (const path of paths) {
    await footer.locator(`section a[href="${path}"]`).click()
    await expect(page).toHaveURL(new URL(path!, page.url()).href)
    await expect(footer.locator('time')).toHaveText(/\d{2}:\d{2}:\d{2}/)
    await expect(footer.locator('section a')).toHaveCount(7)
  }
  const search = footer.getByRole('button', { name: '文章搜索' })
  await search.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(search).toBeFocused()
})
