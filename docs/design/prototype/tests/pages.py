"""逐页检查：两套主题、各档宽度没有横向溢出和脚本报错；主题换页后仍记得；减少动效时照常能看。"""
import asyncio
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
WIDTHS = [1920, 1440, 1280, 1080, 860, 768, 640, 375]
VIEWS = sorted(p.name for p in ROOT.glob("*.html")) + [
    "study.html#course", "study.html#doc", "study.html#video", "study.html#book", "mine.html#rep", "ask.html?ai=off"]
bad = []


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for theme in ("light", "dark"):
            ctx = await browser.new_context(color_scheme=theme, reduced_motion="reduce")
            page = await ctx.new_page()
            now = {"v": ""}
            page.on("pageerror", lambda e: bad.append(f"{theme} {now['v']} 脚本报错：{e}"))
            for view in VIEWS:
                now["v"] = view
                await page.set_viewport_size({"width": 1440, "height": 900})
                await page.goto("about:blank")
                await page.goto(f"{ROOT.as_uri()}/{view}")
                await page.wait_for_timeout(80)
                if await page.evaluate("document.documentElement.dataset.theme") != theme:
                    bad.append(f"{view} 没有跟随系统主题 {theme}")
                for width in WIDTHS:
                    await page.set_viewport_size({"width": width, "height": 900})
                    over = await page.evaluate("document.documentElement.scrollWidth - innerWidth")
                    if over > 0:
                        bad.append(f"{theme} {view} {width}：横向溢出 {over}px")
            await ctx.close()
        page = await browser.new_page(color_scheme="light")
        await page.goto(f"{ROOT.as_uri()}/index.html")
        await page.evaluate("DTTheme.set('dark')")
        await page.goto(f"{ROOT.as_uri()}/market.html")
        if await page.evaluate("document.documentElement.dataset.theme") != "dark":
            bad.append("换页后没记住选过的主题")
        await browser.close()
    print(f"{len(VIEWS)} 个画面 × 2 套主题 × {len(WIDTHS)} 档宽度，问题 {len(bad)} 个")
    for b in bad:
        print("✗", b)


asyncio.run(main())
raise SystemExit(1 if bad else 0)
