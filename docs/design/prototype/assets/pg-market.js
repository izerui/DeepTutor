"use strict";
/* ===== 学习市场 · 浏览：搜索、全部 / 我的收藏 / 我上架的、排序、组合筛选；作者的上架面板 ===== */
Object.assign(P, {
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  filter: '<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/>',
  store: '<path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 2 3s2-1.3 2-3c0 1.7 1.3 3 3 3s3-1.3 3-3"/>',
});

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
const MK_GROUPS = [
  ["stage", "学段", ["高中", "大学", "考研"]],
  ["subj", "学科", ["数学", "英语", "政治", "物理", "生物", "计算机", "通用"]],
  ["grade", "年级", ["高一", "高二", "大一", "大二", "大三", "大四", "不限"]],
  ["type", "类型", ["课程", "练习集", "书籍", "精通之路", "知识库", "伙伴"]],
  ["diff", "难度", ["入门", "基础", "强化", "冲刺"]],
  ["tags", "标签", ["真题", "可视化", "随堂题", "限时", "每日一题", "专题", "写作", "阅读", "词汇"]],
];
const MK_AUTHORS = [...new Set(MK_ITEMS.map((x) => x.by))];

const MK = { tab: "all", q: "", sort: "new", f: { stage: [], subj: [], grade: [], type: [], diff: [], tags: [] }, author: "", loading: false };

/* 我上架的：陈一诺写的一本书（以及一份还没上架的练习集） */
const MINE = {
  pick: 0,
  items: [
    { k: "reader", type: "书籍", st: "rejected", n: "高数极限 30 例：一份错题书", d: "我在一轮复习里做错的 30 道极限题，按错因归成 6 类：把变量当常数、漏了等价无穷小的条件、洛必达用错时机……每例先写我当时的错解，再写正确思路和同类题。适合刚学完极限、错题开始变多的同学。", stage: ["考研", "大学"], subj: ["数学"], diff: "基础", tags: ["错题", "极限"], why: "第 4 例的解答图片无法显示；简介里请写明适合哪个复习阶段。改好后可以重新提交。", at: "11-28 21:04" },
    { k: "quiz", type: "练习集", st: "draft", n: "隐函数求导 15 题", d: "", stage: [], subj: [], diff: "", tags: [], why: "", at: "" },
  ],
};
const ST = {
  draft: ["", "还没上架", "只有你自己能看到。填好信息后提交上架，管理员审核通过就会出现在学习市场。"],
  pending: ["warn", "待审核", "已提交，管理员审核前不能修改。想改的话先撤回申请。"],
  rejected: ["bad", "已驳回", ""],
  live: ["ok", "已上架", "学习市场里所有人都能看到。修改信息后需要重新审核，审核期间旧版本照常展示。"],
  off: ["", "已下架", "市场里搜不到了；已经加入的 214 位学习者还能继续学。"],
};

