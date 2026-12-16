// Showcase data for side-by-side comparison with docs/design/prototype.
//
//   KEEP=1 SCENARIO="$PWD/scripts/learning_e2e/showcase.mjs" bash scripts/learning_e2e/run.sh
//
// Fills a throwaway stage through the public API only (no model calls), so
// pages that are empty on a fresh stage can be compared with content: notes,
// reading material, market listings, joined courses, open mistakes and a
// learning partner. The first account ("learner") is the administrator, the
// same login the control-state audits use.
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { chromium } = await import(path.join(repo, "web/node_modules/playwright/index.mjs"));
const F = process.env.FRONT;
const PASSWORD = "Temporary-e2e-only-2026!";

const browser = await chromium.launch({ channel: "chrome" });
const json = async (response) => {
  if (!response.ok()) throw new Error(`${response.url()} -> ${response.status()} ${await response.text()}`);
  return response.json();
};
async function session(username) {
  const ctx = await browser.newContext();
  await json(await ctx.request.post(`${F}/api/auth/register`, { data: { username, password: PASSWORD } }));
  await json(await ctx.request.post(`${F}/api/auth/login`, { data: { username, password: PASSWORD } }));
  return ctx.request;
}
const done = [];
async function seed(name, body) {
  try {
    await body();
    done.push(name);
    console.log(`SEEDED  ${name}`);
  } catch (error) {
    console.log(`SKIPPED ${name}  (${String(error.message || error).split("\n")[0]})`);
  }
}

const learner = await session("learner");
const author = await session("wang");

const COURSES = [
  {
    title: "导数入门十分钟", summary: "从定义到幂函数求导，配两道小练习。", difficulty: "beginner", tags: ["导数", "高数"],
    questions: [
      { question: "f(x)=x² 的导数是？", options: { A: "x", B: "2x", C: "x²" }, correct_answer: "B", explanation: "把指数乘到前面，指数减一。" },
      { question: "常数函数 f(x)=5 的导数是？", options: { A: "0", B: "5", C: "1" }, correct_answer: "A", explanation: "常数不随 x 变化。" },
    ],
  },
  {
    title: "线性代数：特征值与特征向量", summary: "用几何直观理解特征值，再练三道计算题。", difficulty: "intermediate", tags: ["线代", "特征值"],
    questions: [
      { question: "矩阵 diag(2,3) 的特征值是？", options: { A: "2 和 3", B: "5", C: "6" }, correct_answer: "A", explanation: "对角矩阵的特征值就是对角元。" },
    ],
  },
  {
    title: "概率论基础：条件概率", summary: "从抽球到贝叶斯公式，一步一步建立直觉。", difficulty: "beginner", tags: ["概率"],
    questions: [
      { question: "P(A|B) 的定义是？", options: { A: "P(AB)/P(B)", B: "P(A)P(B)", C: "P(A)+P(B)" }, correct_answer: "A", explanation: "条件概率的定义。" },
    ],
  },
];
const courseIds = [];
let readingWorkspace = "";
const setIds = [];
await seed("market courses (author publishes, admin approves)", async () => {
  for (const course of COURSES) {
    const set = await json(await author.post(`${F}/api/practice-sets`, { data: { title: `${course.title} · 练习` } }));
    const questions = course.questions.map((q) => ({ ...q, question_type: "choice", points: 1 }));
    await json(await author.put(`${F}/api/practice-sets/${set.set.id}`, { data: { questions } }));
    await json(await author.post(`${F}/api/practice-sets/${set.set.id}/publish`));
    const made = await json(await author.post(`${F}/api/tasks/courses`, { data: { title: course.title } }));
    const id = made.course.id;
    await json(await author.put(`${F}/api/tasks/courses/${id}`, { data: { description: course.summary } }));
    await json(await author.post(`${F}/api/tasks/courses/${id}/practice-sets`, { data: { set_id: set.set.id } }));
    await json(await author.post(`${F}/api/tasks/courses/${id}/publish`));
    await json(await author.put(`${F}/api/catalog/listings/course/${id}`, {
      data: { title: course.title, summary: course.summary, stages: ["postgrad_exam"],
        subjects: ["postgrad_exam.public.math1"], difficulty: course.difficulty, tags: course.tags },
    }));
    await json(await author.post(`${F}/api/catalog/listings/course/${id}/submit`));
    await json(await learner.post(`${F}/api/catalog/review/course/${id}/approve`));
    courseIds.push(id);
    setIds.push(set.set.id);
  }
});
await seed("learner joins two courses", async () => {
  for (const id of courseIds.slice(0, 2)) await json(await learner.post(`${F}/api/catalog/items/course/${id}/join`));
});

