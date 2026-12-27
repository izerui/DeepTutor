import asyncio
from playwright.async_api import async_playwright
R = __import__("pathlib").Path(__file__).resolve().parents[1].as_uri() + "/"
ok = []; bad = []
def chk(c, m): (ok if c else bad).append(m)

async def go(pg, url):
  """打开页面，等占位换成内容再往下走"""
  await pg.goto(url); await pg.wait_for_timeout(450)

async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); errs = []
    ctx = await b.new_context(viewport={"width": 1440, "height": 900})
    pg = await ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    ev = lambda js: pg.evaluate(js)

    # 外壳
    await go(pg, R + "index.html")
    await pg.click(".collapse-btn"); chk(await ev("document.querySelector('.console').classList.contains('collapsed')"), "折叠左侧导航")
    await pg.reload(); chk(await ev("document.querySelector('.console').classList.contains('collapsed')"), "刷新后记住导航折叠")
    await pg.click(".collapse-btn")
    await pg.keyboard.press("Meta+k"); chk(await pg.is_visible("#cmdk"), "⌘K 打开搜索"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(250); chk(not await pg.is_visible("#cmdk"), "Esc 关搜索")
    await pg.keyboard.press("Meta+j"); chk(await ev("document.body.classList.contains('drawer-open')"), "⌘J 打开问导师抽屉")
    n0 = await pg.locator("#dThread .msg").count()
    await pg.fill("#dFoot textarea", "极限怎么复习"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(2500)
    chk(await pg.locator("#dThread .msg").count() >= n0 + 2, "抽屉里发问后有回复")
    await pg.keyboard.press("Escape"); chk(not await ev("document.body.classList.contains('drawer-open')"), "Esc 关抽屉")
    await pg.click("#askBtn"); chk(await ev("document.body.classList.contains('drawer-open')"), "顶栏问导师按钮打开抽屉"); await pg.keyboard.press("Escape")
    await pg.click("#ntfBtn"); chk(await pg.is_visible("#ntfMenu"), "通知菜单"); await pg.keyboard.press("Escape")
    await pg.click("#meBtn"); chk(await pg.is_visible("#meMenu"), "用户菜单")
    await pg.click('#meMenu a[href*="memory"]'); await pg.wait_for_load_state()
    chk(await pg.is_visible("#s-memory"), "用户菜单进入导师记得的事")
    await pg.click("#s-memory .del >> nth=0"); chk(await pg.locator("#s-memory .set-row").count() == 3, "删掉一条导师记得的事")
    await pg.click('#tabs [data-s="general"]'); await pg.select_option("#set-lang select", index=1); chk(await pg.is_visible("#sv"), "改设置出现保存条")
    await pg.click("#svGo"); await pg.wait_for_timeout(900); chk(not await pg.is_visible("#sv"), "保存后保存条消失")
    await pg.click('.sb a[href="index.html"]'); await pg.wait_for_load_state()
    await pg.click('.proto [data-s="loading"]'); chk(await ev("document.body.classList.contains('boot') && getComputedStyle(document.querySelector('#ro .v')).visibility === 'hidden'"), "今天：加载状态换成占位")
    await pg.click('.proto [data-s="ready"]')

    # 我的学习
    await go(pg, R + "learning.html")
    first = await pg.text_content("#det h2")
    await pg.keyboard.press("ArrowDown"); chk(await pg.text_content("#det h2") != first, "↓ 键换选中，详情跟着换")
    await pg.click("#tb tr.click >> nth=3"); chk("sel" in (await pg.get_attribute("#tb tr.click >> nth=3", "class")), "点行选中")
    await pg.click(".side-toggle"); chk(not await pg.is_visible("#det"), "收起详情栏")
    await pg.reload(); chk(not await pg.is_visible("#det"), "刷新后记住详情栏收起")
    await pg.click(".side-toggle"); chk(await pg.is_visible("#det"), "展开详情栏")
    await pg.click("#newBtn"); await pg.wait_for_timeout(250); chk(await pg.is_visible("#newDlg"), "开始新的学习弹窗"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(350); chk(not await pg.is_visible("#newDlg"), "Esc 关弹窗")
    await go(pg, R + "learning.html#new"); await pg.wait_for_timeout(200); chk(await pg.is_visible("#newDlg"), "#new 直接打开弹窗")

    # 错题本
    await go(pg, R + "mistakes.html")
    await pg.fill("#ans", "2x"); await pg.click("#go"); await pg.wait_for_timeout(1600)
    chk(await pg.text_content("#dueN") == "5", "错题答对后到期数减一")
    chk("x²" not in (await pg.text_content("#det")), "答对后自动换到下一题")
    await pg.fill("#ans", "9"); await pg.click("#go"); await pg.wait_for_timeout(300)
    chk(await pg.is_visible("#res"), "答错有反馈")
    await pg.select_option("#fsub", index=2); await pg.wait_for_timeout(400); chk(await pg.is_visible(".chips .fchip"), "筛选出现条件标签")

    # 学习市场
    await go(pg, R + "market.html")
    await pg.click("#tb tr.click >> nth=1"); await pg.click("#join"); await pg.wait_for_timeout(700); chk("已加入" in (await pg.text_content("#tb")), "加入学习后列表标已加入")
    await pg.click("#fav"); chk(await pg.get_attribute("#fav", "aria-pressed") == "true", "收藏")
    await pg.fill("#q", "没有这种东西"); await pg.wait_for_timeout(800); chk(await pg.is_visible(".empty >> visible=true"), "搜不到时空状态")
    await pg.fill("#q", ""); await pg.wait_for_timeout(700)
    await pg.click('.proto [data-s="loading"]'); chk(await ev("document.body.classList.contains('boot')"), "市场加载状态")
    await pg.click('.proto [data-s="error"]'); chk(await pg.is_visible("text=学习市场没加载出来"), "市场出错状态")

    # 其余页面能打开、能切页签
    for page, sel in [("library.html", "#tabs button >> nth=1"), ("mine.html", ".tabs button >> nth=1"), ("admin.html", "#tabs button >> nth=1"), ("ask.html", ".side .tabs button >> nth=1")]:
      await go(pg, R + page)
      try:
        await pg.click(sel, timeout=2000); chk(True, page + " 切页签")
      except Exception as e:
        chk(False, page + " 切页签: " + str(e)[:80])
    await go(pg, R + "study.html"); await pg.click(".tbtn"); chk(not await pg.is_visible(".side.detail"), "学习现场收起导师栏")
    await pg.click(".tbtn")
    await go(pg, R + "calendar.html"); await pg.click(".ev:not(.done) >> nth=0"); await pg.wait_for_timeout(250); await pg.click(".evc a"); await pg.wait_for_load_state(); chk(pg.url.endswith(("study.html", "mistakes.html")) or "study" in pg.url or "mistakes" in pg.url, "日历点日程进入学习")
    await go(pg, R + "index.html"); await pg.click('.sb a[href="settings.html"]'); await pg.wait_for_load_state()
    await go(pg, R + "index.html")
    await pg.evaluate("document.querySelector('a[href=\"study.html\"]')")

    await go(pg, R + "mine.html"); await pg.click("[data-rep]"); await pg.wait_for_timeout(200)
    chk(not await pg.is_visible("#toast.on") and not await pg.is_visible(".toast.on"), "我做的：学习报告链接切页签，不弹「还没画」")
    await pg.click('#tabs button >> nth=0'); await pg.click('a.link-row:has-text("编辑内容")'); await pg.wait_for_load_state(); chk(pg.url.endswith("editor.html"), "我做的：编辑内容进入编辑页")

    # 手机
    m = await b.new_context(viewport={"width": 375, "height": 812}, has_touch=True)
    mp = await m.new_page(); mp.on("pageerror", lambda e: errs.append(str(e)))
    await go(mp, R + "learning.html")
    await mp.click(".menu-btn"); chk(await mp.evaluate("document.body.classList.contains('sb-open')"), "手机：菜单按钮打开导航")
    await mp.click(".sb-mask", position={"x": 340, "y": 400}); chk(not await mp.evaluate("document.body.classList.contains('sb-open')"), "手机：点遮罩关导航")
    await mp.click("#tb tr.click >> nth=1"); chk(await mp.evaluate("document.body.classList.contains('sheet-on')"), "手机：点行弹出底部详情")
    await mp.click("#det .dclose"); await mp.wait_for_timeout(200); chk(not await mp.evaluate("document.body.classList.contains('sheet-on')"), "手机：关底部详情")
    await go(mp, R + "ask.html"); await mp.click(".side-toggle.keep"); chk(await mp.evaluate("document.body.classList.contains('sheet-on')"), "手机：问导师打开对话记录")
    sw = await mp.evaluate("document.documentElement.scrollWidth")
    chk(sw <= 375, f"手机：问导师页不横向溢出 ({sw})")
    for page in ["index", "learning", "study", "mistakes", "ask", "library", "market", "calendar", "mine", "settings", "admin"]:
      await go(mp, R + page + ".html"); w = await mp.evaluate("document.documentElement.scrollWidth")
      chk(w <= 375, f"手机：{page} 不横向溢出 ({w})")

    print("通过", len(ok)); [print("  ✓", x) for x in ok]
    print("失败", len(bad)); [print("  ✗", x) for x in bad]
    print("页面报错", errs)
    await b.close()
asyncio.run(main())
raise SystemExit(1 if bad else 0)
