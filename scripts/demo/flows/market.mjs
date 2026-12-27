// 作者上架 → 管理员审核 → 学习者在市场加入并学习 → 作者看学习报告。
import { FRONT, Flow, T, json } from "../lib.mjs";

const QUESTIONS = [
  { question: "f(x)=x² 的导数是？", question_type: "choice", options: { A: "x", B: "2x", C: "x²" },
    correct_answer: "B", explanation: "幂函数求导：把指数乘到前面，指数减一。", points: 1 },
  { question: "常数函数 f(x)=5 的导数是？", question_type: "choice", options: { A: "0", B: "5", C: "1" },
    correct_answer: "A", explanation: "常数不随 x 变化，导数为 0。", points: 1 },
];
const LISTING = { title: "导数入门十分钟", summary: "从定义到幂函数求导，配两道小练习。",
  stages: ["postgrad_exam"], subjects: ["postgrad_exam.public.math1"], difficulty: "beginner", tags: ["导数", "高数"] };

export async function marketFlow({ admin, author, learner }) {
  const flow = new Flow("market", "上架、审核、加入、看报告",
    "作者把做好的课程上架，管理员审核通过后，学习者在学习市场里加入学习；作者随后在学习报告里看到学习者的进度。");
  flow.link("loop", "学习者在课程里做的题，会进入自己的题库，进入学习闭环");
  let courseId = "";
  try {
    // Setup, off camera: the author's course with one practice set lesson, submitted for review.
    const created = await json(await author.api.post(`${FRONT}/api/practice-sets`, { data: { title: "导数小练习" } }));
    const setId = created.set.id;
    await json(await author.api.put(`${FRONT}/api/practice-sets/${setId}`, { data: { questions: QUESTIONS } }));
    await json(await author.api.post(`${FRONT}/api/practice-sets/${setId}/publish`));
    const course = await json(await author.api.post(`${FRONT}/api/tasks/courses`, { data: { title: LISTING.title } }));
    courseId = course.course.id;
    await json(await author.api.put(`${FRONT}/api/tasks/courses/${courseId}`, { data: { description: LISTING.summary } }));
    await json(await author.api.post(`${FRONT}/api/tasks/courses/${courseId}/practice-sets`, { data: { set_id: setId } }));
    await json(await author.api.post(`${FRONT}/api/tasks/courses/${courseId}/publish`));
    await json(await author.api.put(`${FRONT}/api/catalog/listings/course/${courseId}`, { data: LISTING }));
    await json(await author.api.post(`${FRONT}/api/catalog/listings/course/${courseId}/submit`));

    const page = await flow.open(author);
    await flow.visit("/mine");
    await flow.say("作者「小王」做好了一门课《导数入门十分钟》，里面有一套练习，已经提交上架。", { feature: "我做的" });

    await flow.loginAs(admin);
    await flow.visit("/admin/review");
    const row = page.getByTestId("review-row").filter({ hasText: author.username }).first();
    await row.waitFor();
    await flow.say("管理员打开「上架审核」，看到这门课在等待审核。作者第一次上架都要经过这一步。", { feature: "管理员 · 上架审核" });
    await flow.click(row);
    await flow.click(page.getByRole("button", { name: T("Approve listing"), exact: true }).first());
    await page.waitForTimeout(1500);
    await flow.say("管理员点「通过」，课程就出现在学习市场里了。");

    await flow.loginAs(learner);
    await flow.visit("/market");
    await flow.say("学习者「小林」打开学习市场，按学段、学科筛选或直接搜索。", { feature: "学习市场" });
    await flow.click(page.getByTestId("market-row").filter({ hasText: LISTING.title }).first());
    await page.waitForTimeout(1500);
    await flow.say("点一门课，右侧就能看到简介、分类和里面有什么。");
    await flow.click(page.locator("aside.dt-detail").getByRole("button", { name: /加入学习/ }).first());
    await page.waitForTimeout(2000);
    await flow.say("点「加入学习」，这门课就进了小林的课程列表。", { feature: "我的学习 · 课程" });

    await flow.visit("/tasks");
    await flow.click(page.getByTestId("learner-course").filter({ hasText: LISTING.title }).first());
    await page.getByText("导数小练习", { exact: true }).last().waitFor();
    await flow.say("在「我的学习 · 课程」里能看到这门课和它的课时。");
    await flow.click(page.getByRole("link", { name: T("Start learning"), exact: true }).or(page.getByRole("button", { name: T("Start learning"), exact: true })).first());
    await page.waitForTimeout(2500);
    await flow.click(page.getByRole("link", { name: /打开「导数小练习」/ }).or(page.getByRole("button", { name: /打开「导数小练习」/ })).first());
    await page.waitForTimeout(3000);
    await flow.say("打开练习课时开始做题。", { feature: "练习卷" });
    // First answer right, second wrong (the right one is A. 0).
    for (const [index, answer] of [[0, "2x"], [1, "5"]]) await flow.click(page.getByTestId("paper-question").nth(index).locator("label").filter({ hasText: answer }).last());
    await flow.say("选好答案：第一题选 2x（对），第二题选 5（错）。右边的答题卡记着做到哪、用了多久。", { hold: 2200 });
    const submit = page.getByRole("button", { name: T("Submit"), exact: true }).first();
    await flow.click(submit);
    const confirm = page.getByRole("button", { name: T("Submit"), exact: true }).last();
    if (await confirm.isVisible().catch(() => false) && (await page.getByRole("dialog").count())) await flow.click(confirm);
    await page.waitForTimeout(2500);
    await flow.say("提交后马上看到成绩和解析。第二题故意答错了。", { feature: "练习和错题" });

    await flow.loginAs(author);
    await flow.visit(`/reports?kind=course&id=${encodeURIComponent(courseId)}`);
    await page.getByText(learner.username).first().waitFor();
    await flow.say("作者打开这门课的「学习报告」：谁加入了、做到哪、练习得了几分，都能看到。", { feature: "学习报告", hold: 3500 });
    await flow.say("报告只读，只包含学习者在这门课里的情况；他私下学了什么、聊了什么，作者看不到。", { hold: 3500 });
    return await flow.finish();
  } catch (error) {
    return await flow.finish(error);
  }
}
