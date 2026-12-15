import { expect, test, type Page } from '@playwright/test'

// Checks that only show once pages have content. Run against a stage filled by
// scripts/learning_e2e/showcase.mjs:
//   KEEP=1 FP=3020 SCENARIO="$PWD/scripts/learning_e2e/showcase.mjs" bash scripts/learning_e2e/run.sh
//   E2E_ADMIN_USERNAME=learner E2E_ADMIN_PASSWORD=... npx playwright test tests/e2e/showcase-content.audit.ts
test.skip(!process.env.E2E_ADMIN_USERNAME || !process.env.E2E_ADMIN_PASSWORD, 'Needs the showcase stage login')

const BASE_URL = process.env.WEB_BASE_URL || 'http://127.0.0.1:3020'

async function open(page: Page, path: string) {
  await page.goto(`${BASE_URL}${path}`, { timeout: 180_000 })
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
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
    await aside.waitFor()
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

  await test.step('note cards use the 12px card corner', async () => {
    await open(page, '/co-writer')
    const card = page.locator('.dt-notes-card').first()
    await card.waitFor()
    expect.soft(await card.evaluate(el => getComputedStyle(el).borderTopLeftRadius)).toBe('12px')
  })

  await test.step('joined courses keep their distance from the subject cards', async () => {
    await open(page, '/courses')
    const joined = page.getByTestId('learning-courses')
    await joined.waitFor()
    const gap = await joined.evaluate(el => {
      const next = el.nextElementSibling
      return next ? next.getBoundingClientRect().top - el.getBoundingClientRect().bottom : null
    })
    expect.soft(gap).toBeGreaterThanOrEqual(16)
  })

  await context.close()
})
