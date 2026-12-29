import { test, expect } from '@playwright/test'

test.use({ baseURL: async ({}, use) => use(process.env.PREVIEW_URL!) })

// 逐段检查，防止某处重复放了两段图解，掩盖另一个小节完全缺图的情况。
const courses = [
  ['structure-linear', 20, true],
  ['structure-trees', 19, true],
  ['database-model', 14, true],
  ['database-sql', 19, true],
  ['network-review', 46, true],
  ['network-exercises', 25, true],
  ['discrete-review', 34, true],
  ['final-review', 28, false],
  ['agent-practice', 10, false],
  ['agent-ambition', 13, false],
] as const

for (const [id, count, science] of courses) {
  test(id + ' 每节均有可回放图解，理科练习能独立判分', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({ width: 320, height: 748 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('read/' + id + '/')
    // 速记稿和完整版来自同一份讲义，校验下载链接对应本站的实际 PDF。
    if (science || id === 'final-review') {
      const link = page.locator('a[href$="/' + id + '.notes.pdf"]')
      await expect(link).toHaveText(/一页速记/)
      const file = await page.request.get(await link.evaluate((a: HTMLAnchorElement) => a.href))
      expect(file.ok()).toBeTruthy()
      expect(file.headers()['content-type']).toContain('application/pdf')
    }
    const book = page.locator('a[href$="/' + id + '.drills.pdf"]')
    await expect(book).toHaveCount(science ? 1 : 0)
    if (science) {
      const pdf = await page.request.get(await book.evaluate((a: HTMLAnchorElement) => a.href))
      expect(pdf.ok()).toBeTruthy()
      expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
    }
    const mode = page.locator('#mode')
    await expect(page.locator('.body section [data-lesson]').first()).toBeAttached()
    if ((await mode.textContent()) === '连续阅读') await mode.click()
    await expect(page.locator('.body section[hidden]')).toHaveCount(0)
    const inventory = await page.locator('.body').evaluate((body, withQuiz) => {
      const faults: string[] = []
      const ids = new Set<string>()
      for (const section of body.querySelectorAll('section')) {
        const chapter = section.querySelector('h2')!
        // 单独的自测卷和答案页按题号排版，无教学小节。
        if (['quiz', 'answers'].includes(chapter.id)) continue
        const headings = [...section.querySelectorAll('h3')]
        for (const heading of headings.length ? headings : [chapter]) {
          let diagrams = 0, quizzes = 0
          for (let p = heading.nextElementSibling; p && p.tagName !== 'H3'; p = p.nextElementSibling) {
            if (p.matches('[data-lesson]')) diagrams++
            if (p.matches('.practice')) quizzes++
          }
          if (diagrams !== 1 || quizzes !== Number(withQuiz))
            faults.push(heading.textContent + ' 图解 ' + diagrams + ' 练习 ' + quizzes)
        }
      }
      // 逐帧正放再回到开头，同时核对讲解、进度条和窄屏宽度。
      for (const figure of body.querySelectorAll<HTMLElement>('[data-lesson]')) {
        const name = figure.dataset.lesson!
        if (ids.has(name)) faults.push(name + ' 重复标识')
        ids.add(name)
        const input = figure.querySelector<HTMLInputElement>('.timeline')!
        const note = figure.querySelector('.note')!
        const first = note.textContent
        const last = Number(input.max)
        if (!first || last < 1 || !Number.isInteger(last)) faults.push(name + ' 缺少讲解')
        for (let i = 1; i <= last + 1; i++) {
          const step = i > last ? 0 : i
          input.value = String(step)
          input.dispatchEvent(new Event('input'))
          if (!note.textContent || figure.querySelector('small')!.textContent !== (step + 1) + ' / ' + (last + 1))
            faults.push(name + ' 播放到第 ' + step + ' 步时进度异常')
        }
        if (note.textContent !== first) faults.push(name + ' 未能回到开头')
        const transcript = figure.querySelector<HTMLDetailsElement>('.transcript')!
        if (transcript.querySelectorAll('li').length !== last + 1)
          faults.push(name + ' 文字版与步骤数不一致')
        transcript.open = true
        if (figure.scrollWidth > figure.clientWidth + 1) faults.push(name + ' 图解超宽')
      }
      // 逐一选中每个选项，应且仅应有一次判为正确，所有选项均有解析。
      const exercises = body.querySelectorAll<HTMLElement>('.practice')
      for (const box of exercises) {
        const options = box.querySelectorAll<HTMLInputElement>('input[type=radio]')
        const output = box.querySelector('output')!
        let hits = 0
        for (const option of options) {
          option.click()
          const correct = output.value.startsWith('答对了。')
          if (correct) hits++
          if (box.dataset.result !== (correct ? 'correct' : 'retry')) faults.push(option.name + ' 反馈状态异常')
          if (!/^(答对了。|再试一次。).+/.test(output.value)) faults.push(option.name + ' 缺少解析')
        }
        if (options.length < 2 || hits !== 1) faults.push(box.textContent!.slice(0, 32) + ' 判分异常')
      }
      if (document.documentElement.scrollWidth > window.innerWidth) {
        const outside = [...document.querySelectorAll('*')]
          .filter(el => el.getBoundingClientRect().right > window.innerWidth + 0.5)
          .filter(el => !el.closest('table, pre, .toc'))
          .map(el => el.tagName + '.' + el.getAttribute('class') + ' ' +
            Math.round(el.getBoundingClientRect().right) + ' ' + el.textContent?.slice(0, 15))
        faults.push('页面宽 ' + document.documentElement.scrollWidth + '，超出屏幕 ' + outside.slice(0, 4).join('、'))
      }
      return { issues: faults, lessons: ids.size, quizzes: exercises.length }
    }, science)
    expect(errors).toEqual([])
    expect(inventory.issues).toEqual([])
    expect(inventory.lessons).toBeGreaterThanOrEqual(count)
    expect(inventory.quizzes).toBe(science ? inventory.lessons : 0)
  })
}
