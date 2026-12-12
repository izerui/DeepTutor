import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(new URL("../../web/package.json", import.meta.url))("playwright");
const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL || undefined});
try {
  const errors = [];
  for (const scheme of ["light", "dark"]) {
    const p = await browser.newPage({colorScheme:scheme, reducedMotion:"reduce", viewport:{width:1280,height:900}});
    p.setDefaultTimeout(3000);
    p.on("pageerror", e => errors.push(e.message));
    const open = name => p.goto(new URL(`prototype/${name}.html`,import.meta.url).href);
    const check = async (name, run) => {
      try { await run(); } catch (e) { errors.push(`${scheme} ${name}: ${e.message.slice(0,150)}`); }
    };
    await check("首页提问", async () => {
      await open("home");
      await p.fill("#home-ask","求导 <x> & y");
      await p.press("#home-ask","Shift+Enter");
      assert.match(await p.inputValue("#home-ask"), /\n$/);
      await p.press("#home-ask","Enter");
      await p.waitForURL(/chat\.html/);
      assert.equal(await p.locator("#ch-msgs .m-me").last().textContent(),"求导 <x> & y");
    });
    await check("页码、提交和焦点", async () => {
      await open("chat");
      await p.click('.ch-hit[data-p="102"]');
      assert.match(await p.innerText(".ch-pagebox"), /参数方程/);
      assert.ok(await p.isDisabled("#ch-submit"));
      await p.click("[data-a=ch-opt]");
      assert.ok(await p.isEnabled("#ch-submit"));
      await p.click(".topnav .me");
      for (const key of ["Tab","Shift+Tab","Shift+Tab"]) {
        await p.keyboard.press(key);
        assert.ok(await p.evaluate(()=>!!document.activeElement.closest("#modal")));
      }
      await p.keyboard.press("Escape");
      assert.ok(await p.locator(".me:focus").count());
    });
    await check("阅读切换", async () => {
      await open("read");
      await p.locator(".rd-toc .sit").nth(1).click();
      assert.match(await p.innerText(".rd-bar"), /Unit 2/);
      assert.doesNotMatch(await p.innerText(".rd-main"), /Critics argue/);
      await p.locator(".rd-toc .sit").first().click();
      assert.match(await p.innerText(".rd-main"), /Critics argue/);
    });
    await check("手机答题与重练", async () => {
      await open("mobile");
      assert.ok(await p.isDisabled("[data-a=mo-submit]"));
      await p.locator("[data-a=mo-pick]").nth(1).click();
      await p.click("[data-a=mo-submit]");
      assert.match(await p.innerText(".askc [role=status]"), /答对/);
      await p.click("[data-a=mo-retry]");
      await p.locator("[data-a=mo-retry-answer]").nth(2).click();
      assert.match(await p.innerText(".hm-why"), /答对/);
    });
    await check("练习提交", async () => {
      await open("practice");
      assert.ok(await p.isDisabled("#pr-sub"));
      await p.locator("#pr-opts button").first().click();
      assert.ok(await p.isEnabled("#pr-sub"));
    });
    await check("选中直条", async () => {
      for (const [file,selector] of [["book-read",".br-ch.on,.br-pg.on"],["notes",".nt-node.on"],["chat",".ch-hit.on"]]) {
        await open(file);
        const bars = await p.locator(selector).evaluateAll(items => items.map(el => {
          const bar = getComputedStyle(el,"::before");
          return bar.width === "3px" && bar.top === "8px" && bar.bottom === "8px";
        }));
        assert.ok(bars.length && bars.every(Boolean),file);
      }
    });
    await check("市场详情", async () => {
      await open("market");
      const names = await p.locator(".mk-card .nm").allInnerTexts();
      for (const [i,title] of names.entries()) {
        await p.locator(".mk-card .nm").nth(i).click();
        await p.waitForURL(/market-detail\.html/);
        assert.equal(await p.innerText("h1"),title);
        if (i === 0) {
          await p.click("#md-star");
          const saved = await p.getAttribute("#md-star","aria-pressed");
          await p.reload();
          assert.equal(await p.getAttribute("#md-star","aria-pressed"),saved);
        }
        await open("market");
      }
    });
    for (const name of ["read","book-read","market-detail"]) await check(name, async () => {
      await open(name);
      for (const width of [1280,1440,1920,2560]) {
        await p.setViewportSize({width,height:900});
        const overflow = await p.locator(".rd-scroll,.br-fig,.md-mini button").evaluateAll(items =>
          items.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className));
        assert.deepEqual(overflow,[]);
      }
    });
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log("双主题：提问、引用、焦点、阅读、市场详情和四档内部宽度通过");
} finally { await browser.close(); }
