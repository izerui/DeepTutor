import { expect, test, type Page } from '@playwright/test'

// Shared control states follow docs/design/prototype/assets/interaction.css:
// cards carry the card shadow, buttons shrink when pressed, filled buttons turn
// to the disabled colours instead of fading, keyboard focus is one 2px outline,
// text buttons use 8px corners, serif headings are bold, nothing is set in
// capitals. Needs a signed-in stage, e.g. `KEEP=1 bash scripts/learning_e2e/run.sh`.
const BASE_URL = process.env.WEB_BASE_URL || 'http://127.0.0.1:3020'
const USERNAME = process.env.E2E_ADMIN_USERNAME
const PASSWORD = process.env.E2E_ADMIN_PASSWORD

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
  await page.waitForTimeout(1500)
}

const cssVar = (page: Page, name: string) =>
  page.evaluate(n => {
    const probe = document.createElement('i')
    probe.style.color = `var(${n})`
    document.body.append(probe)
    const value = getComputedStyle(probe).color
    probe.remove()
    return value
  }, name)

for (const colorScheme of ['light', 'dark'] as const) {
  test(`shared control states match the prototype (${colorScheme})`, async ({ browser }) => {
    test.skip(!USERNAME || !PASSWORD, 'set E2E_ADMIN_USERNAME and E2E_ADMIN_PASSWORD')
    test.setTimeout(900_000)
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      colorScheme,
    })
    const login = await context.request.post(`${BASE_URL}/api/auth/login`, {
      data: { username: USERNAME, password: PASSWORD },
      timeout: 120_000,
    })
    expect(login.ok()).toBe(true)
    const page = await context.newPage()

    await test.step('cards carry the card shadow', async () => {
      for (const path of ['/courses', '/space', '/start']) {
        await open(page, path)
        const flat = await page.evaluate(() => {
          const probe = document.createElement('i')
          probe.style.color = 'var(--card)'
          document.body.append(probe)
          const card = getComputedStyle(probe).color
          probe.remove()
          return [...document.querySelectorAll<HTMLElement>('main *')]
            .filter(el => {
              const s = getComputedStyle(el)
              const r = el.getBoundingClientRect()
              // Only an unprefixed "no shadow" class opts a card out.
              const optOut = [...el.classList].some(c => c === 'shadow-none')
              return (
                r.width >= 120 &&
                r.height >= 60 &&
                !optOut &&
                s.backgroundColor === card &&
                s.borderTopWidth !== '0px' &&
                parseFloat(s.borderTopLeftRadius) >= 10
              )
            })
            .filter(el => !/14px|18px/.test(getComputedStyle(el).boxShadow) || getComputedStyle(el).borderTopLeftRadius !== '12px')
            .map(el => el.className.toString().slice(0, 80))
        })
        expect.soft(flat, `${path} has cards without the card shadow`).toEqual([])
      }
    })

    await test.step('text buttons use 8px corners and shrink when pressed', async () => {
      for (const path of ['/chat', '/start', '/calendar']) {
        await open(page, path)
        const pills = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('header :is(button,a,summary), main :is(button,a,summary)')]
            // Mini-calendar days are round in the prototype too (.ca-mc).
            .filter(el => !el.classList.contains('dt-cal-mini-day'))
            .filter(el => {
              const r = el.getBoundingClientRect()
              const s = getComputedStyle(el)
              return (
                r.width > r.height + 8 &&
                r.height <= 44 &&
                el.innerText.trim() &&
                parseFloat(s.borderTopLeftRadius) >= r.height / 2
              )
            })
            .map(
              el =>
                `${el.innerText.trim().slice(0, 20)} ${getComputedStyle(el).borderTopLeftRadius}`
            )
        )
        expect.soft(pills, `${path} has pill-shaped text buttons`).toEqual([])
      }
      const toggle = page.locator('.dt-theme-toggle').first()
      const box = (await toggle.boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      const pressed = await toggle.evaluate(el => getComputedStyle(el).scale)
      // Release away from the toggle so the press does not switch the theme.
      await page.mouse.move(5, 300)
      await page.mouse.up()
      expect.soft(pressed).toBe('0.97')
    })

    await test.step('keyboard focus is a single 2px outline', async () => {
      await open(page, '/space')
      const ring = await cssVar(page, '--ring')
      let found: { outline: string; shadow: string } | null = null
      for (let i = 0; i < 40 && !found; i++) {
        await page.keyboard.press('Tab')
        found = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null
          if (!el || !el.className.toString().includes('focus-visible:ring')) return null
          const s = getComputedStyle(el)
          return {
            outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`,
            shadow: s.boxShadow,
          }
        })
      }
      expect(found, 'no ring-styled control reached by Tab').not.toBeNull()
      expect.soft(found!.outline).toBe(`solid 2px ${ring}`)
      expect.soft(found!.shadow).not.toContain(ring)
    })

    await test.step('disabled filled buttons use the disabled colours', async () => {
      const looks: { bg: string; opacity: string }[] = []
      let disabledBg = ''
      for (const path of ['/practice-sets', '/profile']) {
        await open(page, path)
        disabledBg = await cssVar(page, '--disabled')
        looks.push(
          ...(await page.evaluate(() =>
            [...document.querySelectorAll<HTMLButtonElement>('main button:disabled')]
              .filter(b => /(^|\s)bg-(primary|\[var\(--primary\)\])(\s|$)/.test(b.className))
              .map(b => {
                const s = getComputedStyle(b)
                return { bg: s.backgroundColor, opacity: s.opacity }
              })
          ))
        )
      }
      expect(looks.length).toBeGreaterThan(0)
      for (const look of looks) expect.soft(look).toEqual({ bg: disabledBg, opacity: '1' })
    })

    await test.step('serif headings are bold and nothing is set in capitals', async () => {
      for (const path of ['/learning', '/market', '/admin/users', '/learning/books']) {
        await open(page, path)
        const issues = await page.evaluate(() => {
          const out: string[] = []
          for (const el of document.querySelectorAll<HTMLElement>('body *')) {
            if (!el.getBoundingClientRect().width) continue
            const s = getComputedStyle(el)
            if (
              /^h[1-4]$/i.test(el.tagName) &&
              s.fontFamily.includes('Serif') &&
              s.fontWeight !== '700'
            )
              out.push(`${el.tagName} ${s.fontWeight} "${el.textContent?.slice(0, 20)}"`)
            if (s.textTransform === 'uppercase' && !el.closest('.md-code-block, kbd'))
              out.push(`uppercase "${el.textContent?.slice(0, 20)}"`)
          }
          return out
        })
        expect.soft(issues, path).toEqual([])
      }
    })
    await test.step('bordered selects drop the native look', async () => {
      for (const path of ['/learning/practice', '/learning/books']) {
        await open(page, path)
        const natives = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLSelectElement>('main select.border:not([multiple])')]
            .filter(el => getComputedStyle(el).appearance !== 'none')
            .map(el => el.className.slice(0, 60)),
        )
        expect.soft(natives, `${path} native selects`).toEqual([])
      }
    })

    await test.step('motion follows docs/design/spec/motion.md', async () => {
      // Clickable cards lift 2px on hover. Which pages have one depends on the
      // stage's data, so measure every page that has a card and require one.
      let lifted = 0
      for (const path of ['/courses', '/space']) {
        await open(page, path)
        // Cards only: a bordered link without the card fill (e.g. joined-course chips) does not lift.
        const card = page.locator('main a.border:is(.rounded-lg, .rounded-3xl):is(.bg-card, [class*="bg-[var(--card)]"])').first()
        // The cards come with the page's data; give them a moment before counting.
        await card.waitFor({ timeout: 15_000 }).catch(() => {})
        if (!(await card.count())) continue
        await card.hover()
        await page.waitForTimeout(350)
        expect.soft(await card.evaluate(el => getComputedStyle(el).translate), `${path} card lift`).toBe('0px -2px')
        lifted += 1
      }
      expect.soft(lifted, 'a clickable card to hover').toBeGreaterThan(0)
      // The home title marks its count once.
      await open(page, '/start')
      const mark = page.locator('#home-today .dt-mark')
      // The count appears once the home data arrives; a cold or restarting dev
      // server can drop that request, so reload once before failing.
      if (!(await mark.isVisible().catch(() => false))) {
        await mark.waitFor({ timeout: 20_000 }).catch(() => open(page, '/start'))
      }
      await expect(mark).toBeVisible({ timeout: 20_000 })
      expect.soft(await mark.evaluate(el => getComputedStyle(el).animationName)).toBe('dt-mark')
      // Modal dialogs open with an entrance.
      await open(page, '/admin/users')
      await page.getByRole('button', { name: 'Add user' }).click()
      const dialog = page.locator('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]').first()
      await expect(dialog).toBeVisible({ timeout: 20_000 })
      expect.soft(await dialog.evaluate(el => getComputedStyle(el).animationName)).not.toBe('none')
      await page.keyboard.press('Escape')
    })
    await context.close()
  })
}