const MK_CSS = `
.mk-head{display:flex;align-items:flex-end;gap:24px;padding:34px var(--page-gutter) 18px}
.mk-head h1{font-family:var(--serif);font-size:44px;line-height:1.15;margin:0 0 8px}
.mk-head .sr{margin-left:auto;width:360px;position:relative}
.mk-head .sr .inp{height:44px;border-radius:999px;padding-left:40px;font-size:14px}
.mk-head .sr .hm-sic{top:13px;left:14px}
.mk-bar{display:flex;align-items:center;gap:12px;padding:0 var(--page-gutter) 18px}
.mk-wrap{display:flex;gap:28px;padding:0 var(--page-gutter) 60px;align-items:flex-start}
.mk-fl{width:236px;flex:none;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px 16px}
.mk-fl .fh{display:flex;align-items:center;gap:8px;font-weight:600;padding:2px 0 8px}
.mk-g{border-top:1px solid var(--line2);padding:10px 0 4px}
.mk-g .gl{font-size:12px;color:var(--sub);margin-bottom:7px}
.mk-g .gc{display:flex;flex-wrap:wrap;gap:6px}
.mk-c{height:28px;padding:0 10px;border-radius:999px;border:1px solid var(--line);background:var(--inset);font-size:13px;color:var(--text)}
.mk-c:hover{border-color:var(--strong)}
.mk-c.on{background:var(--btn);color:var(--contrast);border-color:var(--btn)}
.mk-c .n{color:inherit;opacity:.7;margin-left:3px;font-size:12px}
.mk-res{flex:1;min-width:0}
.mk-tool{display:flex;align-items:center;gap:10px;margin-bottom:14px;min-height:36px;flex-wrap:wrap}
.mk-act{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 6px 0 10px;border-radius:999px;background:var(--hover);font-size:13px}
.mk-act button{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;color:var(--sub)}
.mk-act button:hover{background:var(--line);color:var(--ink)}
.mk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
.mk-card{gap:8px;padding:18px 18px 16px;position:relative}
.mk-card .top{display:flex;align-items:center;gap:8px}
.mk-card .ds{min-height:44px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mk-fav{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:var(--sub);margin-left:auto}
.mk-fav:hover{background:var(--hover);color:var(--ink)}
.mk-fav.on{color:var(--warn)}
.mk-fav.on svg{fill:#E9B754;stroke:var(--warn)}
.mk-num{display:flex;align-items:center;gap:12px;font-size:13px;color:var(--sub);flex-wrap:wrap}
.mk-num b{color:var(--ink);font-weight:600}
.mk-star{display:inline-flex;align-items:center;gap:3px;color:var(--warnt);font-weight:600}
.mk-star svg{fill:#E9B754;stroke:var(--warn)}
.mk-new{color:var(--ok)}
.mk-card .acts{align-items:center}
.mk-sk{height:262px;border-radius:18px;background:linear-gradient(90deg,var(--hover) 0,var(--bg) 40%,var(--hover) 80%);background-size:600px 100%;animation:mksk 1s linear infinite}
@keyframes mksk{from{background-position:-300px 0}to{background-position:300px 0}}
.mk-empty{grid-column:1/-1;padding:56px 20px;text-align:center;background:var(--card);border:1px dashed var(--strong);border-radius:18px}
.mk-empty .avrow{justify-content:center;margin-bottom:14px}
.mk-empty h3{font-family:var(--serif);font-size:22px;margin:0 0 6px}
/* 我上架的 */
.mk-mine{display:flex;gap:24px;padding:0 48px 60px;align-items:flex-start}
.mk-ml{width:300px;flex:none;display:flex;flex-direction:column;gap:8px}
.mk-mi{display:flex;gap:12px;align-items:center;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;width:100%}
.mk-mi:hover{border-color:var(--strong)}
.mk-mi.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.mk-form{flex:1;min-width:0;max-width:820px}
.mk-st{display:flex;gap:14px;align-items:flex-start;border-radius:16px;padding:16px 18px;margin-bottom:16px;background:var(--hover)}
.mk-st.warn{background:var(--warnbg);color:var(--warnt)}
.mk-st.bad{background:var(--badbg);color:var(--bad)}
.mk-st.ok{background:var(--okbg);color:var(--ok)}
.mk-st .t{font-weight:600;font-size:15px;color:inherit}
.mk-st .acts{margin-left:auto;display:flex;gap:8px;flex:none}
.mk-fcard{padding:22px 24px}
.mk-cnt{margin-left:auto;font-size:12px;color:var(--sub)}
.mk-cnt.over{color:var(--bad);font-weight:600}
.fld>label.mk-lb{display:flex;align-items:center;gap:6px}
.mk-err{color:var(--bad);font-size:12px;margin-top:2px}
.inp.bad,.ta.bad{border-color:#D99A8B;box-shadow:0 0 0 3px var(--badbg)}
.mk-ro .inp,.mk-ro .ta{background:var(--soft);color:var(--text)}
.mk-ro .mk-c{pointer-events:none;opacity:.75}
.mk-tagin{display:flex;flex-wrap:wrap;gap:6px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:5px 8px;background:var(--card);min-height:38px}
.mk-tagin input{border:0;outline:none;flex:1;min-width:120px;height:26px;background:transparent}
.mk-demo{display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:12px;color:var(--sub)}
.mk-demo .seg button{height:26px;font-size:12px;padding:0 10px}
`;

