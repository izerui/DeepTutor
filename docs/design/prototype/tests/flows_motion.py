"""公共交互层：动效、撤销、确认、后台任务、搜索、排序、分页、筛选、批量、浏览器后退、拖动"""
import asyncio
from playwright.async_api import async_playwright
R = __import__("pathlib").Path(__file__).resolve().parents[1].as_uri() + "/"
ok = []; bad = []
def chk(c, m): (ok if c else bad).append(m)
async def go(pg, url): await pg.goto(url); await pg.wait_for_timeout(500)

async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); errs = []
    ctx = await b.new_context(viewport={"width": 1440, "height": 900}, color_scheme="light"); await ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(pg.url.split("/")[-1] + " " + str(e)))
    ev, vis, T, W, K = pg.evaluate, pg.is_visible, pg.text_content, pg.wait_for_timeout, pg.keyboard.press
    cls = lambda s, c: ev(f"!!document.querySelector({s!r})?.classList.contains({c!r})")
    toast = lambda: T("#toast")
    async def undo(): await pg.click("#toast .t-act"); await W(150)

    # 进场占位、进度条
    await pg.goto(R + "learning.html"); chk(await cls("body", "boot") and await vis(".topprog.run"), "进场：先出占位和顶部进度条")
    await W(1100); chk(not await cls("body", "boot") and not await cls(".topprog", "run"), "进场：内容到了占位消失")
    # 页签、分段滑动
    x0 = await ev("document.querySelector('#kinds .tabs-ink').style.transform"); await pg.click("#kinds button >> nth=2"); await W(50)
    chk(x0 != await ev("document.querySelector('#kinds .tabs-ink').style.transform") and await cls("#kinds", "ink-on"), "页签：下划线滑到新位置")
    chk(await ev("!!document.querySelector('.tab-in')"), "页签：换出来的内容淡入"); chk("kind=" in pg.url, "页签：记进地址")
    await W(500); await pg.go_back(); await W(400); chk(await cls("#kinds button", "on"), "浏览器后退：页签切回去")
    await pg.focus("#kinds button.on"); await K("ArrowRight"); await W(100); chk(await T("#kinds button.on") != await T("#kinds button"), "页签：→ 键切换")
    # 筛选、后退
    await go(pg, R + "learning.html"); await pg.select_option("#subj", "线性代数"); await W(450)
    chk(await vis(".chips .fchip") and "subj=" in pg.url and await pg.locator("#tb tr.click").count() == 2, "筛选：出条件标签、写进地址、列表变了")
    await pg.go_back(); await W(500); chk(await pg.locator("#tb tr.click").count() == 5 and not await vis(".chips .fchip"), "浏览器后退：筛选退回去")
    await pg.fill("#q", "没有这个"); await W(800); await pg.click("text=清除筛选"); await W(450); chk(await pg.locator("#tb tr.click").count() == 5, "筛选：没有结果时能一键清除")
    # 排序
    await pg.click('th[data-sort="p"]'); await W(450); chk("aria-sort" in await ev("document.querySelector('th[data-sort=p]').outerHTML") and "极限与连续" in await T("#tb tr.click >> nth=0"), "排序：点表头降序")
    await pg.click('th[data-sort="p"]'); await W(450); chk("线性代数考研主线" in await T("#tb tr.click >> nth=0"), "排序：再点升序")
    # 撤销
    await go(pg, R + "learning.html"); n = await pg.locator("#tb tr.click").count(); await pg.click('#det [data-k="rm"]'); await W(150)
    chk(await pg.locator("#tb tr.click").count() == n - 1 and await vis("#toast .t-act"), "撤销：移出后给撤销"); await undo(); chk(await pg.locator("#tb tr.click").count() == n and await cls("#tb tr.click.sel", "fresh"), "撤销：原样放回，那一行闪一下")
    # 后台任务
    await pg.click('#det [data-k="quiz"]'); await W(200); chk(await cls("#ntfBtn", "running"), "后台任务：铃铛有正在进行的标记")
    await pg.click("#ntfBtn"); await W(300); chk(await vis(".ntf-run .bar"), "后台任务：通知里看进度"); await K("Escape"); await W(200); chk(not await vis("#ntfMenu"), "Esc 关通知")
    await go(pg, R + "library.html"); await W(6200); chk("出好了" in await toast() and await vis("#toast .t-act"), "后台任务：换页不丢，好了会提示、能点过去")
    await pg.click("#ntfBtn"); await W(200); await pg.click(".ntf-pop [data-all]"); chk(await pg.locator(".ntf-it.unread").count() == 0, "通知：全部标成已读"); await K("Escape")
    # 分页、批量
    chk(await pg.locator("#tb tr.click").count() == 10, "分页：资料第一页 10 份"); await pg.click('.pager [data-p="2"]'); await W(500); chk(await pg.locator("#tb tr.click").count() == 4, "分页：第二页 4 份")
    await pg.click(".tblwrap [data-all]"); chk("已选 4" in await T(".bulkbar"), "批量：全选本页"); await pg.click('.bulkbar [data-i="0"]'); await W(300)
    chk("已完成" in await T(".run-h"), "批量：弹出进度"); await W(1500); chk("都处理完了" in await T(".run-h") and "没成 1" in await T(".run-h"), "批量：失败的单独列出"); chk("bad" in await ev("document.querySelector('.feed li').innerHTML"), "批量：失败的排最前"); await pg.click(".modal-mask.on .mf button"); await W(400)
    # 确认
    await go(pg, R + "library.html#kb"); await pg.click('#det [data-k="rmkb"]'); await W(250); chk(await vis(".dlg-b ul li") and "删除知识库" in await T(".modal-mask.on .mf .btn-danger"), "确认：不能撤销的写清后果"); await pg.go_back(); await W(400); chk(not await vis(".dlg-h") and "library" in pg.url, "浏览器后退：先关弹窗，不离开这一页")
    # 抽屉没存就关
    await pg.click("#wNote"); await W(300); await pg.fill("#nt", "abc"); await K("Escape"); await W(300); chk("没保存" in await T(".dlg-h"), "抽屉：写了没存就关，会先问"); await pg.click(".modal-mask.on .mf .btn-outline"); await W(300); chk(await vis("#nt"), "抽屉：选继续编辑留在原处"); await pg.click("#nGo"); await W(400); chk("abc" in await T("#tb tr.click >> nth=0") and pg.url.endswith("#notes"), "抽屉：存好后换到笔记本，出现在第一行")
    await pg.go_back(); await W(400); chk(await cls("#tabs [data-t=kb]", "on"), "浏览器后退：回到知识库页签")
    # ⌘K
    for query, target, selector in [
        ("函数与极限.md", "study.html#doc", "#v-doc.on h1"),
        ("直观理解", "study.html#video", "#v-video.on h1"),
        ("用自己的话讲一遍", "writing.html", "h1"),
        ("笔记本", "library.html#notes", "#tabs [data-t=notes].on"),
    ]:
        await K("Meta+k")
        await pg.fill("#cmdkIn", query)
        await pg.dispatch_event("#cmdkIn", "keydown", {"key": "Enter", "isComposing": True})
        chk(await vis("#cmdk"), "搜索：输入法选字不跳转")
        await K("Enter")
        await pg.wait_for_url("**/" + target)
        await pg.wait_for_selector(selector, timeout=5000)
        await pg.wait_for_function("!document.body.classList.contains('boot') && !document.activeViewTransition")
        chk(query in await T(selector), "搜索直达：" + query)
    await K("Meta+k"); await W(200); await pg.keyboard.type("复习节奏"); await W(80); chk(await vis(".cmdk mark"), "搜索：关键字标出来"); await K("Enter"); await pg.wait_for_url("**/settings.html**"); await W(500); chk(await vis("#set-rhythm") and await cls("#set-rhythm", "hit-flash"), "搜索：跳到那项设置并闪一下")
    # 设置
    await pg.click("#set-rhythm .seg button >> nth=2"); await W(100); chk(await cls("#set-rhythm", "changed") and "1 项没保存" in await T("#sv"), "设置：改了哪项标哪项"); await pg.click('.sb a[href="index.html"]'); await W(250); chk("没保存" in await T(".dlg-h"), "设置：没保存就离开会先问"); await pg.click(".modal-mask.on .mf button >> nth=0"); await W(250)
    await pg.click("#svX"); await W(100); chk(not await cls("#set-rhythm", "changed"), "设置：放弃后回到原样")
    # 主题
    await pg.click("#themeBtn"); await W(700); t1 = await ev("DTTheme.mode()"); await pg.click("#themeBtn"); await W(700); chk(t1 == "light" and await ev("document.documentElement.dataset.theme") == "dark", "主题：跟随系统 → 浅色 → 深色"); await pg.click("#themeBtn"); await W(600)
    # 今天：范围、图例、悬停、清单
    await go(pg, R + "index.html"); await pg.click('#rg [data-k="30d"]'); await W(1200); chk("近 30 天" in await T("#ro .l") and "range=30d" in pg.url and await pg.locator(".hov").count() == 30, "今天：换成 30 天，读数和图一起变")
    await pg.click(".cal-b"); await W(200); await pg.click('.tr-pop [data-d] >> nth=2'); await pg.click('.tr-pop [data-d] >> nth=8'); await pg.click("[data-ok]"); await W(700); chk("月" in await T(".cal-b"), "今天：日历选任意起止日")
    await pg.click(".legend2 button >> nth=0"); chk(await pg.get_attribute(".legend2 button >> nth=0", "aria-pressed") == "false", "图表：点图例隐藏"); await pg.hover(".hov >> nth=2"); await W(200); chk(await cls(".ctip", "on"), "图表：悬停出明细")
    await pg.click('[data-k="1"].tick'); await W(100); chk("做完 2 件" in await T("#tdN"), "清单：点圆圈标成做完"); await undo(); chk("做完 1 件" in await T("#tdN"), "清单：能撤销")
    await pg.fill("#tdI", "背 20 个单词"); await K("Enter"); await W(100); chk("背 20 个单词" in await T("#td"), "清单：自己加一件")
    await go(pg, R + "index.html")
    await pg.click("#ch .hov >> nth=1")
    await pg.wait_for_selector("#ttl")
    chk("12 月 17 日" in await T("#ttl"), "今天：点学习时长打开那一天的日历")
    # 右键盘换行
    await go(pg, R + "market.html"); t = await T("#det h2"); await K("ArrowDown"); await W(80); chk(await T("#det h2") != t and await cls("#det", "dp-in"), "列表：↓ 换选中，详情淡入")
    await pg.click(".more-btn"); await W(200); chk(await vis("#fl"), "筛选：更多筛选展开"); await pg.click(".fmore .cbx input"); await pg.keyboard.type("李"); await W(100); await K("Enter"); await W(500); chk(await T(".more-btn .cnt") == "1" and "李安" in await T("#tb tr.click >> nth=0"), "下拉：打字筛选、回车选中")
    # 日历：拖动、视图
    await go(pg, R + "calendar.html"); e = pg.locator(".ev.linalg >> nth=0"); bx = await e.bounding_box(); await pg.mouse.move(bx["x"] + 30, bx["y"] + 10); await pg.mouse.down(); await pg.mouse.move(bx["x"] + 40, bx["y"] - 60, steps=6); await pg.mouse.move(bx["x"] + 30, bx["y"] - 94, steps=6); await pg.mouse.up(); await W(150)
    chk("改到 17:" in await toast(), "日历：拖着改时间 " + await toast()); await undo(); chk(await pg.locator(".ev.linalg[aria-label*='19:00']").count() == 1, "日历：撤销回原来的时间")
    await pg.click('#vw [data-v="month"]'); await W(200); chk(await pg.locator(".mc2").count() == 35 and "view=month" in pg.url, "日历：月视图"); await pg.go_back(); await W(300); chk(await vis("#wk"), "浏览器后退：回到周视图")
    # 编辑课程：拖动排序
    await go(pg, R + "editor.html"); t = await T("#tb tr >> nth=0 >> b"); await pg.drag_and_drop("#tb tr >> nth=0 >> .grip", "#tb tr >> nth=2 >> b", target_position={"x": 10, "y": 20}); await W(200); chk(await T("#tb tr >> nth=2 >> b") == t or await T("#tb tr >> nth=1 >> b") == t, "编辑：拖着手柄换位置"); await pg.click("#submit"); await W(200); chk("还没有内容" in await toast(), "编辑：有空的课时不让提交，并跳到那一节")
    # 学习：答对三道过关
    await go(pg, R + "study.html"); await pg.fill("#a2", "3"); await K("Enter"); await W(100); chk(await T("#okN") == "2 / 3", "学习：答对一道进度往前走"); await K("Enter"); await W(400); await K("1"); await W(1500); chk(await vis(".done-b") and await cls(".stepbar button:nth-child(4)", "now"), "学习：三道答对算掌握，打开下一关")
    await go(pg, R + "study.html#doc"); n = await pg.locator("#docBody [data-a]").count(); await pg.click("#docBody .mk-g >> nth=0"); await W(150); await pg.click(".menu2 .danger"); await W(100); m = await pg.locator("#docBody [data-a]").count(); await undo(); chk(m == n - 1 and await pg.locator("#docBody [data-a]").count() == n, "学习：去掉划线能撤销"); await pg.click(".toc a >> nth=2"); await W(100); chk("1.3" in await T("#docBody h3"), "学习：点目录换一节"); await pg.click(".toc a >> nth=1"); chk("1.2" in await T("#docBody h3"), "学习：换回来内容还在")
    await go(pg, R + "study.html#video"); await pg.click("#play"); w0 = await T("#tt2"); await W(900); chk(await T("#tt2") != w0, "学习：视频播放进度走"); await pg.click("#play")
    # 问导师：逐字、停下
    await go(pg, R + "ask.html"); await pg.fill("#ta", "为什么"); await K("Enter"); await W(1000); chk("停下" in await T("#send") and await cls(".msg:last-child .bd", "typing-on"), "问导师：逐字写出来，能停"); await pg.click("#send"); await W(150); chk("停在这里" in await T("#thread"), "问导师：停下后保留写了的部分")
    await pg.fill("#ta", "看看@错"); await W(150); chk(await vis(".at.on"), "问导师：@ 弹出资料"); await K("Enter"); chk("错题" in await T("#cx"), "问导师：回车带上")
    await pg.hover(".conv >> nth=3"); await pg.click(".conv >> nth=3 >> .ib"); await W(150); await pg.click(".menu2 .danger"); await W(100); chk(await T("#cn") == "23", "对话记录：删除"); await undo(); chk(await T("#cn") == "24", "对话记录：撤销")
    # 复制
    await pg.click('.msg .tools [data-k="copy"] >> nth=0'); await W(100); chk(await cls('.msg .tools [data-k="copy"]', "done") and "0/0" in await ev("navigator.clipboard.readText()"), "复制：变成对勾，内容对")
    # 平台管理
    await go(pg, R + "admin.html"); chk(await pg.is_disabled("#pass"), "审核：没看完不能通过"); await pg.check("[data-c] >> nth=2"); await pg.click("#pass"); await W(500); chk(await pg.locator("#tb tr.click").count() == 2, "审核：通过后移出列表"); await undo(); chk(await pg.locator("#tb tr.click").count() == 3, "审核：能撤销")
    await pg.click('#tabs [data-t="users"]'); await W(200); chk("共 412" in await T("#uft"), "账号：412 个真分页"); await pg.fill(".jump input >> visible=true", "15"); await K("Enter"); await W(500); chk(await T("#uft .pager .on") == "15", "分页：跳到第 15 页")
    # 状态：加载、出错、重试
    for f in ["index", "learning", "mistakes", "library", "market", "calendar", "mine", "admin", "partners", "kb", "editor"]:
      await go(pg, R + f + ".html"); await pg.click('.proto [data-s="error"]'); await W(80); er = await vis("[data-retry]"); await pg.click("[data-retry] >> visible=true"); await W(100); lo = await cls("body", "boot"); await W(900)
      chk(er and lo and not await cls("body", "boot") and not await vis("[data-retry]"), f"{f}：出错有重试，重试先占位再出内容"); chk(await pg.locator('.proto [data-s="empty"]').count() == 1, f"{f}：有空状态")
    # 减少动效
    c2 = await b.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce"); q = await c2.new_page(); q.on("pageerror", lambda e: errs.append("calm " + str(e)))
    for f in ["index", "study", "ask", "login", "paper"]:
      await q.goto(R + f + ".html"); await q.wait_for_timeout(300); chk(await q.evaluate("document.getAnimations().filter(a => a.playState === 'running' && a.timeline instanceof DocumentTimeline).length") == 0, f"减少动效：{f} 没有在动的")
    # 手机
    m = await b.new_context(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True); mp = await m.new_page(); mp.on("pageerror", lambda e: errs.append("m " + str(e)))
    for f in ["index", "learning", "mistakes", "library", "library.html#kb", "market", "mine", "mine.html#rep", "admin", "admin.html#users", "admin.html#quota", "calendar", "calendar.html?view=month", "partners", "kb", "editor", "settings", "ask", "paper", "writing", "study", "study.html#video", "study.html#book", "login"]:
      await go(mp, R + (f if ".html" in f else f + ".html")); w = await mp.evaluate("document.documentElement.scrollWidth"); s = await mp.evaluate("[...document.querySelectorAll('.btn, .fsel, .cbx, .pager button')].filter(e => e.offsetParent && !e.closest('td, .dsec, .composer, .proto, .tools') && e.offsetHeight < 30).length"); chk(w <= 375, f"手机：{f} 不横向溢出 ({w})")
    await go(mp, R + "library.html"); await mp.tap("#tb tr.click >> nth=1"); await mp.wait_for_timeout(350); chk(await mp.evaluate("document.body.classList.contains('sheet-on')"), "手机：点卡片弹出详情"); await mp.go_back(); await mp.wait_for_timeout(350); chk(not await mp.evaluate("document.body.classList.contains('sheet-on')") and "library" in mp.url, "手机：返回手势先关详情")

    chk(not errs, f"没有脚本错误 {errs[:4]}"); await b.close()
  print(f"通过 {len(ok)} / {len(ok) + len(bad)}")
  for x in bad: print("✗", x)
asyncio.run(main())
raise SystemExit(1 if bad else 0)
