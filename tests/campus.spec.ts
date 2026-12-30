import { test, expect, type Page } from '@playwright/test'
import maps from '../content/campus/maps.json' with { type: 'json' }
import places from '../content/campus/places.json' with { type: 'json' }

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

async function checkPosition(page: Page, id: string) {
  const marker = page.locator('.maps .marker:visible')
  await expect(page.locator('.place-index [aria-current=location]')).toHaveAttribute('href', '#' + id)
  await expect(marker).toBeInViewport({ ratio: 1 })
  await expect(page.locator('.selection:visible')).toBeInViewport({ ratio: 1 })
  // 检查浏览器最终滚动位置，避免原生片段定位把标记或地点名顶到固定导航下面。
  await expect.poll(async () => {
    const header = (await page.locator('header').boundingBox())!
    const box = (await page.locator('.selection:visible').boundingBox())!
    return box.y - header.y - header.height
  }).toBeGreaterThanOrEqual(0)
}

test('全站搜索离线定位取件点，只加载对应原图并允许重新定位', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/maps/')) requests.push(request.url().split('/').pop()!)
  })
  await page.route('**/pagefind/**', (route) => route.abort())
  await page.goto('faq/')
  await page.keyboard.press('k')
  await page.locator('dialog input').fill('顺丰')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/campus\/#services-sf$/)
  await checkPosition(page, 'services-sf')
  await page.locator('.services img').evaluate((img: HTMLImageElement) => img.decode())
  expect(requests).toEqual(['services.jpg'])
  await page.locator('.services [data-zoom=reset]').click()
  await expect(page.locator('.services [data-zoom=reset]')).toHaveText('100%')
  await page.locator('.services .recenter').click()
  await expect(page.locator('.services [data-zoom=reset]')).not.toHaveText('100%')
  await page.getByRole('link', { name: '清除地点标记' }).click()
  await expect(page).toHaveURL(/#services$/)
  await expect(page.locator('.selection:visible')).toHaveCount(0)
  await page.goBack()
  await checkPosition(page, 'services-sf')
})

test('短屏检索、同页换图、历史导航和转屏后标记均可见', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('campus/')
  const input = page.getByLabel('查找校园地点')
  await input.fill('没有此地点')
  await expect(page.locator('.place-index [role=status]')).toContainText('没有匹配')
  await page.getByRole('button', { name: '清空搜索' }).click()
  await expect(input).toBeFocused()
  await input.fill('新 1 号')
  await expect(page.locator('.place-index a:visible')).toHaveCount(1)
  await input.press('Enter')
  await expect(page.locator('.arrival .viewport')).toBeFocused()
  await checkPosition(page, 'arrival-new-dorm-1')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.setViewportSize({ width: 1280, height: 760 })
  await expect(page.locator('.maps .marker:visible')).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('k')
  await page.locator('dialog input').fill('东门')
  await page.keyboard.press('Enter')
  await checkPosition(page, 'campus-east')
  await page.goBack()
  await checkPosition(page, 'arrival-new-dorm-1')
  await page.goForward()
  await checkPosition(page, 'campus-east')
})

test('原图宽高与坐标系一致，地图边缘的报到入口深链接可直接使用', async ({ page }) => {
  await page.goto('campus/#arrival-gate')
  await checkPosition(page, 'arrival-gate')
  for (const map of maps) {
    await page.getByRole('radio', { name: map.title }).check()
    const panel = page.locator('.maps .' + map.id)
    const size = await panel.locator('img').evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    })
    expect(size).toEqual(map.sideways ? [map.height, map.width] : [map.width, map.height])
    const count = places.filter((group) => group.map === map.id).flatMap((group) => group.items).length
    await expect(page.locator('.place-index a:visible')).toHaveCount(count)
  }
})

test('禁用脚本时三张地图、取件地址和静态锚点仍然可用', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  await page.goto('campus/#services-sf')
  await expect(page.locator('.maps img:visible')).toHaveCount(3)
  await expect(page.locator('#services-sf')).toBeInViewport()
  await expect(page.locator('.place-index a[href="#services-sf"]')).toContainText('新 19 号宿舍楼东侧')
  await page.close()
})
