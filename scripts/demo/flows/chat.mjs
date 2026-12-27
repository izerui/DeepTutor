// 聊天：引用回答里的一段追问；选中一段问小老师，主对话不被打断。
import { Flow, T } from "../lib.mjs";

const PASSAGE = "第二步：令 f'(x)=0，解得驻点 x=0。";

async function select(flow, locator) {
  const box = await locator.boundingBox();
  await flow.page.mouse.move(box.x + 2, box.y + box.height / 2, { steps: 12 });
  await flow.page.mouse.down();
  await flow.page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, { steps: 20 });
  await flow.page.mouse.up();
  await flow.page.waitForTimeout(800);
}

export async function chatFlow({ learner }) {
  const flow = new Flow("chat", "问导师：引用追问和小老师",
    "在回答里选中一段，可以把它作为引用带进下一个问题；也可以交给「小老师」在侧边单独讲，主对话不被打断。");
  flow.link("loop", "学习路线的学习对话里同样可以这样追问");
  flow.link("notes", "有用的回答可以收藏，再整理进笔记");
  try {
    const page = await flow.open(learner);
    await flow.visit("/chat");
    await page.locator("textarea").first().waitFor({ timeout: 240000 });
    await page.waitForTimeout(3000);
    await flow.say("打开「问导师」，像平时一样提问。", { feature: "问导师" });
    await flow.send("请讲解 f(x)=x^3 的极值");
    const passage = page.getByText(PASSAGE).first();
    await passage.waitFor({ timeout: 90000 });
    await page.waitForTimeout(1500);
    await flow.say("导师分三步讲完了。小林对第二步有疑问。");

    await select(flow, passage);
    await flow.say("用鼠标选中第二步，弹出一排操作。", { hold: 2000 });
    await flow.click(page.getByRole("button", { name: T("Add to chat"), exact: true }).first());
    await page.waitForTimeout(1200);
    await flow.say("点「添加到对话框」，这段话作为引用挂到了输入框上方。");
    await flow.send("为什么这里要令导数为 0？");
    await page.getByText("收到引用").first().waitFor({ timeout: 90000 });
    await page.waitForTimeout(1500);
    await flow.say("问题连同引用一起发出，引用显示在问题上方，导师知道你问的是哪一步。", { hold: 3500 });

    const again = page.getByText(PASSAGE).first();
    await again.scrollIntoViewIfNeeded();
    await select(flow, again);
    await flow.click(page.getByRole("button", { name: T("Ask Little Tutor"), exact: true }).first());
    await page.waitForTimeout(6000);
    await flow.say("也可以选中后点「问小老师」：侧边开一个小对话专门讲这一处，主对话原样不动。", { feature: "小老师", hold: 3800 });
    return await flow.finish();
  } catch (error) {
    return await flow.finish(error);
  }
}
