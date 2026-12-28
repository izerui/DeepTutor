import { expect, test, type Locator, type Page } from '@playwright/test'

// Checks that only show once pages have content. Run against a stage filled by
// scripts/learning_e2e/showcase.mjs:
//   KEEP=1 FP=3020 SCENARIO="$PWD/scripts/learning_e2e/showcase.mjs" bash scripts/learning_e2e/run.sh
//   E2E_ADMIN_USERNAME=learner E2E_ADMIN_PASSWORD=... npx playwright test tests/e2e/showcase-content.audit.ts
test.skip(!process.env.E2E_ADMIN_USERNAME || !process.env.E2E_ADMIN_PASSWORD, 'Needs the showcase stage login')

const BASE_URL = process.env.WEB_BASE_URL || 'http://127.0.0.1:3020'

// The dev server restarts itself when it nears its memory ceiling
// (web/scripts/dev.mjs); a navigation in flight then never finishes. Waiting
// longer does not help, so give each try a minute and open the page again.
async function open(page: Page, path: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(`${BASE_URL}${path}`, { waitUntil: 'load', timeout: 60_000 })
      // While it restarts, the browser shows its own connection-refused page.
      if (page.url().startsWith('chrome-error://')) throw new Error(`${path}: the dev server refused the connection`)
      break
    } catch (error) {
      if (attempt >= 3) throw error
      await page.waitForTimeout(5_000)
    }
  }
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
}

// A page whose scripts failed to load while the dev server restarted never
// shows what we wait for: wait a minute, then open the page again once.
async function shown(page: Page, path: string, target: Locator) {
  try {
    await target.waitFor({ timeout: 60_000 })
  } catch {
    await open(page, path)
    await target.waitFor({ timeout: 60_000 })
  }
}

