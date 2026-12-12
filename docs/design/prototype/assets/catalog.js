/* 演示数据：在 data.js 的 MARKET 基础上扩到 15 条。days：上架距今天数；joined：我已加入 */
const MK_ITEMS = [
  { id: 1, k: "calc", type: "课程", n: "考研数学一 · 强化 60 讲", by: "数学教研组", d: "按考纲分 60 讲，每讲配随堂题和错题回流，适合二轮强化。", stage: ["考研"], subj: ["数学"], grade: "大四", diff: "强化", tags: ["二轮", "真题", "随堂题"], learners: 12036, new7: 418, rating: 4.8, rc: 1326, days: 40, upd: true, fav: true, joined: true },
  { id: 2, k: "eng", type: "练习集", n: "英语一阅读真题 2010–2024", by: "外语组 刘老师", d: "75 篇真题按题型重排，交卷后看逐题错误率和同题型的薄弱点。", stage: ["考研"], subj: ["英语"], grade: "大四", diff: "强化", tags: ["真题", "阅读"], learners: 8420, new7: 236, rating: 4.7, rc: 812, days: 66, upd: false, fav: true, joined: true },
  { id: 3, k: "linear", type: "书籍", n: "线性代数：从几何看矩阵", by: "作者 王一鸣", d: "用可拖动的二维图讲线性变换、特征向量，每节末有随堂题。", stage: ["大学", "考研"], subj: ["数学"], grade: "大二", diff: "基础", tags: ["可视化", "几何直观"], learners: 3105, new7: 97, rating: 4.9, rc: 402, days: 21, upd: true, fav: false, joined: false },
  { id: 4, k: "bio", type: "知识库", n: "高中生物必修一 · 人教版", by: "生物教研组", d: "整本教材按页切好，选它当资料时导师回答会带页码。", stage: ["高中"], subj: ["生物"], grade: "高一", diff: "基础", tags: ["教材"], learners: 2210, new7: 41, rating: 4.6, rc: 156, days: 120, upd: false, fav: false, joined: false },
  { id: 5, k: "research", type: "精通之路", n: "概率论速通 21 天", by: "作者 林老师", d: "21 个知识点的路径模板，加入后可和导师按自己的基础重排。", stage: ["考研"], subj: ["数学"], grade: "大三", diff: "基础", tags: ["概率论"], learners: 4310, new7: 188, rating: 4.5, rc: 377, days: 33, upd: false, fav: false, joined: false },
  { id: 6, k: "viz", type: "课程", n: "数学可视化：直观理解微积分", by: "作者 周老师", d: "每节一个交互动画，拖动参数看极限、导数和积分如何变化。", stage: ["大学"], subj: ["数学"], grade: "大一", diff: "入门", tags: ["可视化", "微积分"], learners: 6720, new7: 302, rating: 4.9, rc: 690, days: 12, upd: false, fav: true, joined: false },
  { id: 7, k: "guide", type: "伙伴", n: "苏格拉底学伴", by: "官方", d: "只提问不给答案，陪你把一道题自己想通，适合刷完题后复盘。", stage: ["高中", "大学", "考研"], subj: ["通用"], grade: "不限", diff: "入门", tags: ["复盘", "人格"], learners: 15230, new7: 655, rating: 4.6, rc: 2104, days: 200, upd: false, fav: false, joined: false },
  { id: 8, k: "quiz", type: "练习集", n: "高数每日一题 · 12 月", by: "考研数学组", d: "每天 1 道真题改编题，提交后看全站正确率和解析。", stage: ["考研"], subj: ["数学"], grade: "大四", diff: "冲刺", tags: ["每日一题", "真题"], learners: 8906, new7: 1520, rating: 4.6, rc: 533, days: 1, upd: true, fav: false, joined: true },
  { id: 9, k: "calc", type: "练习集", n: "考研数学二 · 选填速练 400 题", by: "数学教研组", d: "选择填空按题型分 20 组，每组限时 25 分钟，错题自动进复习。", stage: ["考研"], subj: ["数学"], grade: "大四", diff: "冲刺", tags: ["选择填空", "限时"], learners: 2960, new7: 410, rating: 4.4, rc: 211, days: 4, upd: false, fav: false, joined: false },
  { id: 10, k: "eng", type: "课程", n: "考研英语写作 · 20 篇范文拆解", by: "外语组 刘老师", d: "大小作文各 10 篇，逐句拆结构，交一篇习作导师按评分标准讲改法。", stage: ["考研"], subj: ["英语"], grade: "大四", diff: "强化", tags: ["写作"], learners: 5130, new7: 260, rating: 4.3, rc: 498, days: 9, upd: false, fav: false, joined: false },
  { id: 11, k: "mentor", type: "精通之路", n: "考研政治 · 马原 12 关", by: "政治组 何老师", d: "马原拆成 12 个知识点，每关先讲后测，测过才放行下一关。", stage: ["考研"], subj: ["政治"], grade: "大四", diff: "基础", tags: ["马原"], learners: 1880, new7: 95, rating: 4.5, rc: 143, days: 27, upd: false, fav: false, joined: false },
  { id: 12, k: "linear", type: "练习集", n: "线性代数 · 特征值专题 60 题", by: "数学教研组", d: "从定义到相似对角化分 4 级难度，做错的题会挂回对应知识点。", stage: ["考研"], subj: ["数学"], grade: "大三", diff: "强化", tags: ["特征值", "专题"], learners: 1430, new7: 66, rating: 4.7, rc: 98, days: 15, upd: true, fav: false, joined: false },
  { id: 13, k: "solve", type: "课程", n: "高二物理 · 电磁感应 8 讲", by: "物理组 宋老师", d: "楞次定律到电磁感应综合题，每讲一道压轴题拆三步讲。", stage: ["高中"], subj: ["物理"], grade: "高二", diff: "基础", tags: ["电磁感应"], learners: 960, new7: 33, rating: 4.2, rc: 61, days: 48, upd: false, fav: false, joined: false },
  { id: 14, k: "partner", type: "精通之路", n: "408 · 数据结构 30 天", by: "计算机组 唐老师", d: "线性表、树、图、查找、排序 30 关，每关配代码题和真题选择题。", stage: ["考研"], subj: ["计算机"], grade: "大三", diff: "强化", tags: ["408", "数据结构"], learners: 3380, new7: 150, rating: 4.6, rc: 260, days: 6, upd: false, fav: false, joined: false },
  { id: 15, k: "eng", type: "知识库", n: "考研英语 5500 词 · 例句库", by: "外语组", d: "每个词配真题例句和出处，选它当资料时导师讲词会引原句。", stage: ["考研"], subj: ["英语"], grade: "不限", diff: "入门", tags: ["词汇"], learners: 7240, new7: 380, rating: 4.5, rc: 604, days: 75, upd: false, fav: false, joined: false },
];
const MK_ACT = { 课程: "加入学习", 练习集: "加入练习集", 书籍: "加入书架", 知识库: "添加到资料", 精通之路: "用这条路径", 伙伴: "开始对话" };
const MK_TARGET = { 课程: "courses", 练习集: "practice-sets", 书籍: "books", 精通之路: "learning", 知识库: "kb", 伙伴: "partners" };
function openCatalogItem(item) {
  if (!item) return toast("没有找到这份内容", false);
  location.href = `${FILES["market-detail"]}?id=${item.id}`;
}

// 仅在当前原型标签页内保留收藏与加入状态。
function saveCatalogItem(item) {
  try {
    sessionStorage.setItem(`demo.catalog.${item.id}`, JSON.stringify({
      joined:item.joined, fav:item.fav, learners:item.learners
    }));
  } catch { /* 本地文件可能禁用存储。 */ }
}
function restoreCatalog() {
  for (const item of MK_ITEMS) {
    try {
      const state = JSON.parse(sessionStorage.getItem(`demo.catalog.${item.id}`));
      if (typeof state?.joined === "boolean") item.joined = state.joined;
      if (typeof state?.fav === "boolean") item.fav = state.fav;
      if (Number.isInteger(state?.learners)) item.learners = state.learners;
    } catch { /* 使用内置演示数据。 */ }
  }
}
restoreCatalog();
addEventListener("pageshow", e => {
  if (!e.persisted) return;
  restoreCatalog();
  if (document.body.dataset.page === "market") PAGES.market.results();
});
