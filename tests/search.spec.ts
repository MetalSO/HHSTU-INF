import { test, expect } from '@playwright/test'
import courses from '../content/courses.json' with { type: 'json' }

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

test('手机上空查询可进校园或课程，输入位置固定，点遮罩返回触发按钮', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./')
  const trigger = page.locator('.lookup')
  await trigger.click()
  const dialog = page.getByRole('dialog')
  const field = dialog.getByRole('searchbox')
  const top = (await field.boundingBox())!.y
  await expect(dialog.locator('.course-options a')).toHaveText(courses.map((item) => item.title))
  await expect(dialog.locator('.campus-options a')).toHaveCount(4)
  await field.fill('图书馆')
  await expect(dialog.getByRole('link').first()).toHaveAttribute('href', /campus\/#campus-library$/)
  await expect(dialog.getByRole('link').first().locator('mark').first()).toHaveText('图书馆')
  await expect(dialog.locator('section')).toHaveAttribute('aria-busy', 'false')
  expect((await field.boundingBox())!.y).toBe(top)
  await field.fill('宿舍')
  await expect(dialog.locator('section')).toHaveAttribute('aria-busy', 'false')
  expect((await field.boundingBox())!.y).toBe(top)
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await page.mouse.click(2, 2)
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await expect(field).toHaveValue('宿舍')
  await field.clear()
  await dialog.getByRole('link', { name: '数据库', exact: true }).click()
  await expect(page).toHaveURL(/resources\/database\/$/)
})

test('输入法选词不打开结果，静态匹配保留准确的版本与题号对照', async ({ page }) => {
  await page.route('**/pagefind/**', (route) => route.abort())
  await page.goto('resources/')
  await page.keyboard.press('k')
  const field = page.locator('dialog input')
  await field.fill('顺丰')
  await field.evaluate((input: HTMLInputElement) => {
    input.value = 'jiwang'
    input.dispatchEvent(new InputEvent('input', { isComposing: true }))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }))
  })
  await expect(page.locator('dialog a')).toHaveCount(0)
  await field.fill('计网速记PDF')
  await expect(page.locator('dialog a[download]')).toHaveCount(2)
  await expect(page.locator('dialog [role=alert]')).toContainText('全文索引不可用')
  await field.fill('计网判断题')
  await expect(page.locator('dialog a[href$="#net-judge"]')).toHaveCount(1)
  await field.press('Enter')
  await expect(page.locator('#net-judge')).toBeInViewport()
})

test('等待正文时按回车只打开当前查询，换词或关闭会取消待跳转的结果', async ({ page }) => {
  // 暂停模拟的全文索引，并在输入被替换后才返回旧的匹配。
  await page.route('**/pagefind/pagefind.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `export async function search() {
      await new Promise(resolve => window.finishSearch = resolve)
      return { results: [{data: async () => ({ meta: {
        title:'毛概', path:'read/final-review/', anchor:'exam', chapter:'考试要求',
        text:'原文独有词', tags:'', category:'毛概'
      }})}] }
    }`,
  }))
  await page.goto('faq/')
  const field = page.locator('dialog input')
  const begin = async () => {
    await field.fill('原文独有词')
    await field.press('Enter')
    await page.waitForFunction(() => 'finishSearch' in window)
  }
  const finish = () => page.evaluate(() => {
    const pending = window as Window & { finishSearch?: () => void }
    pending.finishSearch!()
    delete pending.finishSearch
  })
  await page.keyboard.press('k')
  await begin()
  await field.clear()
  await finish()
  await expect(page.locator('dialog .search-start')).toBeVisible()
  await begin()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toBeHidden()
  await finish()
  await expect(page).toHaveURL(/faq\/$/)
  await page.keyboard.press('k')
  await field.press('Enter')
  await page.waitForFunction(() => 'finishSearch' in window)
  await finish()
  await expect(page).toHaveURL(/final-review\/#exam$/)
})
