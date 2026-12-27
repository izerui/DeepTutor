import asyncio
from playwright.async_api import async_playwright
R = __import__("pathlib").Path(__file__).resolve().parents[1].as_uri() + "/"
ok = []; bad = []
def chk(c, m): (ok if c else bad).append(m)

SEL = """(sel) => { const el = document.querySelector(sel); const t = [...el.querySelectorAll('*')].map(n=>n.firstChild).find(n => n && n.nodeType===3 && n.textContent.trim().length>12) || el.firstChild;
  const r = document.createRange(); r.setStart(t, 0); r.setEnd(t, Math.min(8, t.textContent.length)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }"""

async def go(pg, url):
  """打开页面，等占位换成内容再往下走"""
  await pg.goto(url); await pg.wait_for_timeout(450)

async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); errs = []
    ctx = await b.new_context(viewport={"width": 1440, "height": 900})
    pg = await ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(pg.url + " " + str(e)))
    ev = lambda js, *a: pg.evaluate(js, *a)
    vis = pg.is_visible

    # 登录
    await go(pg, R + "login.html")
    await pg.click("#go"); chk(await ev("document.querySelectorAll('.fld.bad').length") > 0, "登录：空表单提交时标红")
    await pg.fill("#em", "lin@example.com"); await pg.fill("#pw", "abc12345")
    await pg.click('.proto [data-s="bad"], .proto button >> nth=1'); await pg.click("#go"); await pg.wait_for_timeout(1500)
    chk(await vis("#alert"), "登录：密码不对时出提示")
    await pg.click("#eye"); chk(await pg.get_attribute("#pw", "type") == "text", "登录：显示密码")
    await pg.click("#toReg"); chk("注册" in (await pg.text_content("#go")), "登录：切到注册")

    # 未开通 AI
    await go(pg, R + "ask.html?ai=off")
    chk(await ev("document.body.classList.contains('ai-off')"), "未开通 AI：body 打上标记")
    chk(await vis("#aiNote") and not await vis("#ft textarea, .composer textarea >> nth=0"), "未开通 AI：问导师页显示说明，不显示输入框")
    chk(await vis(".sb-ai"), "未开通 AI：左栏有说明")
    await go(pg, R + "index.html"); chk(await ev("document.body.classList.contains('ai-off')"), "未开通 AI：换页后仍然生效")
    await go(pg, R + "index.html?ai=on"); chk(not await ev("document.body.classList.contains('ai-off')"), "?ai=on 恢复")

    # 学习伙伴
    await go(pg, R + "partners.html")
    n0 = await pg.locator("#tb tr.click").count(); chk(n0 >= 3, "伙伴：列表有内容")
    await pg.click("#tb tr.click >> nth=1"); chk(await vis("#det h2"), "伙伴：点行出详情")
    await pg.click("#newP"); chk(await vis("#wiz"), "伙伴：新建向导打开")
    await pg.fill("#wiz input >> nth=0", "测试伙伴")
    for _ in range(3): await pg.click("#wzN")
    chk("建好" in (await pg.text_content("#wzN")), "伙伴：向导走到最后一步")
    await pg.click("#wzN"); await pg.wait_for_timeout(300); chk(not await vis("#wiz"), "伙伴：建好后关闭向导")
    chk("测试伙伴" in (await pg.text_content("#tb")), "伙伴：新伙伴出现在列表")
    await pg.click('#tabs button >> nth=2'); chk(await vis("#t-groups"), "伙伴：切到群组")
    await go(pg, R + "partners.html#new"); await pg.wait_for_timeout(200); chk(await vis("#wiz"), "伙伴：#new 打开向导")

    # 编辑课程
    await go(pg, R + "editor.html")
    t0 = await pg.text_content("#tb tr.click >> nth=1 >> b")
    chk(await pg.is_disabled("#tb tr.click >> nth=0 >> .up"), "编辑：第一节上移按钮禁用")
    await pg.click("#tb tr.click >> nth=1 >> .up"); chk(await pg.text_content("#tb tr.click >> nth=0 >> b") == t0, "编辑：上移一节")
    await pg.click("#tb tr.click >> nth=2"); chk(await vis("#det"), "编辑：点课时出详情")
    await pg.click('#tabs button >> nth=1'); chk(await vis("#t-intro") and not await vis("#det"), "编辑：切到介绍页签，详情栏收起")
    await pg.click('#tabs button >> nth=3'); await pg.fill("#annT", "下周更新第 3 节"); await pg.click("#annGo")
    chk("下周更新第 3 节" in (await pg.text_content("#annL")), "编辑：发公告")

    # 写作
    await go(pg, R + "writing.html")
    await ev(SEL, "#body"); await pg.wait_for_timeout(200); chk(await vis("#pop"), "写作：选中文字出浮层")
    await pg.click('#pop [data-a="clear"]'); await pg.wait_for_timeout(1200); chk(await vis("#r-ai") or await vis("#aiRes"), "写作：改写结果出现在侧栏")

    # 练习卷
    await go(pg, R + "paper.html")
    await pg.click(".ch >> nth=0"); chk(await ev("document.querySelectorAll('#grid a.ans').length") >= 1, "练习卷：答题卡记一题")
    await pg.click("#sub"); chk(await vis("#cf"), "练习卷：有题没答时确认")
    await pg.click("#cfGo"); await pg.wait_for_timeout(300)
    chk(await ev("document.body.classList.contains('done')"), "练习卷：交卷后进入结果")
    chk("/ 8" in (await pg.text_content("#sc")), "练习卷：显示得分")

    # 学习：试读、审核、文档、视频、书
    await go(pg, R + "study.html?trial=1#course")
    chk(await vis("#mode") and "加入" in (await pg.text_content("#mode")), "学习：试读横幅")
    chk(await ev("!!document.querySelector('.sb-item.on[href*=\"market\"], .sb a.on[href*=\"market\"]')"), "学习：试读时左栏高亮学习市场")
    await go(pg, R + "study.html?review=1#course"); chk("审核" in (await pg.text_content("#mode")), "学习：审核预览横幅")
    await go(pg, R + "study.html#doc")
    await ev(SEL, ".view.on .prose"); await pg.wait_for_timeout(200)
    chk(await vis("body > .pop.on"), "学习：文档选中文字出浮层")
    n = await ev("document.querySelectorAll('.mk-y').length")
    await pg.click('body > .pop [data-a="n"]'); await pg.wait_for_timeout(200)
    chk(await ev("document.querySelectorAll('.mk-y').length") == n + 1 and await vis("#newNote"), "学习：写批注时划线并打开批注框")
    await pg.fill("#newNote textarea", "测试批注"); await pg.click("#nOk"); chk("测试批注" in (await pg.text_content("#notes")), "学习：保存批注")
    await go(pg, R + "study.html#video"); await pg.wait_for_timeout(600)
    c = await pg.locator(".cue").count(); chk(c > 3, "学习：视频有字幕")
    await pg.click(".cue >> nth=3"); chk("on" in (await pg.get_attribute(".cue >> nth=3", "class")), "学习：点字幕跳转")
    await go(pg, R + "study.html#book")
    await pg.fill("#ang", "90"); await ev("document.querySelector('#ang').dispatchEvent(new Event('input'))")
    chk("特征向量" in (await pg.text_content("#rd")) and "重合" in (await pg.text_content("#rd")), "学习：书里图形转到 90° 认出特征向量")
    await pg.click('#bq button[data-v="1"]'); chk(await vis("#bqr"), "学习：书里小测有反馈")

    # 我的学习：知识点地图
    await go(pg, R + "learning.html")
    await pg.click(".kopen >> nth=0"); await pg.wait_for_timeout(200)
    chk(await pg.locator("#det .kd").count() > 5, "我的学习：知识点地图")
    await pg.hover("#det .kd >> nth=2"); await pg.click("#det .kd >> nth=2"); chk(len((await pg.text_content("#knm") or "").strip()) > 0, "我的学习：点知识点显示名字")

    # 错题本 #paper
    await go(pg, R + "mistakes.html#paper"); await pg.wait_for_timeout(200)
    chk(await vis('a[href="paper.html"] >> nth=0'), "错题本：#paper 切到练习卷")

    # 资料库 / 知识库
    await go(pg, R + "library.html#kb"); await pg.wait_for_timeout(200)
    chk(await vis("#kbx"), "资料库：知识库页签显示引擎和外部知识源")
    hc = await ev("document.querySelectorAll('#th th').length"); rc = await ev("document.querySelectorAll('#tb tr.click:first-child td').length")
    chk(hc == rc, f"资料库：知识库表头和行列数一致 ({hc}/{rc})")
    await pg.click("#tb tr.click >> nth=2"); chk(await vis("text=看任务日志"), "资料库：出错的知识库有重试和日志")
    await pg.click('#tabs button >> nth=0'); chk(not await vis("#kbx"), "资料库：别的页签不显示引擎面板")
    await go(pg, R + "library.html#kb"); await pg.wait_for_timeout(200)
    await pg.click("#det a[href^='kb.html']"); await pg.wait_for_load_state()
    chk(pg.url.endswith("kb.html"), "资料库：打开知识库进入详情页")
    await pg.wait_for_timeout(450); await pg.click("#tb tr.click >> nth=4"); chk(await vis("#toLog"), "知识库：正在整理的资料可看日志")
    await pg.click("#toLog"); chk(await vis("#t-log") and not await vis("#det"), "知识库：跳到任务日志，详情栏收起")
    await pg.click('#tabs [data-t="try"]'); await pg.wait_for_timeout(800); chk(await pg.locator(".hit").count() == 3, "知识库：试查出 3 段")
    await pg.click('#tabs [data-t="ver"]'); await pg.click("#vers [data-k='1']"); chk("正在用" in (await pg.text_content("#vers .row >> nth=1")), "知识库：切换索引版本")
    await pg.click('#tabs [data-t="docs"]'); await pg.fill("#q", "没有"); await pg.wait_for_timeout(400); chk(await vis("text=没找到「没有」"), "知识库：搜不到时提示")
    await go(pg, R + "kb.html?ro=1"); chk(not await vis("#add") and await pg.locator("#tabs button").count() == 3, "知识库：只读时没有加资料和设置")

    # 手机底栏
    m = await b.new_page(viewport={"width": 375, "height": 812}); m.on("pageerror", lambda e: errs.append("m " + str(e)))
    await go(m, R + "index.html"); chk(await m.is_visible(".tabbar"), "手机：底部五个入口")
    await m.click('.tabbar a[href="mistakes.html"]'); await m.wait_for_load_state(); chk(m.url.endswith("mistakes.html"), "手机：底栏跳到错题本")
    chk(await m.evaluate("!!document.querySelector('.tabbar a.on[href=\"mistakes.html\"]')"), "手机：底栏高亮当前页")
    await go(m, R + "kb.html"); await m.click("#tb tr.click >> nth=1"); await m.wait_for_timeout(300)
    chk(await m.evaluate("document.body.classList.contains('sheet-on')"), "手机：知识库点行弹出详情")
    w = await m.evaluate("document.documentElement.scrollWidth"); chk(w <= 375, f"手机：知识库页没有横向溢出 ({w})")

    # 死链：新页面里不该有指向未画页面的链接
    for f in ["login", "partners", "editor", "writing", "paper", "kb", "study", "library", "learning", "mistakes"]:
      await go(pg, R + f + ".html")
      dead = await ev("[...document.querySelectorAll('a[href$=\".html\"], a[href*=\".html#\"], a[href*=\".html?\"]')].map(a=>a.getAttribute('href').split(/[#?]/)[0]).filter(h=>!DT_DRAWN().includes(h))".replace("DT_DRAWN()", "(window.DT&&DT.DRAWN||['login.html','partners.html','editor.html','writing.html','paper.html','kb.html','index.html','learning.html','study.html','mistakes.html','ask.html','library.html','market.html','calendar.html','mine.html','settings.html','admin.html'])"))
      chk(not dead, f"{f}：没有指向未画页面的链接 {sorted(set(dead))}")

    chk(not errs, f"无脚本错误 {errs[:3]}")
    await b.close()
  print(f"通过 {len(ok)} / {len(ok)+len(bad)}")
  for x in bad: print("✗", x)

asyncio.run(main())
raise SystemExit(1 if bad else 0)