PAGES.market = {
  render(el) {
    const st = document.createElement("style");
    st.textContent = MK_CSS;
    document.head.appendChild(st);
    el.innerHTML = `${topnav("market")}
    <div class="pbody" id="mk-body">
      <div class="mk-head">
        <div><h1>学习市场</h1><div class="muted" style="font-size:15px">作者上架的课程、练习集、书籍、精通之路、知识库和伙伴。加入后会出现在你的科目和练习里。</div></div>
        <div class="sr"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" id="mk-q" placeholder="搜索标题、简介、作者或标签"></div>
      </div>
      <div class="mk-bar">
        <div class="seg" id="mk-tabs">${[["all", "全部"], ["fav", "我的收藏"], ["mine", "我上架的"]].map((t) => `<button class="${t[0] === MK.tab ? "on" : ""}" data-a="mk-tab" data-k="${t[0]}">${t[1]}</button>`).join("")}</div>
        <div id="mk-sortwrap" class="row" style="margin-left:auto;gap:8px"><span class="muted small">排序</span><div class="seg" id="mk-sort">${[["new", "最新上架"], ["hot", "最多人学"], ["rate", "评分最高"]].map((s) => `<button class="${s[0] === MK.sort ? "on" : ""}" data-a="mk-sort" data-k="${s[0]}">${s[1]}</button>`).join("")}</div></div>
      </div>
      <div id="mk-area"></div>
    </div>`;
    document.getElementById("mk-q").addEventListener("input", (e) => { MK.q = e.target.value.trim(); if (MK.tab === "mine") { MK.tab = "all"; this.tabs(); } this.area(); });
    this.area();
  },

  tabs() {
    document.querySelectorAll("#mk-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.k === MK.tab));
    document.getElementById("mk-sortwrap").style.visibility = MK.tab === "mine" ? "hidden" : "visible";
  },

  area() {
    const box = document.getElementById("mk-area");
    if (!box) return;
    if (MK.tab === "mine") { box.innerHTML = this.mineHtml(); this.bindMine(); return; }
    box.innerHTML = `<div class="mk-wrap"><aside class="mk-fl" id="mk-fl"></aside><section class="mk-res"><div class="mk-tool" id="mk-tool"></div><div class="mk-grid" id="mk-grid"></div></section></div>`;
    this.filters();
    this.results();
  },

  base() { return MK_ITEMS.filter((x) => MK.tab !== "fav" || x.fav); },
  match(x, skip) {
    const f = MK.f;
    const has = (key, v) => (Array.isArray(x[key]) ? x[key].includes(v) : x[key] === v);
    for (const g of MK_GROUPS) {
      if (g[0] === skip) continue;
      const sel = f[g[0]];
      if (sel.length && !sel.some((v) => has(g[0], v))) return false;
    }
    if (MK.author && x.by !== MK.author) return false;
    if (MK.q) {
      const s = (x.n + x.d + x.by + x.tags.join("") + x.type).toLowerCase();
      if (!s.includes(MK.q.toLowerCase())) return false;
    }
    return true;
  },
  list() {
    const r = this.base().filter((x) => this.match(x));
    const s = { new: (a, b) => a.days - b.days, hot: (a, b) => b.learners - a.learners, rate: (a, b) => b.rating - a.rating || b.rc - a.rc }[MK.sort];
    return r.sort(s);
  },
  nActive() { return Object.values(MK.f).reduce((a, v) => a + v.length, 0) + (MK.author ? 1 : 0) + (MK.q ? 1 : 0); },

  filters() {
    const fl = document.getElementById("mk-fl");
    if (!fl) return;
    fl.innerHTML = `<div class="fh">${ic("filter", 16)}筛选<button class="link small muted" style="margin-left:auto;font-weight:400" data-a="mk-clear" ${this.nActive() ? "" : "hidden"}>清除筛选</button></div>
      ${MK_GROUPS.map((g) => {
        return `<div class="mk-g"><div class="gl">${g[1]}</div><div class="gc">${g[2].map((v) => {
          const n = this.base().filter((x) => this.match(x, g[0]) && (Array.isArray(x[g[0]]) ? x[g[0]].includes(v) : x[g[0]] === v)).length;
          return `<button class="mk-c ${MK.f[g[0]].includes(v) ? "on" : ""}" data-a="mk-f" data-g="${g[0]}" data-v="${v}">${v}<span class="n">${n}</span></button>`;
        }).join("")}</div></div>`;
      }).join("")}
      <div class="mk-g"><div class="gl">作者</div><select class="inp" id="mk-author" style="height:34px"><option value="">全部作者</option>${MK_AUTHORS.map((a) => `<option ${a === MK.author ? "selected" : ""}>${a}</option>`).join("")}</select></div>`;
    document.getElementById("mk-author").addEventListener("change", (e) => { MK.author = e.target.value; this.refresh(); });
  },

  refresh() {
    this.filters();
    MK.loading = true;
    this.results();
    clearTimeout(this._t);
    this._t = setTimeout(() => { MK.loading = false; this.results(); }, 380);
  },

  results() {
    const tool = document.getElementById("mk-tool");
    const grid = document.getElementById("mk-grid");
    if (!grid || !tool) return;
    const r = this.list();
    const chips = [];
    MK_GROUPS.forEach((g) => MK.f[g[0]].forEach((v) => chips.push([g[1] + "：" + v, g[0], v])));
    if (MK.author) chips.push(["作者：" + MK.author, "author", ""]);
    if (MK.q) chips.push(["搜索：" + MK.q, "q", ""]);
    tool.innerHTML = `<span style="font-weight:600">${MK.loading ? "正在筛选…" : `${r.length} 项内容`}</span><span class="muted small">${MK.tab === "fav" ? "我的收藏" : "全部"}</span>
      ${chips.map((c) => `<span class="mk-act">${c[0]}<button data-a="mk-unf" data-g="${c[1]}" data-v="${c[2]}" aria-label="移除">${ic("x", 12)}</button></span>`).join("")}
      ${chips.length ? `<button class="btn sm ghost" data-a="mk-clear">清除筛选</button>` : ""}`;
    // 保留当前网格的行高、列数和滚动位置，筛选完成后直接替换内容。
    grid.setAttribute("aria-busy", String(MK.loading));
    grid.inert = MK.loading;
    if (MK.loading) {
      if (!grid.querySelector(".mk-card")) grid.innerHTML = '<div class="mk-sk"></div>';
      return;
    }
    if (!r.length) {
      const favEmpty = MK.tab === "fav" && !this.base().length;
      grid.innerHTML = `<div class="mk-empty rise"><div class="avrow">${av("research", 44)}${av("guide", 44)}${av("viz", 44)}</div>
        <h3>${favEmpty ? "还没有收藏" : "没有符合条件的内容"}</h3>
        <p class="muted" style="margin:0 0 16px">${favEmpty ? "在卡片右上角点星标收藏，之后在这里找。" : `换个关键词，或者去掉几个筛选条件试试。当前用了 ${this.nActive()} 个条件。`}</p>
        ${favEmpty ? `<button class="btn" data-a="mk-tab" data-k="all">去看全部</button>` : `<button class="btn" data-a="mk-clear">清除筛选</button>`}</div>`;
      return;
    }
    grid.innerHTML = r.map((x) => `<article class="mcard mk-card" data-a="mk-open" data-id="${x.id}">
      <div class="top">${av(x.k, 40)}<span class="tag line">${x.type}</span>${x.joined && x.upd ? '<span class="tag warn">有更新</span>' : ""}${x.joined ? '<span class="tag ok">已加入</span>' : ""}
        <button class="mk-fav ${x.fav ? "on" : ""}" data-a="mk-fav" data-id="${x.id}" aria-label="${x.fav ? "取消收藏" : "收藏"}" title="${x.fav ? "取消收藏" : "收藏"}">${ic("star", 18)}</button></div>
      <div class="nm">${x.n}</div>
      <div class="by">${x.by} · ${x.diff} · ${x.stage.join(" / ")}</div>
      <div class="ds">${x.d}</div>
      <div class="mk-num"><span class="mk-star">${ic("star", 14)}${x.rating.toFixed(1)}<span class="muted" style="font-weight:400">（${x.rc}）</span></span><span><b>${x.learners.toLocaleString()}</b> 人在学</span><span class="mk-new">近 7 天新加入 ${x.new7}</span></div>
      <div class="acts">${x.joined ? `<button class="btn sm ghost" data-a="mk-cont" data-id="${x.id}">${ic("play", 13)}继续学习</button>` : `<button class="btn sm" data-a="mk-join" data-id="${x.id}">${MK_ACT[x.type]}</button>`}
        <span class="muted small" style="margin-left:auto">${x.days <= 1 ? "今天上架" : x.days + " 天前上架"}</span></div>
    </article>`).join("");
  },

  /* ---------- 我上架的 ---------- */
  mineHtml() {
    const it = MINE.items[MINE.pick];
    const s = ST[it.st];
    const ro = it.st === "pending";
    const acts = {
      draft: `<button class="btn sm ghost dis" disabled title="只有管理员可以跳过审核直接上架">立即上架</button><button class="btn sm" data-a="mk-submit">提交上架</button>`,
      pending: `<button class="btn sm ghost" data-a="mk-withdraw">撤回申请</button>`,
      rejected: `<button class="btn sm" data-a="mk-submit">修改后重新提交</button>`,
      live: `<button class="btn sm ghost" data-a="go" data-p="market-detail">查看介绍页</button><button class="btn sm danger" data-a="mk-off">下架</button>`,
      off: `<button class="btn sm" data-a="mk-relist">重新上架</button>`,
    }[it.st];
    const chipSel = (key, opts) => opts.map((v) => `<button class="mk-c ${it[key].includes(v) ? "on" : ""}" data-a="mk-pick" data-g="${key}" data-v="${v}">${v}</button>`).join("");
    return `<div class="mk-mine">
      <div class="mk-ml">
        <div class="muted small" style="padding:0 4px 2px">你是这些内容的作者</div>
        ${MINE.items.map((m, i) => `<button class="mk-mi ${i === MINE.pick ? "on" : ""}" data-a="mk-mpick" data-i="${i}">${av(m.k, 38)}<div style="flex:1;min-width:0"><div style="font-weight:600;line-height:1.35">${m.n}</div><div class="row" style="gap:6px;margin-top:4px"><span class="tag line">${m.type}</span><span class="tag ${ST[m.st][0]}">${ST[m.st][1]}</span></div></div></button>`).join("")}
        <button class="btn ghost" style="margin-top:6px" data-a="mk-newlist">${ic("plus", 15)}上架其他内容</button>
        <div class="card" style="padding:14px 16px;margin-top:8px"><div class="row" style="gap:6px;font-weight:600;margin-bottom:4px">${ic("chart", 16)}学习报告</div><div class="muted small" style="line-height:1.6">内容上架后，你能只读查看加入者的最近学习、期间答题数和已掌握的知识点，并导出 CSV。</div><button class="btn sm ghost" style="margin-top:10px" data-a="go" data-p="market-detail">去介绍页查看</button></div>
      </div>
      <div class="mk-form">
        <div class="mk-demo">原型：切换上架状态<div class="seg">${Object.keys(ST).map((k) => `<button class="${k === it.st ? "on" : ""}" data-a="mk-demo" data-k="${k}">${ST[k][1]}</button>`).join("")}</div></div>
        <div class="mk-st ${s[0]}" id="mk-st">${ic(it.st === "live" ? "check" : it.st === "rejected" ? "warn" : it.st === "pending" ? "clock" : "store", 20)}
          <div style="flex:1;min-width:0"><div class="t">${s[1]}${it.at && it.st !== "draft" ? `<span class="small" style="font-weight:400;margin-left:8px;opacity:.85">${it.st === "rejected" ? "驳回于 11-29 10:12" : "提交于 " + it.at}</span>` : ""}</div>
          <div style="margin-top:3px;line-height:1.6">${it.st === "rejected" ? "原因：" + it.why : s[2]}</div></div>
          <div class="acts">${acts}</div></div>
        <div class="card mk-fcard ${ro ? "mk-ro" : ""}" id="mk-fcard">
          <div class="row" style="margin-bottom:16px">${av(it.k, 48)}<div><div class="serif" style="font-size:22px">上架信息</div><div class="muted small">${it.type} · 这些信息展示在市场卡片和介绍页上</div></div>${ro ? '<span class="tag warn" style="margin-left:auto">审核中，只读</span>' : ""}</div>
          <div class="fld"><label class="mk-lb">标题 <b>*</b><span class="mk-cnt" id="mk-tc">${it.n.length} / 80</span></label><input class="inp" id="mk-title" maxlength="90" value="${it.n}" ${ro ? "readonly" : ""}><div class="mk-err" id="mk-te" hidden></div></div>
          <div class="fld"><label class="mk-lb">简介 <b>*</b><span class="mk-cnt" id="mk-dc">${it.d.length} / 1000</span></label><textarea class="ta" id="mk-desc" rows="5" placeholder="写清楚适合谁、学完能做到什么、和同类内容有什么不同" ${ro ? "readonly" : ""}>${it.d}</textarea><div class="mk-err" id="mk-de" hidden></div></div>
          <div class="grid2" style="gap:20px">
            <div class="fld"><label class="mk-lb">学段 <b>*</b><span class="mk-cnt" id="mk-cnt-stage">已选 ${it.stage.length} / 最多 3 个</span></label><div class="gc" style="display:flex;flex-wrap:wrap;gap:6px">${chipSel("stage", ["小学", "初中", "高中", "大学", "考研", "职业"])}</div></div>
            <div class="fld"><label class="mk-lb">学科 <b>*</b><span class="mk-cnt" id="mk-cnt-subj">已选 ${it.subj.length} / 最多 3 个</span></label><div style="display:flex;flex-wrap:wrap;gap:6px">${chipSel("subj", ["数学", "英语", "政治", "物理", "化学", "生物", "计算机"])}</div></div>
          </div>
          <div class="fld"><label>难度</label><div class="seg" style="align-self:flex-start">${["入门", "基础", "强化", "冲刺"].map((v) => `<button class="${it.diff === v ? "on" : ""}" data-a="mk-diff" data-v="${v}" ${ro ? "disabled" : ""}>${v}</button>`).join("")}</div></div>
          <div class="fld"><label class="mk-lb">标签<span class="mk-cnt">回车添加，帮助别人搜到</span></label><div class="mk-tagin" id="mk-tags">${it.tags.map((t) => `<span class="mk-act">${t}<button data-a="mk-untag" data-v="${t}" aria-label="移除标签" ${ro ? "hidden" : ""}>${ic("x", 12)}</button></span>`).join("")}<input id="mk-tagi" placeholder="${ro ? "" : "比如：错题、二轮"}" ${ro ? "readonly" : ""}></div></div>
          <div class="row" style="border-top:1px solid var(--line2);padding-top:16px;margin-top:4px"><span class="muted small">分类由管理员审核时确认，可能会被调整。</span>
            ${ro ? "" : `<button class="btn sm ghost" style="margin-left:auto" data-a="mk-save">保存草稿</button>`}</div>
        </div>
      </div>
    </div>`;
  },

  bindMine() {
    const it = MINE.items[MINE.pick];
    const t = document.getElementById("mk-title");
    const d = document.getElementById("mk-desc");
    const cnt = (el, c, max) => { const n = el.value.length; c.textContent = `${n} / ${max}`; c.classList.toggle("over", n > max); };
    t.addEventListener("input", () => { it.n = t.value; cnt(t, document.getElementById("mk-tc"), 80); });
    d.addEventListener("input", () => { it.d = d.value; cnt(d, document.getElementById("mk-dc"), 1000); });
    const ti = document.getElementById("mk-tagi");
    ti.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || !ti.value.trim()) return;
      const v = ti.value.trim();
      if (it.tags.includes(v)) { toast("已经有这个标签了", false); return; }
      if (it.tags.length >= 8) { toast("标签最多 8 个", false); return; }
      it.tags.push(v);
      this.area();
      document.getElementById("mk-tagi").focus();
    });
  },

  validate() {
    const it = MINE.items[MINE.pick];
    let ok = true;
    const err = (id, inp, msg) => { const e = document.getElementById(id); e.hidden = !msg; e.textContent = msg || ""; document.getElementById(inp).classList.toggle("bad", !!msg); if (msg) ok = false; };
    err("mk-te", "mk-title", !it.n.trim() ? "请填写标题" : it.n.length > 80 ? `标题最多 80 字，现在 ${it.n.length} 字` : "");
    err("mk-de", "mk-desc", !it.d.trim() ? "请写一段简介" : it.d.length > 1000 ? `简介最多 1000 字，现在 ${it.d.length} 字` : "");
    if (!it.stage.length || !it.subj.length) { toast("学段和学科各至少选 1 个", false); ok = false; }
    return ok;
  },
};