test('pages with content keep the prototype layout', async ({ browser }) => {
  test.setTimeout(600_000)
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const login = await context.request.post(`${BASE_URL}/api/auth/login`, {
    data: { username: process.env.E2E_ADMIN_USERNAME, password: process.env.E2E_ADMIN_PASSWORD },
  })
  expect(login.ok()).toBe(true)
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)

  await test.step('market filters stay inside their panel', async () => {
    await open(page, '/market')
    const toggle = page.getByRole('button', { name: /^(筛选条件|Filters)/ })
    await shown(page, '/market', toggle)
    await toggle.click()
    const aside = page.getByTestId('facet-sidebar')
    await aside.waitFor()
    const overflow = await aside.evaluate(el => {
      const edge = el.getBoundingClientRect().right
      return [...el.querySelectorAll('.dt-facet-chip')]
        .filter(chip => chip.getBoundingClientRect().right > edge + 0.5)
        .map(chip => chip.textContent)
    })
    expect.soft(overflow).toEqual([])
  })

  // Every list page: the table, and the chosen row's detail beside it.
  const row = (testId: string, text: string) => page.getByTestId(testId).filter({ hasText: text }).first()
  const detail = page.locator('aside.dt-detail')

  await test.step('a market row shows its introduction, joins in place, then continues', async () => {
    const course = row('market-row', '概率论基础')
    await expect.soft(course).toContainText('从抽球到贝叶斯公式')
    await course.click()
    await expect.soft(detail).toContainText(/简介|Introduction/)
    // The showcase learner has not joined this course; leave it again afterwards.
    const joined = page.waitForResponse(response => response.request().method() === 'POST' && response.url().includes('/join'))
    await detail.getByRole('button', { name: /^(加入学习|Join)/ }).click()
    const path = new URL((await joined).url()).pathname
    await expect.soft(detail.getByRole('link', { name: /继续学习|Continue/ })).toBeVisible()
    expect.soft((await page.context().request.delete(`${BASE_URL}${path}`)).ok()).toBe(true)
  })

  await test.step('tables and tags keep the prototype corners', async () => {
    await open(page, '/market')
    const tag = row('market-row', '导数入门十分钟').getByText(/^(已加入|You joined)$/)
    await shown(page, '/market', tag)
    expect.soft(await tag.evaluate(el => getComputedStyle(el).borderTopLeftRadius)).toBe('6px')
    expect.soft(await page.locator('.dt-table-box').first().evaluate(el => getComputedStyle(el).borderTopLeftRadius)).toBe('12px')
  })

  await test.step('pages of the library and of my learning are one table with one detail', async () => {
    for (const [path, testId, title] of [
      ['/co-writer', 'page-row', '导数的几何意义'],
      ['/courses', 'subject-row', '高等数学'],
      ['/tasks', 'learner-course', '导数入门十分钟'],
      ['/learning/books', 'book-row', '线性代数'],
      ['/learning', 'learning-row', '极限与连续'],
    ] as const) {
      await open(page, path)
      const line = row(testId, title)
      await shown(page, path, line)
      await line.click()
      await expect.soft(detail.getByRole('heading', { level: 2 })).toContainText(title)
      // The detail is the 344px column of the prototype, inside the window.
      expect.soft(await detail.evaluate(el => [el.getBoundingClientRect().width, el.getBoundingClientRect().right - window.innerWidth])).toEqual([344, 0])
    }
  })

  await test.step("one's own path shows its points, its report and an update", async () => {
    await open(page, '/learning/mastery')
    const path = row('mastery-row', '极限与连续')
    await shown(page, '/learning/mastery', path)
    await expect.soft(path).toContainText('2 / 5')
    await expect.soft(detail).toContainText('两个重要极限')
    const report = detail.getByRole('link', { name: /^(学习报告|Learning report)$/ })
    await expect(report).toBeVisible({ timeout: 30_000 })
    expect.soft(await report.getAttribute('href')).toMatch(/\/reports\?kind=mastery_path&id=/)
    await detail.getByRole('button', { name: /^(发布更新|Publish update)$/ }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  await test.step('the reader lists its marks with both tabs readable', async () => {
    const list = await page.context().request.get(`${BASE_URL}/api/reading/workspaces`)
    const workspaces = (await list.json()).workspaces ?? (await list.json())
    const id = (Array.isArray(workspaces) ? workspaces : [])[0]?.workspace_id
    expect.soft(id).toBeTruthy()
    await open(page, `/learning/reading/${id}`)
    const tabs = page.getByRole('tablist', { name: /已保存的阅读标记|Saved reading marks/ })
    await shown(page, `/learning/reading/${id}`, tabs)
    const cut = await tabs.getByRole('tab').evaluateAll(items =>
      // The shared segmented tabs hold the label directly; older tabs wrapped it in a span.
      items.map(tab => (tab.querySelector('span:last-child') ?? tab) as HTMLElement).filter(label => label.scrollWidth > label.clientWidth).map(label => label.textContent))
    expect.soft(cut).toEqual([])
    await expect.soft(page.getByText('ε-N 定义的关键：ε 任意给定')).toBeVisible()
  })

  await test.step('a mistake is answered again beside the list', async () => {
    await open(page, '/learning/practice?tab=mistakes')
    const mistake = page.getByTestId('question-row').first()
    await shown(page, '/learning/practice?tab=mistakes', mistake)
    const stem = ((await mistake.getByTestId('question-stem').innerText()) || '').trim().slice(0, 12)
    await mistake.click()
    await expect.soft(detail).toContainText(stem)
    // How many times it went wrong (answered wrong once in the showcase).
    await expect.soft(detail).toContainText(/错 1 次|Wrong 1 time/)
    await detail.getByRole('button', { name: /^(现在做一遍|Do it once now)$/ }).click()
    await expect(detail.getByRole('radio').first()).toBeVisible({ timeout: 30_000 })
  })

  await test.step('a joined practice set lists its attempts, and answers beside an answer card', async () => {
    await open(page, '/practice-sets?tab=joined')
    const history = detail.getByRole('button', { name: /^(作答记录|Answer history)$/ })
    await shown(page, '/practice-sets?tab=joined', history)
    await history.click()
    const dialog = page.getByRole('dialog', { name: /^(作答记录|Answer history)$/ })
    await expect(dialog.getByTestId('attempt-row').first()).toContainText(/第 1 次|Attempt 1/, { timeout: 30_000 })
    await expect.soft(dialog.getByTestId('attempt-row').first()).toContainText(/\d+ \/ \d+/)
    await dialog.getByRole('button', { name: /^(关闭|Close)$/ }).last().click()
    await expect(dialog).toBeHidden()
    await detail.getByRole('button', { name: /^(再做一次|Answer again)$/ }).click()
    await page.getByRole('button', { name: /^(再做一次|Answer again)$/ }).first().click()
    const key = page.getByRole('button', { name: /^(问题 1, 尚未作答|Question 1, Not answered yet)/ })
    await expect(key).toBeVisible({ timeout: 30_000 })
    await page.keyboard.press('1')
    await expect.soft(page.getByRole('button', { name: /^(问题 1, 已答|Question 1, Answered)/ })).toBeVisible()
    await expect.soft(page.getByRole('timer')).toBeVisible()
  })

  await test.step('an author adds existing lessons from a dialog', async () => {
    // The showcase author made three courses of one lesson each.
    const author = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const signIn = await author.request.post(`${BASE_URL}/api/auth/login`, {
      data: { username: 'wang', password: process.env.E2E_ADMIN_PASSWORD },
    })
    expect(signIn.ok()).toBe(true)
    const { courses } = await (await author.request.get(`${BASE_URL}/api/tasks/courses/mine`)).json()
    const authorPage = await author.newPage()
    const path = `/mine?edit=${encodeURIComponent(courses[0].id)}`
    await open(authorPage, path)
    const button = authorPage.getByRole('button', { name: /^(添加已有课时|Add an existing lesson)$/ })
    await shown(authorPage, path, button)
    await button.click()
    const dialog = authorPage.getByRole('dialog', { name: /^(添加已有课时|Add an existing lesson)$/ })
    await expect(dialog.getByRole('checkbox').first()).toBeVisible({ timeout: 30_000 })
    expect.soft(await dialog.getByRole('checkbox', { disabled: true }).count()).toBe(1)
    expect.soft(await dialog.getByRole('checkbox', { disabled: false }).count()).toBeGreaterThanOrEqual(2)
    const add = dialog.getByRole('button', { name: /^(加入课程|Add to course)$/ })
    await expect.soft(add).toBeDisabled()
    await dialog.getByRole('checkbox', { disabled: false }).first().check()
    await expect.soft(add).toBeEnabled()
    // Leave the showcase as it was.
    await dialog.getByRole('button', { name: /^(取消|Cancel)$/ }).click()
    await expect(dialog).toBeHidden()
    await author.close()
  })

  await test.step("one's own practice sets open the editor", async () => {
    await open(page, '/practice-sets?tab=mine')
    const set = row('my-set-row', '极限计算专项')
    await shown(page, '/practice-sets?tab=mine', set)
    await set.click()
    await expect.soft(detail).toContainText(/还没发布|Not published yet/)
    await detail.getByRole('button', { name: /^(编辑|Edit)$/ }).click()
    const back = page.getByRole('button', { name: /^(返回我出的练习|Back to my practice sets)$/ })
    await expect(back).toBeVisible({ timeout: 30_000 })
    await back.click()
    await expect(page.getByTestId('my-set-row').first()).toBeVisible()
  })

  await test.step('a book animation plays like the prototype book-read.html', async () => {
    await open(page, '/learning/books')
    // A fresh stage has no reading yet, so open the finished book from its row.
    await row('book-row', '线性代数').click()
    await detail.getByRole('button', { name: /继续|开始|Continue|Start|Read/ }).first().click()
    const video = page.locator('video').first()
    // The clip sits on the first chapter (made with ffmpeg by showcase_books.py).
    if (!(await video.isVisible({ timeout: 30_000 }).catch(() => false))) {
      await page.getByText('向量与线性组合', { exact: true }).first().click()
    }
    await video.waitFor({ timeout: 30_000 })
    // The browser may hold off loading a video that is off screen.
    await video.scrollIntoViewIfNeeded()
    await expect.poll(() => video.evaluate(el => (el as HTMLVideoElement).readyState), { timeout: 30_000 }).toBeGreaterThan(0)
    const look = await video.evaluate(el => ({
      radius: getComputedStyle(el.parentElement!).borderTopLeftRadius,
      card: getComputedStyle(el.closest('figure')!).borderTopWidth,
      points: el.closest('figure')!.querySelectorAll('li').length,
    }))
    expect.soft(look).toEqual({ radius: '12px', card: '0px', points: 3 })
  })

  await test.step('the page tutor sits beside a book page on a desktop', async () => {
    // Prototype book-read.html: contents, text and tutor side by side.
    const tutor = page.getByPlaceholder(/Ask about this page|询问本页/)
    await expect.soft(tutor).toBeVisible({ timeout: 30_000 })
  })

  await test.step('the book footer keeps its parts apart on a phone', async () => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.reload()
    const footer = page.locator('footer').filter({ hasText: /上一章|下一章|Previous chapter|Next chapter/ }).last()
    await footer.waitFor({ timeout: 30_000 })
    // Every text in the footer (chapter names, labels, progress) sits clear of the others.
    const overlaps = await footer.evaluate(el => {
      const texts = [...el.querySelectorAll('span, p')].filter(node =>
        node.children.length === 0 && node.textContent?.trim() && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden' && !node.closest('.sr-only'))
      const hits: string[] = []
      texts.forEach((a, i) => texts.slice(i + 1).forEach(b => {
        const box = (n: Element) => { const g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect() }
        const r = box(a), q = box(b)
        if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) hits.push(`${a.textContent} / ${b.textContent}`)
      }))
      return hits
    })
    expect.soft(overlaps).toEqual([])
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  await test.step('a new chat on a phone shows its greeting below the chat bar', async () => {
    // A short phone (375×640): the greeting is picked at random, the longest wraps to three lines.
    await page.setViewportSize({ width: 375, height: 640 })
    await open(page, '/chat')
    const greeting = page.getByRole('heading', { level: 1 })
    await shown(page, '/chat', greeting)
    // The closed conversation drawer also says "New chat"; measure the visible bar title.
    const title = page.getByText(/^(新对话|New chat)$/).locator('visible=true').first()
    const [heading, bar] = [await greeting.boundingBox(), await title.boundingBox()]
    // The greeting starts below the bar's title instead of running up under it.
    expect.soft(heading && bar && heading.y >= bar.y + bar.height).toBe(true)
    // …and ends above the composer instead of running down under it.
    const composer = await page.getByPlaceholder(/今天我能帮您什么|How can I help you today/).boundingBox()
    expect.soft(heading && composer && heading.y + heading.height <= composer.y).toBe(true)
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  await test.step('engines and outside sources are listed with how each one stands', async () => {
    await open(page, '/knowledge-bases')
    const engines = page.getByRole('tab', { name: /检索引擎和外部来源|Engines and outside sources|engines/i })
    await shown(page, '/knowledge-bases', engines)
    await engines.click()
    const engine = page.getByTestId('engine-row').first()
    await engine.click()
    await expect.soft(detail.getByRole('heading', { level: 2 })).toBeVisible()
  })

  await context.close()
})
