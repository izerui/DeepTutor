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
      await p.click('[data-a=intent][data-key=question]');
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
    await check("跨页继续阅读",async()=>{
      await open("home");
      await p.click('[data-a=intent][data-key=question]');
      await p.fill("#home-ask","待确认的问题");
      await open("book-read");
      await p.locator(".br-pg").nth(1).click();
      await open("home");
      assert.equal(await p.inputValue("#home-ask"),"待确认的问题");
      await p.fill("#home-ask","");
      await p.click('[data-a=intent][data-key=topic]');
      await p.click(".resume .btn");
      await p.waitForSelector('.br-pg.on[data-p="1"]');
      await p.setViewportSize({width:375,height:812});
      await open("home");
      await p.click(".study-ways:visible [data-way=read]");
      await p.locator(".panel-nav button").first().click();
      await p.locator(".rd-toc .sit").nth(1).click();
      assert.ok(await p.locator(".panel-nav").isVisible());
      await p.click(".navs a[data-section=home]");
      await p.click(".resume .btn");
      assert.match(await p.innerText(".rd-bar"),/Unit 2/);
      await p.setViewportSize({width:1280,height:900});
    });
    await check("换页保留复习进度",async()=>{
      await open("home");
      await p.locator("[data-a=launch-review]").nth(1).click();
      assert.match(await p.innerText(".pr-q"),/cos/);
      await p.click(".mentor-link");
      await p.waitForURL(/chat\.html/);
      assert.match(await p.inputValue("#ch-input"),/cos/);
      await open("home");
      await p.click(".resume .btn");
      await p.locator(".pr-opt").nth(1).click();
      await p.click("#pr-sub");
      await p.click("[data-a=pr-next]");
      await open("home");
      assert.equal(await p.locator("[data-a=launch-review]").count(),2);
      await p.click(".resume .btn");
      assert.match(await p.innerText(".pr-top"),/2 \/ 3/);
      await p.evaluate(()=>sessionStorage.removeItem("study.review"));
    });
    await check("手机答题与重练", async () => {
      await open("mobile");
      const practice=p.frameLocator('iframe[src="practice.html"]');
      assert.ok(await practice.locator("#pr-sub").isDisabled());
      await practice.locator(".pr-opt").nth(1).click();
      await practice.locator("#pr-sub").click();
      assert.match(await practice.locator("#pr-res").innerText(),/还差一点/);
      await practice.locator("#pr-res [data-a=pr-again]").click();
      for(const option of [1,1,2]){
        await practice.locator(".pr-opt").nth(option).click();
        await practice.locator("#pr-sub").click();
        assert.match(await practice.locator("#pr-res").innerText(),/答对/);
        await practice.locator("[data-a=pr-next]").click();
      }
      assert.match(await practice.locator("#pr-main").innerText(),/答对 3 道/);
    });
    await check("探索主题、答题、学习记录", async () => {
      await open("home");
      await p.fill("#home-ask","零基础学线性代数");
      await p.click("[data-a=home-send]");
      await p.locator("#start-answer .topic-tile").first().click();
      await p.click("[data-choice='1']");
      await p.click("[data-retry]");
      await p.click("[data-choice='0']");
      assert.match(await p.innerText("#unit-feedback"),/答对/);
      await open("learning");
      await p.click('[data-a=study-view][data-key=record]');
      await p.waitForSelector('[data-view=record]:visible');
      assert.match(await p.innerText('[data-view=record]'),/矩阵怎样改变/);
    });
    await check("读原文、选段、提问草稿",async()=>{
      await open("home");
      await p.click('[data-key=material]');
      await p.fill("#home-ask","原文 <x> & y");
      await p.click("[data-a=home-send]");
      await p.locator(".passage").selectText();
      await p.click("[data-explain]");
      await p.waitForURL(/chat\.html/);
      assert.match(await p.inputValue("#ch-input"),/原文 <x> & y/);
    });
    await check("自选主题和学习时间",async()=>{
      await open("home");
      await p.fill("#home-ask","概率论");
      await p.click("[data-a=home-send]");
      await p.click('a[href^="mastery-new.html?topic="]');
      assert.equal(await p.inputValue("#make-plan input[name=topic]"),"概率论");
      await p.check('#make-plan input[value="10"]');
      await p.click("#make-plan button");
      await p.waitForSelector(".personal-plan");
      assert.match(await p.innerText(".personal-plan"),/每次 10 分钟/);
      await p.click(".personal-plan .btn");
      await p.waitForURL(/chat\.html/);
      assert.match(await p.inputValue("#ch-input"),/概率论/);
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
