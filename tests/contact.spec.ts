import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('contact channels, illustrated topics and mobile layout', async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('contact/')
  await page.getByRole('button', { name: '跟黑猫邮递员打招呼' }).click()
  for (const [name, value] of [['QQ', '3222718522'], ['邮箱', 'oweo0@qq.com']]) {
    await page.getByRole('button', { name: '复制' + name }).click()
    await expect(page.getByRole('status')).toContainText('已复制 ' + value)
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(value)
  }
  for (const [label, subject] of [
    ['随便聊聊', '你好，MetalSO'],
    ['纠正校园信息', '校园信息纠正'],
    ['分享课程资料', '课程资料分享'],
    ['反馈网站问题', '网站问题反馈'],
  ]) {
    const button = page.getByRole('button', { name: label })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('link', { name: '打开邮件应用' })).toHaveAttribute(
      'href', 'mailto:oweo0@qq.com?subject=' + encodeURIComponent(subject))
  }
  await expect(page.getByRole('link', { name: '公开提交 Issue' })).toHaveAttribute(
    'href', 'https://github.com/MetalSO/HHSTU-INF/issues/new')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('contact/')
  for (const width of [1366, 801, 320]) {
    await page.setViewportSize({width, height: 850})
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (width === 320) await page.locator('#theme').click()
    await page.screenshot({ path: info.outputPath(width + '.png'), fullPage: true })
  }
})
