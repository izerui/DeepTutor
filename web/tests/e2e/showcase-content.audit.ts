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

  await test.step('market filters stay inside the filter card', async () => {
    await open(page, '/market')
    const aside = page.locator('aside').filter({ has: page.locator('.dt-facet-chip') }).first()
    await shown(page, '/market', aside)
    const overflow = await aside.evaluate(el => {
      const edge = el.getBoundingClientRect().right
      return [...el.querySelectorAll('.dt-facet-chip')]
        .filter(chip => chip.getBoundingClientRect().right > edge + 0.5)
        .map(chip => chip.textContent)
    })
    expect.soft(overflow).toEqual([])
  })

  await test.step('market cards show their introduction', async () => {
    const card = page.getByTestId('market-card').filter({ hasText: '导数入门十分钟' }).first()
    await expect.soft(card).toContainText('从定义到幂函数求导')
  })

  await test.step('a market card joins in place, then continues', async () => {
    // The showcase learner has not joined this course; leave it again afterwards.
    const card = page.locator('.dt-loading-grid [data-testid="market-card"]').filter({ hasText: '概率论基础' }).first()
    await card.getByRole('button', { name: 'Join', exact: true }).click()
    await expect.soft(card.getByRole('link', { name: 'Continue studying' })).toBeVisible()
    const href = await card.locator('a[href*="/market/item"], a[href*="kind="]').first().getAttribute('href')
    const id = new URLSearchParams(href?.split('?')[1] ?? '').get('id') ?? ''
    expect.soft(id).not.toBe('')
    const left = await page.context().request.delete(`${BASE_URL}/api/catalog/items/course/${id}/join`)
    expect.soft(left.ok()).toBe(true)
  })

  await test.step('note cards use the 12px card corner', async () => {
    await open(page, '/co-writer')
    const card = page.locator('.dt-notes-card').first()
    await shown(page, '/co-writer', card)
    expect.soft(await card.evaluate(el => getComputedStyle(el).borderTopLeftRadius)).toBe('12px')
  })

  await test.step('joined courses keep their distance from the subject cards', async () => {
    await open(page, '/courses')
    const joined = page.getByTestId('learning-courses')
    await shown(page, '/courses', joined)
    const gap = await joined.evaluate(el => {
      const next = el.nextElementSibling
      return next ? next.getBoundingClientRect().top - el.getBoundingClientRect().bottom : null
    })
    expect.soft(gap).toBeGreaterThanOrEqual(16)
  })

  await test.step('status tags use the 6px tag corner, counts and dots stay round', async () => {
    await open(page, '/market')
    const joined = page.getByTestId('market-card').getByText('You joined', { exact: true }).first()
    await shown(page, '/market', joined)
    expect.soft(await joined.evaluate(el => getComputedStyle(el).borderTopLeftRadius)).toBe('6px')
    await open(page, '/partners')
    // The running-state dot beside a partner's name is a circle, not a tag.
    const dot = page.locator('main span.rounded-full[class*="h-1.5"], main span.rounded-full[class*="size-1.5"]').first()
    if (await dot.count()) expect.soft(await dot.evaluate(el => getComputedStyle(el).borderTopLeftRadius)).not.toBe('6px')
  })

  await test.step('learning ways and subject cards use the 12px card corner', async () => {
    await open(page, '/learning')
    const way = page.locator('main button[aria-haspopup="dialog"]').filter({ hasText: 'Mastery Path' }).first()
    await shown(page, '/learning', way)
    // The shared-layout animation writes the frame's corner as a percentage of its width.
    const corners = await way.evaluate(el => [el, el.parentElement!].map(node => {
      const raw = getComputedStyle(node).borderTopLeftRadius
      const percent = raw.match(/^([\d.]+)%/)
      return percent ? `${Math.round((Number(percent[1]) / 100) * node.getBoundingClientRect().width)}px` : raw
    }))
    expect.soft(corners).toEqual(['12px', '12px'])
    const subject = page.getByTestId('subject-card').first()
    await shown(page, '/learning', subject)
    expect.soft(await subject.evaluate(el => getComputedStyle(el).borderTopLeftRadius)).toBe('12px')
    await expect.soft(subject.getByText('Recommended next')).toBeVisible()
  })

  await test.step('the mastery map shows each path as a trail of its points', async () => {
    await open(page, '/learning')
    const map = page.getByRole('region', { name: 'Mastery path map' })
    await expect.soft(map.getByText('1 topic · 2 / 5 knowledge points mastered')).toBeVisible()
    const trail = map.getByRole('list', { name: 'Knowledge points of 极限与连续' })
    expect.soft(await trail.locator('li').evaluateAll(items => items.map(li => li.getAttribute('data-state'))))
      .toEqual(['mark', 'mark', 'todo', 'todo', 'todo'])
    await expect.soft(map.getByRole('link', { name: 'Keep going' })).toBeVisible()
  })

  await test.step("the author's own published path offers its report and an update", async () => {
    await open(page, '/learning')
    const row = page.getByTestId('mastery-map-row').filter({ hasText: '极限与连续' }).first()
    await shown(page, '/learning', row)
    const report = row.getByRole('link', { name: /^(学习报告|Learning report)$/ })
    await expect(report).toBeVisible({ timeout: 30_000 })
    expect.soft(await report.getAttribute('href')).toMatch(/\/reports\?kind=mastery_path&id=/)
    await row.getByRole('button', { name: /^(发布更新|Publish update)$/ }).click()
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
    const tabs = page.getByRole('tablist', { name: 'Saved reading marks' })
    await shown(page, `/learning/reading/${id}`, tabs)
    const cut = await tabs.getByRole('tab').evaluateAll(items =>
      items.map(tab => tab.querySelector('span:last-child') as HTMLElement).filter(label => label.scrollWidth > label.clientWidth).map(label => label.textContent))
    expect.soft(cut).toEqual([])
    await expect.soft(page.getByText('ε-N 定义的关键：ε 任意给定')).toBeVisible()
  })

  await test.step('a mistake row practises just that question', async () => {
    await open(page, '/learning/practice?tab=mistakes')
    const row = page.getByTestId('question-row').first()
    await shown(page, '/learning/practice?tab=mistakes', row)
    const stem = ((await row.getByTestId('question-stem').innerText()) || '').trim().slice(0, 12)
    // Prototype practice.html: how many times it went wrong (answered wrong once in the showcase).
    await expect.soft(row.getByTestId('question-facts')).toHaveText(/错 1 次|Wrong 1 time/)
    await row.getByRole('button', { name: /^(练一次|Practice once)$/ }).click()
    await expect(page.getByText(/还剩 1 道|1 remaining/)).toBeVisible({ timeout: 30_000 })
    await expect.soft(page.getByText(stem, { exact: false }).first()).toBeVisible()
  })

  await test.step('a joined practice set lists its attempts', async () => {
    await open(page, '/practice-sets?tab=joined')
    const history = page.getByRole('button', { name: /^(作答记录|Answer history)$/ }).first()
    await shown(page, '/practice-sets?tab=joined', history)
    await history.click()
    const dialog = page.getByRole('dialog', { name: /^(作答记录|Answer history)$/ })
    await expect(dialog.getByTestId('attempt-row').first()).toContainText(/第 1 次|Attempt 1/, { timeout: 30_000 })
    await expect.soft(dialog.getByTestId('attempt-row').first()).toContainText(/\d+ \/ \d+/)
    await dialog.getByRole('button', { name: /^(关闭|Close)$/ }).last().click()
    await expect(dialog).toBeHidden()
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
    const path = `/tasks?tab=courses&edit=${encodeURIComponent(courses[0].id)}`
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

  await test.step("one's own practice sets are cards that open the editor", async () => {
    await open(page, '/practice-sets?tab=mine')
    const card = page.getByTestId('my-set-card').filter({ hasText: '极限计算专项' })
    await shown(page, '/practice-sets?tab=mine', card)
    await expect.soft(card).toContainText(/还没发布|Not published yet/)
    await card.getByRole('button', { name: /^(编辑|Edit)$/ }).click()
    const back = page.getByRole('button', { name: /^(返回我出的练习|Back to my practice sets)$/ })
    await expect(back).toBeVisible({ timeout: 30_000 })
    await back.click()
    await expect(page.getByTestId('my-set-card').first()).toBeVisible()
  })

  await test.step('books show their covers', async () => {
    await open(page, '/learning/books')
    // Library cards only; the "Continue reading" lead also wears a cover once a book is read.
    const covers = page.locator('div[role="button"] [data-testid="book-cover"]')
    await expect.soft(covers).toHaveCount(2, { timeout: 30_000 })
    await expect.soft(covers.first()).toContainText(/高数错题精讲|线性代数/)
  })

  await test.step('a book animation plays like the prototype book-read.html', async () => {
    await open(page, '/learning/books')
    // A fresh stage has no reading yet, so open the finished book from its library card.
    await page.locator('div[role="button"]').filter({ has: page.locator('[data-testid="book-cover"]') }).filter({ hasText: '线性代数' }).first().click()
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
    await expect.soft(page.getByRole('button', { name: 'Chat', exact: true })).toHaveCount(0)
  })

  await test.step('the book footer keeps its parts apart on a phone', async () => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.reload()
    const footer = page.locator('footer').filter({ hasText: /Previous chapter|Next chapter/ }).last()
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
    // The floating Chat button stays clear of the footer it would cover.
    const chat = await page.getByRole('button', { name: 'Chat', exact: true }).boundingBox()
    const bar = await footer.boundingBox()
    expect.soft(chat && bar && chat.y + chat.height <= bar.y).toBe(true)
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  await test.step('a new chat on a phone shows its greeting below the chat bar', async () => {
    // A short phone (375×640): the greeting is picked at random, the longest wraps to three lines.
    await page.setViewportSize({ width: 375, height: 640 })
    await open(page, '/chat')
    const greeting = page.getByRole('heading', { level: 1 })
    await shown(page, '/chat', greeting)
    const title = page.getByText('New chat', { exact: true }).first()
    const [heading, bar] = [await greeting.boundingBox(), await title.boundingBox()]
    // The greeting starts below the bar's title instead of running up under it.
    expect.soft(heading && bar && heading.y >= bar.y + bar.height).toBe(true)
    // …and ends above the composer instead of running down under it.
    const composer = await page.getByPlaceholder('How can I help you today?').boundingBox()
    expect.soft(heading && composer && heading.y + heading.height <= composer.y).toBe(true)
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  await test.step('external knowledge sources read like the prototype kb.html', async () => {
    await open(page, '/knowledge-bases')
    const source = page.getByTestId('external-source').first()
    await shown(page, '/knowledge-bases', source)
    const look = await source.evaluate(el => {
      const part = (name: string) => el.querySelector(`[data-source-part="${name}"]`)
      const tile = part('icon'), name = part('name'), status = part('status'), action = part('action')
      if (!tile || !name || !status || !action) return 'missing parts'
      const rect = (node: Element) => node.getBoundingClientRect()
      return {
        tile: `${Math.round(rect(tile).width)} ${getComputedStyle(tile).borderTopLeftRadius}`,
        // The status follows the name on its line instead of sitting in the corner.
        statusBesideName: rect(status).left - rect(name).right < 16 && Math.abs(rect(status).top - rect(name).top) < 8,
        statusCorner: getComputedStyle(status).borderTopLeftRadius,
        // The action sits on the right of the card, drawn as a small button.
        actionOnRight: rect(el).right - rect(action).right < 24 && getComputedStyle(action).borderTopLeftRadius === '8px',
      }
    })
    expect.soft(look).toEqual({ tile: '42 12px', statusBesideName: true, statusCorner: '6px', actionOnRight: true })
  })

  await context.close()
})
