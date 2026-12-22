import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(new URL("../../web/package.json", import.meta.url))("playwright");
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
try {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const open = name => page.goto(new URL(`./prototype/${name}.html`, import.meta.url).href);
  const effect = (selector, pseudo) => page.locator(selector).first().evaluate(
    (el, part) => getComputedStyle(el, part).animationName, pseudo);
  for (const [name, current, other, panel] of [
    ["courses", "button.co-ls.on", "button.co-ls:not(.on)", ".co-in"],
    ["settings", "#st-nav button.on", "#st-nav button:not(.on)", ".st-wrap"],
    ["chat", ".ch-hit.on", ".ch-hit:not(.on)", ".ch-pagebox"],
  ]) {
    await open(name);
    assert.equal(await effect(panel), "none", `${name} 初次加载不浮现`);
    await page.locator(other).first().click();
    assert.equal(await effect(panel), "dt-detail", name);
    const detail = await page.locator(panel).elementHandle();
    await page.locator(current).click();
    assert.ok(await detail.evaluate(el => el.isConnected), `${name} 重选不重建详情`);
    if (name === "chat") {
      const number = await page.locator(current).getAttribute("data-p");
      await page.locator('#ch-seg [data-s="mentor"]').click();
      await page.locator(`a[data-a=ch-page][data-p="${number}"]`).first().click();
      assert.equal(await page.locator(current).getAttribute("data-p"), number);
    }
  }
  await open("mastery-new");
  await page.locator("[data-example]").click();
  await page.waitForSelector("#fl-next");
  for (let i = 0; i < 3; i++) {
    const old = await page.locator("#fl-msgs > *").elementHandles();
    await page.locator("#fl-next").click();
    for (const item of old) assert.ok(await item.evaluate(el => el.isConnected));
    assert.equal(await effect("#fl-msgs > :last-child"), "rise");
  }
  await page.locator("[data-a=fl-reset]").click();
  assert.equal(await page.locator("#fl-msgs > *").count(), 1);
  await open("learning");
  assert.equal(await effect(".lg-sub", "::after"), "none");
  await open("login");
  assert.equal(await effect("#lg-sub", "::after"), "dt-sweep");
  await open("home");
  assert.equal(await page.locator(".dt-meteor,.dt-grid").count(), 0);
  assert.ok(await page.locator(".welcome img").evaluate(el=>el.naturalWidth>0));
  await page.fill("#home-ask","为什么要乘 y′？");
  await page.locator("[data-a=home-today]").first().click();
  assert.ok(await page.locator("#home-pane").isVisible());
  await page.keyboard.press("Escape");
  assert.equal(await page.inputValue("#home-ask"),"为什么要乘 y′？");
  assert.equal(await effect("[data-a=home-send]", "::after"), "none");
  assert.equal(await effect("[data-a=home-send]", "::before"), "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("[data-a=home-today]").last().click();
  assert.equal(await effect("#home-pane"), "none");
  assert.equal(await effect("[data-a=home-send]", "::before"), "none");
  console.log("详情切换、重复点击、精通对话和扫光范围验证通过");
} finally {
  await browser.close();
}
