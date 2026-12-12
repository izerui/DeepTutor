import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(new URL("../../web/package.json", import.meta.url))("playwright");
const dir = new URL("./prototype/", import.meta.url);
const files = readdirSync(dir).filter(name => name.endsWith(".html"));
const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL || undefined});
try {
  const page = await browser.newPage({colorScheme: "dark", reducedMotion: "reduce"});
  const errors = [];
  page.on("pageerror", error => errors.push(`${page.url()}: ${error.message}`));
  const open = file => page.goto(new URL(file, dir).href);
  const theme = () => page.locator("html").getAttribute("data-theme");
  await open("home.html");
  assert.equal(await theme(), "dark");
  await page.locator(".topnav .theme-toggle").click();
  await open("chat.html");
  assert.equal(await theme(), "light");
  await page.locator(".topnav .me").click();
  await page.locator('#modal [data-mode="system"]').click();
  assert.equal(await theme(), "dark");
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({colorScheme: scheme});
    await page.waitForSelector(`html[data-theme="${scheme}"]`);
    for (const file of files) {
      await open(file);
      assert.equal(await theme(), scheme, file);
      assert.ok(await page.locator("body").innerText(), file);
      for (const width of [1280, 1440, 1920, 2560]) {
        await page.setViewportSize({width, height: 900});
        const overflow = await page.evaluate(() => {
          const nav = document.querySelector(".topnav");
          return document.documentElement.scrollWidth > innerWidth ||
            (nav && nav.scrollWidth > nav.clientWidth);
        });
        if (overflow) errors.push(`${file} ${scheme} ${width}: 横向溢出`);
      }
    }
    const boxes = selector => page.locator(selector).evaluateAll(items =>
      items.map(el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]));
    await open("market.html");
    const cards = await boxes(".mk-card");
    assert.ok(cards.length);
    await page.locator(".mk-c").first().click();
    await page.waitForSelector('.mk-grid[aria-busy="true"]');
    assert.deepEqual(await boxes(".mk-card"), cards, "市场筛选不移动卡片");
    await page.waitForSelector('.mk-grid[aria-busy="false"]');
    await open("learning.html");
    await page.locator('[data-a=lg-proto][data-k=error]').click();
    await page.locator("[data-a=lg-retry]").click();
    await page.waitForSelector(".lg-map.dt-slot");
    const rows = await boxes(".lg-map.dt-slot");
    await page.waitForSelector('#lg-map[aria-busy="false"]');
    assert.deepEqual(await boxes(".lg-map"),rows,"地图占位与恢复后的行数及位置一致");
  }
  assert.deepEqual(errors, []);
  console.log(`${files.length} 页 × 2 主题 × 4 宽度；切换与跨页记忆通过`);
} finally {
  await browser.close();
}
