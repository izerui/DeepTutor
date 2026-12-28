import { expect, test } from '@playwright/test'

const base = process.env.WEB_BASE_URL || 'http://127.0.0.1:3020'
const username = process.env.E2E_ADMIN_USERNAME
const password = process.env.E2E_ADMIN_PASSWORD
test.skip(!username || !password, 'Needs the showcase stage login')

const areas = [
  ['/learning', '/tasks', '/learning/mastery', '/learning/books', '/courses', '/learning'],
  ['/learning/reading/materials', '/notebooks', '/co-writer', '/knowledge-bases', '/learning/reading/materials'],
  ['/mine', '/reports', '/mine'],
  ['/admin/users', '/admin/quota', '/admin/review', '/admin/catalog', '/admin/users'],
]

for (const width of [375, 1440, 1920]) {
  test(`area tabs keep the shell and tab position at ${width}px`, async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width, height: 850 })
    const login = await page.request.post(`${base}/api/auth/login`, { data: { username, password } })
    expect(login.ok()).toBe(true)
    const tabs = page.locator('main .dt-area-head .dt-under-tabs')
    for (const [start, ...targets] of areas) {
      await page.goto(base + start)
      await expect(tabs).toBeVisible()
      for (const path of targets) {
        await test.step(path, async () => {
          // Sample painted frames: checking only the final DOM misses a flash of blank content.
          const monitor = await tabs.evaluateHandle(row => {
            const shell = row.closest('main')
            const { left, top } = row.getBoundingClientRect()
            const issues = new Set<string>()
            let frame = 0
            const sample = () => {
              const current = shell?.querySelector('.dt-area-head .dt-under-tabs')
              if (getComputedStyle(document.body, '::before').opacity !== '0') issues.add('global progress shown')
              if (!shell?.isConnected) issues.add('shell replaced')
              else if (!current?.getClientRects().length) issues.add('tabs disappeared')
              else {
                const box = current.getBoundingClientRect()
                if (Math.abs(box.top - top) > 1 || Math.abs(box.left - left) > 1) issues.add('tabs moved')
              }
              frame = requestAnimationFrame(sample)
            }
            sample()
            return () => { cancelAnimationFrame(frame); return Array.from(issues) }
          })
          await tabs.locator(`a[href$="${path}"]`).click()
          await expect(tabs.locator('[aria-current="page"]')).toHaveAttribute('href', new RegExp(`${path}$`))
          await expect(page.locator('main [data-loading-skeleton]').first()).toBeHidden()
          expect(await monitor.evaluate(stop => stop())).toEqual([])
          await monitor.dispose()
        })
      }
    }
    if (width === 1920) {
      for (const path of ['/market', '/partners', '/learning/practice', '/practice-sets']) {
        await page.goto(base + path)
        const row = page.locator('main .dt-under-tabs').first()
        await expect(row).toBeVisible()
        const buttons = row.getByRole('tab')
        const count = await buttons.count()
        expect(count).toBeGreaterThan(1)
        const left = await page.locator('main').evaluate(el => el.getBoundingClientRect().left + 24)
        for (let i = 0; i < count; i++) {
          await buttons.nth(i).click()
          await expect(buttons.nth(i)).toHaveAttribute('aria-selected', 'true')
          await expect(page.locator('main [data-loading-skeleton]').first()).toBeHidden()
          expect((await row.boundingBox())?.x, path).toBeCloseTo(left, 0)
          expect((await page.locator('main h1').first().boundingBox())?.x, path).toBeCloseTo(left, 0)
        }
      }
    }
  })
}