Object.assign(HANDLERS, {
  "mk-tab": (b) => { MK.tab = b.dataset.k; PAGES.market.tabs(); PAGES.market.area(); },
  "mk-sort": (b) => {
    MK.sort = b.dataset.k;
    document.querySelectorAll("#mk-sort button").forEach((x) => x.classList.toggle("on", x === b));
    PAGES.market.refresh();
  },
  "mk-f": (b) => {
    const a = MK.f[b.dataset.g];
    const i = a.indexOf(b.dataset.v);
    if (i >= 0) a.splice(i, 1); else a.push(b.dataset.v);
    PAGES.market.refresh();
  },
  "mk-unf": (b) => {
    const g = b.dataset.g;
    if (g === "author") MK.author = "";
    else if (g === "q") { MK.q = ""; document.getElementById("mk-q").value = ""; }
    else MK.f[g] = MK.f[g].filter((v) => v !== b.dataset.v);
    PAGES.market.refresh();
  },
  "mk-clear": () => {
    Object.keys(MK.f).forEach((k) => { MK.f[k] = []; });
    MK.author = ""; MK.q = "";
    document.getElementById("mk-q").value = "";
    PAGES.market.refresh();
    toast("已清除全部筛选");
  },
  "mk-open": () => go("market-detail"),
  "mk-fav": (b) => {
    const x = MK_ITEMS.find((i) => i.id === +b.dataset.id);
    x.fav = !x.fav;
    toast(x.fav ? "已收藏，在「我的收藏」里找" : "已取消收藏");
    if (MK.tab === "fav") PAGES.market.area(); else PAGES.market.results();
  },
  "mk-join": (b) => {
    const x = MK_ITEMS.find((i) => i.id === +b.dataset.id);
    b.classList.add("dis");
    b.innerHTML = `<span class="spin" style="width:13px;height:13px;border-color:var(--strong);border-top-color:var(--ink)"></span>加入中…`;
    setTimeout(() => {
      x.joined = true;
      x.learners += 1;
      PAGES.market.results();
      toast(x.type === "知识库" ? "已添加到资料，导师回答时可以引用" : x.type === "伙伴" ? "已添加伙伴，可以在伙伴页和它聊" : `已加入，出现在「${x.type === "练习集" ? "练习集" : x.type === "书籍" ? "书籍" : "我的课程"}」里`);
    }, 650);
  },
  "mk-cont": (b) => {
    const x = MK_ITEMS.find((i) => i.id === +b.dataset.id);
    go({ 课程: "courses", 练习集: "practice-sets", 书籍: "books", 精通之路: "learning", 知识库: "kb", 伙伴: "partners" }[x.type]);
  },
  /* 我上架的 */
  "mk-mpick": (b) => { MINE.pick = +b.dataset.i; PAGES.market.area(); },
  "mk-demo": (b) => {
    const it = MINE.items[MINE.pick];
    it.st = b.dataset.k;
    if (!it.at) it.at = "11-30 21:04";
    if (it.st === "rejected" && !it.why) it.why = "简介太短，请写清楚适合谁、包含哪些内容。";
    PAGES.market.area();
  },
  "mk-pick": (b) => {
    const it = MINE.items[MINE.pick];
    const a = it[b.dataset.g];
    const i = a.indexOf(b.dataset.v);
    if (i >= 0) a.splice(i, 1);
    else if (a.length >= 3) { toast(`${b.dataset.g === "stage" ? "学段" : "学科"}最多选 3 个`, false); return; }
    else a.push(b.dataset.v);
    b.classList.toggle("on", i < 0);
    document.getElementById("mk-cnt-" + b.dataset.g).textContent = `已选 ${a.length} / 最多 3 个`;
  },
  "mk-diff": (b) => {
    MINE.items[MINE.pick].diff = b.dataset.v;
    b.parentNode.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
  },
  "mk-untag": (b) => {
    const it = MINE.items[MINE.pick];
    it.tags = it.tags.filter((t) => t !== b.dataset.v);
    PAGES.market.area();
  },
  "mk-save": () => toast("草稿已保存"),
  "mk-submit": (b) => {
    if (!PAGES.market.validate()) return;
    b.classList.add("dis");
    b.innerHTML = '<span class="spin" style="width:13px;height:13px"></span>提交中…';
    setTimeout(() => {
      const it = MINE.items[MINE.pick];
      it.st = "pending"; it.at = "12-01 10:26";
      PAGES.market.area();
      toast("已提交上架，管理员审核后会通知你");
    }, 700);
  },
  "mk-withdraw": () => confirmBox("撤回上架申请？", "撤回后回到“还没上架”，可以继续修改，改好再提交。", "撤回申请", () => {
    MINE.items[MINE.pick].st = "draft";
    PAGES.market.area();
    toast("已撤回申请");
  }, false),
  "mk-off": () => confirmBox("下架这本书？", "下架后市场里搜不到；已经加入的 214 位学习者还能继续学，你也可以随时重新上架。", "下架", () => {
    MINE.items[MINE.pick].st = "off";
    PAGES.market.area();
    toast("已下架");
  }),
  "mk-relist": () => {
    MINE.items[MINE.pick].st = "pending";
    MINE.items[MINE.pick].at = "12-01 10:30";
    PAGES.market.area();
    toast("已重新提交，审核通过后恢复上架");
  },
  "mk-newlist": () => openModal(`<h3>上架其他内容</h3><p class="muted">选一份你创作的内容。上架后别人可以加入学习，你仍是作者，能改内容、发布更新。</p>
    <div class="lst">${[["calc", "精通之路", "隐函数与参数方程求导", "6 个知识点"], ["linear", "课程", "线代笔记：行列式 5 讲", "草稿，5 课时"], ["eng", "练习集", "考研英语长难句 40 句", "40 题"]].map((r) => `<label class="li">${av(r[0], 30)}<div style="flex:1"><div style="font-weight:600">${r[2]}</div><div class="muted small">${r[1]} · ${r[3]}</div></div><input type="radio" name="mk-nl"></label>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="mk-nlok">填写上架信息</button></div>`),
  "mk-nlok": () => { closeModal(); toast("原型：新内容会出现在左侧列表，状态为“还没上架”"); },
});
