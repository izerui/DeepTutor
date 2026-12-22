// 学习闭环：精通之路答错 → 错题进题库 → 「我的科目」和「我的学习」的科目卡片提醒 → 复习对了 → 精通之路记下复习 → 下一步回到继续学习。
import { FRONT, Flow, T, json } from "../lib.mjs";
import fs from "node:fs";
import path from "node:path";

export async function loopFlow({ learner }) {
  const flow = new Flow("loop", "学习闭环：答错、进错题本、复习、过关",
    "在精通之路里答错一道题，它自动进入练习题库；「我的科目」和「我的学习」里的科目卡片会提醒先处理它；复习对了以后，精通之路记下这次复习，下一步回到继续学习。");
  flow.link("market", "从市场加入的课程里做错的题，也走这条路");
  flow.link("chat", "学习时随时可以在聊天里追问");
  const api = learner.api;
  try {
    // Setup, off camera: a one-point path and a personal subject (科目) that holds it.
    const topic = await json(await api.post(`${FRONT}/api/mastery-paths/topics`, {
      data: { name: "导数入门", goal: "掌握导数的基本计算",
        modules: [{ name: "导数", knowledge_points: [{ name: "幂函数求导", type: "memory" }] }] },
    }));
    const pathId = topic.path_id;
    const kpId = topic.map.modules[0].knowledge_points[0].id;
    fs.writeFileSync(path.join(process.env.STAGE, "kp.txt"), kpId);
    const course = await json(await api.post(`${FRONT}/api/courses`, { data: { name: "高等数学" } }));
    const courseId = course.id || course.course?.id;
    await json(await api.post(`${FRONT}/api/courses/${courseId}/resources`, {
      data: { kind: "mastery_path", ref_id: pathId, label: "导数入门" },
    }));

    const page = await flow.open(learner);
    const courseState = async () => json(await api.get(`${FRONT}/api/courses/${courseId}/state`));
    const NEXT = {
      practice_review: "「推荐下一步」变成了到期复习：先把到期的错题复习掉，再学新内容。",
      open_mistakes: "「推荐下一步」变成了未解决的错题：先处理它们，再学新内容。",
    };

    // The ranked next step is shown on the subject card in "My subjects"; the
    // way into it is the subject page's "Today's list".
    const card = page.getByTestId("subject-card").filter({ hasText: "高等数学" }).first();
    const showNext = async () => {
      await flow.visit("/courses");
      const ready = card.getByText(T("Recommended next"));
      if (!await ready.waitFor({ timeout: 60000 }).then(() => true, () => false)) {
        const html = await page.evaluate(() => document.body?.innerHTML || "").catch(() => "");
        console.log(`DIAG /courses blank after 60s: body ${html.length} chars: ${html.replace(/\s+/g, " ").slice(0, 1500)}`);
        await page.reload({ waitUntil: "load" });
        await ready.waitFor({ timeout: 240000 });
      }
      await card.scrollIntoViewIfNeeded();
    };
    await showNext();
    await flow.say("小林给自己建了一个科目「高等数学」，里面挂着精通之路「导数入门」。科目卡片上的「推荐下一步」是继续学这条路。", { feature: "科目 · 下一步", hold: 3500 });
    await flow.click(card.getByRole("link", { name: T("Start studying this subject"), exact: true }));
    await flow.click(page.getByRole("button", { name: T("Today's list"), exact: true }).first());
    const list = page.getByRole("dialog");
    await list.getByRole("button", { name: T("Continue"), exact: true }).first().waitFor({ timeout: 30000 });
    await flow.say("进入科目页，打开「今天的清单」，第一项就是继续这条精通之路。", { hold: 3000 });
    await flow.click(list.getByRole("button", { name: T("Continue"), exact: true }).first());
    const box = page.locator("textarea").first();
    await box.waitFor({ timeout: 240000 });
    // "Keep going" pre-fills the composer once the session loads; clear it so
    // the question below is what gets sent.
    await page.waitForFunction(() => (document.querySelector("textarea")?.value || "").length > 0, null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await box.fill("");
    await flow.say("点「继续」进入精通之路的学习对话，导师在这里讲解和出题。", { feature: "精通之路" });
    await flow.send("请出一道题考考我");
    await page.getByText("x 的四次方在 x=1 处的导数是多少？").last().waitFor({ timeout: 120000 });
    await page.waitForTimeout(1500);
    await flow.say("导师出了一道选择题：x⁴ 在 x=1 处的导数是多少？");
    // Options are shown in shuffled order, so find "3" by its body, not its letter.
    const wrong = page.getByRole("button", { name: /^[AB]\s*3$/ }).last();
    const submit = page.getByRole("button", { name: T("Submit"), exact: true }).last();
    await flow.click(wrong);
    await page.waitForTimeout(500);
    if (!await submit.isEnabled()) await flow.click(wrong);
    await flow.click(submit);
    await page.waitForTimeout(6000);
    await flow.say("小林选了 3，答错了（正确是 4）。这次作答被记下，同时开了一条错题。", { feature: "练习题库" });

    let entry;
    for (let i = 0; i < 60 && !entry; i++) {
      const bank = await json(await api.get(`${FRONT}/api/question-notebook/entries?course_id=${courseId}`));
      entry = bank.items.find((item) => item.knowledge_point_id === kpId && !item.resolved);
      if (!entry) await page.waitForTimeout(500);
    }
    if (!entry) throw new Error("The mistake did not reach the subject's question bank");

    await flow.visit("/learning/practice");
    await flow.click(page.getByRole("navigation", { name: T("Practice") }).getByRole("button", { name: new RegExp(`^${T("Mistakes")}`) }));
    await page.getByText("x 的四次方在 x=1 处的导数是多少？").first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    await flow.say("打开「练习 → 错题」，这道错题已经自动进了题库，还连着它的知识点，不用手抄。", { feature: "练习和错题", hold: 3500 });

    const next = (await courseState()).next_steps[0];
    if (!NEXT[next.kind]) throw new Error(`The subject's next step did not move to the mistake (${next.kind})`);
    await showNext();
    await page.waitForTimeout(1500);
    await flow.say(`回到「我的科目」，科目「高等数学」卡片上的${NEXT[next.kind]}`, { feature: "科目 · 下一步", hold: 3800 });

    await flow.visit("/learning");
    await page.waitForTimeout(3000);
    await flow.say("「我的学习」里的科目卡片同样提醒：先把这道错题处理掉。", { feature: "我的学习" });

    // The review itself goes through the API: a new mistake only enters the
    // daily review queue the next day, which a recording cannot wait for.
    const requestId = `demo-review-${Date.now()}`;
    const question = await json(await api.get(`${FRONT}/api/question-notebook/practice/questions/${entry.id}`));
    await json(await api.post(`${FRONT}/api/question-notebook/practice/questions/${entry.id}/review`, {
      data: { request_id: requestId, version: question.state.version, rating: "good", answer: entry.correct_answer },
    }));
    const after = (await json(await api.get(`${FRONT}/api/question-notebook/entries?course_id=${courseId}`)))
      .items.find((item) => item.id === entry.id);
    if (!after?.resolved) throw new Error("The reviewed mistake was not resolved");
    const objective = (await json(await api.get(`${FRONT}/api/mastery-paths/progress/${pathId}/objectives/${kpId}`))).objective;
    if (!objective.evidence.some((item) => item.evidence_id === `practice:${requestId}`)) {
      throw new Error("The practice review did not reach the mastery path");
    }
    await flow.visit("/learning/practice");
    await flow.say("（新错题要到第二天才进复习队列，演示里直接提交了一次答对的复习。）复习答对并评「掌握了」，这道错题就结案了。", { hold: 3800 });

    await flow.visit(`/learning/mastery/${pathId}`);
    await flow.click(page.getByText("幂函数求导").last());
    await page.waitForTimeout(3000);
    await flow.say("回到精通之路，打开这个知识点：练习里的这次复习已记进它的作答记录，算作复习证据，不会再为同一个点单独排一次复习。", { feature: "精通之路 · 复习", hold: 4000 });

    const finalNext = (await courseState()).next_steps[0];
    await showNext();
    await page.waitForTimeout(1500);
    await flow.say(finalNext.kind === "continue_path"
      ? "科目卡片的「推荐下一步」恢复成继续学这条精通之路。一圈下来，不用自己记该先做什么。"
      : `错题处理完后，科目卡片给出的推荐下一步是：${finalNext.title || finalNext.kind}。`, { hold: 3800 });
    return await flow.finish();
  } catch (error) {
    return await flow.finish(error);
  }
}
