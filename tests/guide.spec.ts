import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('手机答疑可以展开、收起和重复跳转到同一答案', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('faq/#driving')
  const answer = page.locator('#driving')
  await expect(answer.locator('p')).toBeInViewport()
  await page.getByRole('button', { name: '全部展开' }).click()
  await expect(page.locator('.questions details:not([open])')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.locator('#dorm summary').click()
  await page.getByRole('button', { name: '全部展开' }).click()
  await page.getByRole('button', { name: '全部收起' }).click()
  await expect(page.locator('.questions details[open]')).toHaveCount(0)
  await page.keyboard.press('k')
  await page.locator('dialog input').fill('家人开车')
  await page.locator('dialog a').click()
  await expect(answer.locator('p')).toBeInViewport()
  await answer.getByRole('link', { name: /查看车辆路线/ }).click()
  await expect(page).toHaveURL(/campus\/#arrival-gate$/)
})

test('复制链接只含选中的问题或地点，短屏定位后缩放操作可见', async ({ page }) => {
  // 拦截写入，不读取或修改运行测试者的系统剪贴板。
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async (value: string) => { document.body.dataset.link = value },
    } })
  })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('faq/?from=test#registration')
  await page.locator('#driving summary').click()
  await page.locator('#driving').getByRole('button', { name: '复制问题链接' }).click()
  await expect(page.locator('#driving [role=status]')).toHaveText('链接已复制')
  const url = new URL(page.url())
  url.search = ''
  url.hash = 'driving'
  await expect(page.locator('body')).toHaveAttribute('data-link', url.href)
  await page.goto('campus/?from=test#arrival-gate')
  await expect(page.locator('.arrival .map-actions')).toBeInViewport({ ratio: 1 })
  await expect(page.locator('.arrival .selection')).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: '复制地点链接' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-link', page.url().replace('?from=test', ''))
  await page.locator('.place-index a[href="#arrival-reception"]').click()
  await page.getByRole('button', { name: '复制地点链接' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-link', /campus\/#arrival-reception$/)
})

test('剪贴板被禁用时能选中链接，并通过 Esc 回到复制按钮', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.goto('campus/#services-sf')
  const share = page.getByRole('button', { name: '复制地点链接' })
  await share.click()
  const field = page.getByRole('textbox', { name: '手动复制链接' })
  await expect(field).toHaveValue(page.url())
  await expect(field).toBeFocused()
  await expect(field).toBeInViewport({ ratio: 1 })
  expect(await field.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd])).toEqual([0, page.url().length])
  await field.press('Escape')
  await expect(field).toBeHidden()
  await expect(share).toBeFocused()
})

test('无脚本仍可展开答疑并顺着原生链接查看地图', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  await page.goto('faq/')
  await page.locator('#registration summary').click()
  await expect(page.locator('#registration p')).toBeVisible()
  await expect(page.locator('.faq button:visible')).toHaveCount(0)
  await page.locator('#registration a').click()
  await expect(page.locator('#arrival-reception')).toBeInViewport()
  await page.close()
})