await seed("own practice set", async () => {
  const set = await json(await learner.post(`${F}/api/practice-sets`, { data: { title: "极限计算专项" } }));
  await json(await learner.put(`${F}/api/practice-sets/${set.set.id}`, { data: { questions: [
    { question: "lim(x→0) sin x / x = ?", question_type: "choice", options: { A: "0", B: "1", C: "∞" }, correct_answer: "B", explanation: "重要极限。", points: 1 },
  ] } }));
});

await seed("open mistakes from wrong answers in joined courses", async () => {
  for (const setId of setIds.slice(0, 2)) {
    const view = (await json(await learner.get(`${F}/api/practice-sets/${setId}/take`))).set;
    const questions = view.questions || view.items || [];
    // Pick an option that is not the right one, so each answer becomes a mistake.
    const answers = Object.fromEntries(questions.map((q) => {
      const keys = Object.keys(q.options || {});
      const right = COURSES.flatMap((c) => c.questions).find((c) => c.question === q.question)?.correct_answer;
      return [q.id || q.question_id, keys.find((k) => k !== right) || "x"];
    }));
    await json(await learner.post(`${F}/api/practice-sets/${setId}/submit`, {
      data: { answers, started_at: Date.now() / 1000 - 120, revision: view.revision },
    }));
  }
});

await seed("notes", async () => {
  const notes = [
    ["导数的几何意义", "# 导数的几何意义\n\n导数是切线的斜率。\n\n- 正：函数递增\n- 负：函数递减\n\n> 驻点不一定是极值点，例如 x³ 在 0 处。"],
    ["特征值速记", "# 特征值速记\n\n1. 迹 = 特征值之和\n2. 行列式 = 特征值之积\n\n相似矩阵有相同的特征值。"],
    ["错题反思：条件概率", "# 错题反思\n\n把 P(A|B) 和 P(B|A) 搞混了。下次先画树状图。"],
  ];
  for (const [title, content] of notes) await json(await learner.post(`${F}/api/documents`, { data: { title, content } }));
});

await seed("reading material", async () => {
  const text = [
    "# 第一章 函数与极限",
    "",
    "## 1.1 映射与函数",
    "",
    "设 X、Y 是两个非空集合，如果存在一个法则 f，使得对 X 中每个元素 x，按法则 f，在 Y 中有唯一确定的元素 y 与之对应，那么称 f 为从 X 到 Y 的映射。",
    "",
    "## 1.2 数列的极限",
    "",
    "如果数列 {xn} 与常数 a 有下列关系：对于任意给定的正数 ε，总存在正整数 N，使得对于 n > N 时的一切 xn，不等式 |xn − a| < ε 都成立，那么就称常数 a 是数列 {xn} 的极限。",
    "",
    "## 1.3 函数的极限",
    "",
    "函数极限描述的是自变量趋近某个值时，函数值的变化趋势。重要极限：当 x 趋于 0 时，sin x / x 趋于 1。",
  ].join("\n");
  const material = await json(await learner.post(`${F}/api/reading/materials`, {
    multipart: { file: { name: "高等数学-函数与极限.md", mimeType: "text/markdown", buffer: Buffer.from(text) } },
  }));
  // The reader opens a collection, so put the material in one.
  const made = await json(await learner.post(`${F}/api/reading/workspaces`, { data: { title: "高等数学 · 第一章" } }));
  await json(await learner.post(`${F}/api/reading/workspaces/${made.workspace.workspace_id}/materials`, {
    data: { material_id: material.material_id },
  }));
  readingWorkspace = made.workspace.workspace_id;
  // Marks to compare with the prototype reader: a yellow highlight with a note and a green one.
  const marks = [
    { locator: 3, color: "yellow", exact: "对于任意给定的正数 ε", note: "ε-N 定义的关键：ε 任意给定" },
    { locator: 4, color: "green", exact: "sin x / x 趋于 1", note: "" },
  ];
  for (const mark of marks) {
    await json(await learner.put(`${F}/api/reading/materials/${material.material_id}/annotations`, { data: {
      locator: mark.locator, kind: mark.note ? "note" : "highlight", color: mark.color, quote: mark.exact, note: mark.note,
      selectors: [{ type: "TextQuoteSelector", exact: mark.exact }],
    } }));
  }
});

