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
      if (file === "home.html") {
        await page.setViewportSize({width:375,height:812});
        assert.deepEqual(await page.locator(".study-ways:visible a b").allTextContents(),["书籍","精通之路","练习","沉浸式阅读"]);
        for (const selector of [".study-ways:visible", ".resume .btn", ".desk-row [data-a=launch-review]"]) {
          const rect = await page.locator(selector).first().boundingBox();
          assert.ok(rect && rect.y + rect.height < 750, `${scheme} 首屏续学与复习入口`);
        }
        await page.locator("[data-a=home-today]").first().click();
        assert.ok(await page.locator("#home-pane .hm-qt").isVisible());
        await page.keyboard.press("Escape");
      }
      const selection = {
        "read.html": [".rd-toc .sit.on"],
        "chat.html": [".ch-sit.on"],
        "settings.html": ["#st-nav button.on"],
        "learn.html": [".bl-it.on"],
        "courses.html": [".bl-it.on", ".co-ls.on"],
      }[file];
      for (const selector of selection ?? []) {
        const content = !["chat.html", "settings.html"].includes(file);
        const matches = await page.locator(selector).evaluateAll((items, content) => {
          const panel = document.createElement("div");
          panel.style.cssText = content
            ? "background:var(--selected);border-color:var(--btn);color:var(--ink)"
            : "background:var(--card);box-shadow:var(--sh-1);color:var(--ink);border-color:var(--btn)";
          document.body.append(panel);
          const expected = getComputedStyle(panel);
          const ok = items.length > 0 && items.every(item => {
            const style = getComputedStyle(item);
            const title = getComputedStyle(item.querySelector(".t") || item);
            const icon = item.querySelector(":scope > svg");
            const bar = getComputedStyle(item, "::before");
            if (content && !(bar.content === '""' && bar.position === "absolute" &&
              bar.width === "3px" && bar.top === "8px" && bar.bottom === "8px" &&
              bar.left === "0px" && parseFloat(bar.borderRadius) >= 1.5 &&
              bar.backgroundColor === expected.borderColor)) return false;
            return style.backgroundColor === expected.backgroundColor && style.boxShadow === expected.boxShadow &&
              (style.borderLeftWidth === "0px" || style.borderLeftColor === "rgba(0, 0, 0, 0)") &&
              title.color === expected.color && Number(title.fontWeight) <= 500 &&
              (!item.matches(".side button") || (icon && getComputedStyle(icon).color === expected.borderColor));
          });
          panel.remove();
          return ok;
        }, content);
        assert.ok(matches, `${file} ${scheme} ${selector} ${content ? "应有独立的 3px 直条，上下各留 8px" : "应有面板底和轻阴影"}`);
      }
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
    await page.click('[data-a=study-view][data-key=plan]');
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
