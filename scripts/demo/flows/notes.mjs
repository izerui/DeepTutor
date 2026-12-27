// 笔记、收藏、Anki、日历：收藏保留原文 → 加入笔记 → 助手提建议、你确认 → 导出 Anki → 日历排复习。
import fs from "node:fs";
import path from "node:path";
import { FRONT, Flow, T, json } from "../lib.mjs";

export async function notesFlow({ learner }) {
  const flow = new Flow("notes", "收藏、笔记、Anki 和日历",
    "把有用的回答收藏起来（原文不变），再加入笔记整理；笔记里的 AI 助手只提建议，你点了接受才改；整理好的卡片可以导出到 Anki；日历用来给自己排复习时间。");
  flow.link("chat", "收藏的回答来自聊天");
  flow.link("loop", "日历上能看到哪天有复习到期");
  const api = learner.api;
  try {
    // Setup, off camera: a saved chat answer, and a note page with two flash cards.
    const { notebook } = await json(await api.post(`${FRONT}/api/notebooks`, { data: { name: "高数收藏" } }));
    const { record } = await json(await api.post(`${FRONT}/api/notebooks/actions/add-record`, {
      data: { notebook_ids: [notebook.id], record_type: "chat", title: "f(x)=x³ 的极值",
        user_query: "请讲解 f(x)=x^3 的极值",
        output: "第一步：f'(x)=3x²。第二步：令 f'(x)=0，得驻点 x=0。第三步：f'(x) 在 x=0 两侧都非负，所以 x=0 不是极值点。",
        summary: "驻点不一定是极值点" },
    }));
    const note = await json(await api.post(`${FRONT}/api/documents`, {
      data: { title: "导数笔记", blocks: [
        { id: "intro", type: "paragraph", content: "驻点：导数为 0 的点。它不一定是极值点。", children: [] },
        { id: "cards", type: "learning", children: [],
          props: { kind: "flashcards", data: JSON.stringify({ cards: [
            { front: "$x^2$ 的导数？", back: "$2x$" },
            { front: "常数的导数？", back: "$0$" },
          ] }) } },
      ] },
    }));

    const page = await flow.open(learner);
    await flow.visit(`/notebooks/${notebook.id}?record=${record.id}`);
    await page.getByRole("textbox", { name: T("Title (editable)"), exact: true }).waitFor({ timeout: 240000 });
    await flow.say("聊天里有用的回答可以收藏。收藏保留原文，不能改，标题和摘要可以改。", { feature: "收藏" });
    await flow.click(page.getByRole("button", { name: T("Add to a note"), exact: true }));
    const target = page.getByRole("combobox", { name: T("Target page") });
    await target.waitFor();
    await target.selectOption({ label: "导数笔记" }).catch(() => target.selectOption(note.id));
    await flow.say("想整理时点「加入笔记」，选一页笔记放进去。");
    await flow.click(page.getByRole("button", { name: T("Add to a note"), exact: true }).last());
    const open = page.getByRole("link", { name: T("Open note"), exact: true });
    await flow.click(open);
    const editor = page.locator(".bn-editor[contenteditable=true]");
    await editor.waitFor({ timeout: 240000 });
    await page.waitForTimeout(2500);
    await flow.say("笔记按块编辑。收藏的内容作为一张卡片放进来，原文仍在收藏里，可以随时回去看。", { feature: "笔记" });

    await flow.click(page.getByRole("button", { name: T("Ask the tutor"), exact: true }));
    const composer = page.getByRole("textbox", { name: T("Message the tutor"), exact: true });
    await composer.waitFor({ timeout: 90000 });
    await flow.type(composer, "帮我在这一页末尾补一段");
    await composer.press("Enter");
    await page.getByText("我在末尾提了一段补充，请查看后决定是否接受。", { exact: true }).first().waitFor({ timeout: 90000 });
    await page.waitForTimeout(1500);
    await flow.say("打开笔记助手让它帮忙补充。它只提出修改建议，笔记本身还没变。", { feature: "笔记助手", hold: 3200 });
    await flow.click(page.getByRole("button", { name: T("Accept"), exact: true }).first());
    await page.waitForFunction(async ({ front, id }) => {
      const response = await fetch(`${front}/api/documents/${id}`);
      return (await response.json()).content?.includes("判断极值：看导数在驻点两侧是否变号");
    }, { front: FRONT, id: note.id }, { timeout: 30000 });
    await flow.say("你点「接受」后，这段才写进笔记。");

    await flow.click(page.getByRole("button", { name: T("More page actions") }));
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      flow.click(page.getByRole("menuitem", { name: T("Export flashcards (Anki)") })),
    ]);
    const saved = path.join(process.env.STAGE, "demo-anki.txt");
    await file.saveAs(saved);
    if (!fs.readFileSync(saved, "utf8").includes("2x")) throw new Error("The Anki export is missing the cards");
    await flow.say("页面里的记忆卡可以「导出闪卡（Anki）」，下载的文件直接导入 Anki。注意：复习进度不会一起导出。", { feature: "Anki", hold: 3500 });

    await flow.visit("/calendar");
    const newEvent = page.getByRole("button", { name: T("New event"), exact: true });
    await newEvent.waitFor({ timeout: 240000 });
    await flow.say("日历是自己的计划本，平台上到期的复习也会显示在这里。", { feature: "日历" });
    await flow.click(newEvent);
    await flow.type(page.getByRole("textbox", { name: T("Event title") }), "每周导数复习");
    await page.getByRole("combobox", { name: T("Repeat"), exact: true }).selectOption("weekly");
    await flow.say("给自己排一个「每周导数复习」，设成每周重复。", { hold: 2000 });
    await flow.click(page.getByRole("button", { name: T("Save"), exact: true }));
    await page.getByText("每周导数复习").filter({ visible: true }).first().waitFor({ timeout: 30000 });
    await flow.click(page.getByText(T("Week"), { exact: true }).filter({ visible: true }).first());
    await page.getByText("每周导数复习").filter({ visible: true }).first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(1500);
    await flow.say("保存后出现在日历上；日历也能导出，导入手机或电脑的日历。", { hold: 3200 });
    return await flow.finish();
  } catch (error) {
    return await flow.finish(error);
  }
}