await seed("a subject with its reading", async () => {
  const made = await json(await learner.post(`${F}/api/courses`, { data: { name: "高等数学", description: "考研数学一，目标 130 分" } }));
  if (readingWorkspace) {
    await json(await learner.post(`${F}/api/courses/${made.course.id}/resources`, {
      data: { kind: "reading_workspace", ref_id: readingWorkspace, label: "高等数学 · 第一章" },
    }));
  }
});

await seed("a mastery path with points marked mastered", async () => {
  const made = await json(await learner.post(`${F}/api/mastery-paths/topics`, { data: {
    name: "极限与连续", goal: "掌握极限的计算和连续性的判断", description: "高等数学 · 第一章",
    modules: [
      { name: "数列与函数的极限", knowledge_points: [{ name: "数列极限的定义" }, { name: "函数极限的性质" }, { name: "两个重要极限" }] },
      { name: "连续与间断", knowledge_points: [{ name: "连续的定义" }, { name: "间断点的分类" }] },
    ],
  } }));
  const points = made.map.modules.flatMap((module) => module.knowledge_points);
  for (const point of points.slice(0, 2)) {
    await json(await learner.post(`${F}/api/mastery-paths/topics/${made.path_id ?? made.metadata?.path_id}/objectives/${point.id}/override`, {
      data: { mastered: true },
    }));
  }
  // Published by its author, so the learning page's map shows the author's report and update.
  const T = `${F}/api/mastery-paths/teaching/templates`;
  const template = await json(await learner.post(T, { data: { path_id: made.path_id ?? made.metadata?.path_id, workspace_id: "" } }));
  const preview = await json(await learner.post(`${T}/${template.id}/publish/preview`));
  await json(await learner.post(`${T}/${template.id}/publish`, {
    data: { draft_revision: preview.draft_revision, kp_decisions: {}, kb_choices: {}, book_choices: {} },
  }));
});

await seed("books built through the book engine (model steps fixed)", async () => {
  const me = await json(await learner.get(`${F}/api/auth/profile`));
  const stage = process.env.STAGE;
  const { spawnSync } = await import("node:child_process");
  const run = spawnSync(path.join(repo, ".venv/bin/python"), ["-B", path.join(repo, "scripts/learning_e2e/showcase_books.py"), me.id, me.username], {
    cwd: stage, encoding: "utf8",
    env: { PATH: "/usr/bin:/bin", HOME: path.join(stage, "home"), TMPDIR: stage, PYTHONPATH: stage, PYTHONDONTWRITEBYTECODE: "1",
      PYTHONNOUSERSITE: "1", DEEPTUTOR_HOME: stage, AUTH_ENABLED: "true", DEEPTUTOR_AUTH_ENABLED: "true" },
  });
  if (run.status !== 0) throw new Error((run.stderr || run.stdout || "").trim().split("\n").at(-1));
});

await seed("learning partner", async () => {
  await json(await learner.post(`${F}/api/partners`, { data: {
    name: "数学小助教", description: "陪你复盘错题、讲解高数概念。", emoji: "📐", color: "amber", start: false,
  } }));
});

console.log(`\n${done.length} groups seeded. Log in as learner / ${PASSWORD} at ${F}`);
await browser.close();
