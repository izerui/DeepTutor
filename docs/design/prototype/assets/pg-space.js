"use strict";
/* ===== 学习空间：对话与资料、个性化（人格 / 技能 / MCP / CLI / 记忆）、更多项目（密语） ===== */
const SP = { sec: "history", admin: false, hq: "", hsub: "全部", harch: false, pedit: null, ptab: "edit", stab: "全部", stag: "", mem: "l1", l1: 0, node: "mistake", jgen: false };

Object.assign(P, {
  persona: '<circle cx="12" cy="9" r="4"/><path d="M5 20c1.3-3.5 3.8-5 7-5s5.7 1.5 7 5"/><path d="M17 4l1.5-1.5M19 7h2"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
  term: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10l3 2-3 2M12 15h5"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V4z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h-1V4z"/>',
  journal: '<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M6 3v18M9 8h6M9 12h6"/>',
  whisper: '<path d="M4 6h10v7H8l-4 3z"/><path d="M14 9h6v7l-3-2h-5v-1"/>',
  tag2: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/><path d="M12 8v4l3 2"/>',
});

const SP_SECS = [
  { g: "对话与资料", items: [["history", "history", "聊天历史"], ["journal", "journal", "学习日志"], ["bank", "list", "题库"], ["kb", "book", "知识中心"], ["notes", "note", "笔记本"]] },
  { g: "个性化", items: [["persona", "persona", "人格"], ["skills", "bolt", "技能"], ["mcp", "plug", "MCP 服务"], ["cli", "term", "CLI 应用"], ["memory", "brain", "记忆"]] },
  { g: "更多项目", items: [["miyu", "whisper", "密语"]] },
];

const SP_HIST = [
  { t: "隐函数求导，dy/dx 怎么出来的", s: "高等数学", m: "聊天", at: "今天 10:20", n: 14, st: "未读" },
  { t: "第 6 关：隐函数与参数方程求导", s: "高等数学", m: "精通之路", at: "今天 09:05", n: 22, st: "运行中" },
  { t: "洛必达什么时候不能用", s: "高等数学", m: "解题", at: "昨天", n: 9, st: "空闲" },
  { t: "第 3 章错题复盘", s: "高等数学", m: "测验", at: "11 月 28 日", n: 31, st: "空闲" },
  { t: "行列式按行展开的符号规律", s: "线性代数", m: "聊天", at: "11 月 27 日", n: 6, st: "空闲" },
  { t: "特征值的几何意义（可视化）", s: "线性代数", m: "可视化", at: "11 月 26 日", n: 5, st: "失败" },
  { t: "Unit 3 长难句拆解", s: "考研英语", m: "聊天", at: "11 月 27 日", n: 18, st: "空闲" },
  { t: "阅读题干定位技巧", s: "考研英语", m: "主动提问", at: "11 月 24 日", n: 12, st: "空闲" },
  { t: "帮我排一下 12 月复习计划", s: "未分类", m: "聊天", at: "11 月 30 日", n: 8, st: "空闲" },
  { t: "国庆假期复习安排", s: "未分类", m: "聊天", at: "10 月 1 日", n: 11, st: "空闲", arch: true },
  { t: "极限的 ε-δ 定义", s: "高等数学", m: "聊天", at: "10 月 12 日", n: 16, st: "空闲", arch: true },
];

const SP_PERSONAS = [
  { n: "socratic-tutor", d: "只提问不给答案，陪你自己把题想通", src: "内置", body: "# 苏格拉底式导师\n\n- 每次只问一个问题\n- 学生答错时，不直接纠正，而是追问“你是怎么得到这一步的？”\n- 学生连续卡住 3 次，才给出提示" },
  { n: "exam-coach", d: "考研冲刺：按真题频率排重点，讲答题步骤", src: "我的", body: "# 考研冲刺教练\n\n回答时先说**这个知识点在真题里出现过几次**，再讲解。\n\n- 解题过程按得分点分步写\n- 结尾给一道同类型真题改编题" },
  { n: "gentle-explainer", d: "慢一点、多举生活里的例子", src: "我的", body: "# 耐心讲解\n\n- 先用一个生活里的例子引入\n- 公式出现前先说它想解决什么问题\n- 每段不超过 4 句话" },
];

const SP_SKILLS = [
  { n: "错题归因", d: "分析一道错题的错因，归到知识点、审题、计算三类之一", tags: ["错题", "数学"], src: "内置", on: true },
  { n: "真题改编", d: "按指定知识点改编一道考研真题，附评分细则", tags: ["出题", "数学"], src: "内置", on: true },
  { n: "长难句拆解", d: "标出主干、从句和非谓语，给出直译和意译", tags: ["英语", "阅读"], src: "预设", on: true },
  { n: "费曼复述检查", d: "让你用自己的话讲一遍，指出讲不清的地方", tags: ["复习"], src: "预设", on: false },
  { n: "公式卡片", d: "把一节内容整理成公式＋适用条件＋反例的卡片", tags: ["笔记", "数学"], src: "我的", on: true },
];

const SP_EDUHUB = [
  ["考研政治选择题速记", "把知识点编成口诀和对比表", "政治", "1.8 万次使用"],
  ["几何直觉讲解", "用 GeoGebra 画图讲线代和空间解析几何", "数学", "9,420 次使用"],
  ["作文模板拆解", "拆解英语大作文结构，标出可替换句型", "英语", "1.2 万次使用"],
  ["番茄钟复盘", "每个番茄钟结束后问 3 个问题做复盘", "复习", "6,300 次使用"],
];

const SP_MEM_L1 = [
  ["PROFILE.md", "学习者档案", "# 陈一诺\n\n- 考研 2027，数学一＋英语一\n- 目标：数学 130，英语 75\n- 每天可用时间：工作日 4 小时，周末 8 小时\n- 偏好：先做例题再听讲；晚上 9 点后效率高"],
  ["SUBJECTS.md", "科目与资料", "# 科目\n\n## 高等数学\n资料：同济七版（上册）、真题 2010–2024、笔记《第 2 章 导数》\n进度：精通之路 5/12 关\n\n## 线性代数\n进度：精通之路 2/9 关\n\n## 考研英语\n阅读 Unit 1–3"],
  ["GOALS.md", "阶段目标", "# 12 月\n\n- [ ] 上册第 1–4 章过一遍精通之路\n- [x] 建好真题知识库\n- [ ] 英语阅读每天 2 篇"],
];

const SP_L2 = [
  ["chat", "聊天", "最近 7 天 23 次对话，集中在隐函数求导和洛必达；常用“解题”模式，喜欢让导师先给提示再给完整步骤。", "今天 10:30"],
  ["quiz", "练习", "本周答题 84 道，正确率 71%。“漏乘 y′”是最常见错因（3 次），两个重要极限已稳定掌握。", "今天 09:40"],
  ["reader", "沉浸阅读", "在读《阅读练习 Unit 3》，查词频率高的是学术动词；批注 12 条，其中 5 条是长难句。", "昨天"],
  ["calc", "精通之路", "高等数学 5/12 关，第 6 关改成“先例题后讲解”；线性代数 2/9 关。", "今天 09:05"],
  ["guide", "笔记", "《第 2 章 导数》15 个块、3 张闪卡；收藏夹“高数聊天精选” 18 条。", "今天 10:42"],
];

const SP_L3 = [
  { t: "求导时容易漏乘 y′（隐函数、复合函数都出现过）", src: ["练习 3 次", "聊天 2 次", "笔记"], conf: "高" },
  { t: "先做例题、卡住再听讲的方式效果更好", src: ["精通之路", "聊天"], conf: "中" },
  { t: "英语长难句的主要障碍是非谓语作主语", src: ["沉浸阅读", "练习 1 次"], conf: "中" },
  { t: "晚上 9 点以后答题正确率比白天高 12%", src: ["练习统计"], conf: "低" },
];

const SP_GRAPH = {
  nodes: [
    { id: "me", x: 340, y: 210, r: 30, t: "陈一诺", c: "#1F1E1C", fc: "var(--card)", d: "考研 2027 · 数学一＋英语一", src: "L1 学习者档案" },
    { id: "calc", x: 150, y: 110, r: 24, t: "高等数学", c: "#F2B49B", d: "精通之路 5/12 关，目标 130 分", src: "L1 科目与资料" },
    { id: "eng", x: 560, y: 110, r: 24, t: "考研英语", c: "#B8DCD6", d: "阅读 Unit 1–3，目标 75 分", src: "L1 科目与资料" },
    { id: "implicit", x: 70, y: 240, r: 19, t: "隐函数求导", c: "#F7D9CC", d: "第 6 关，学习中", src: "L2 精通之路" },
    { id: "mistake", x: 170, y: 340, r: 22, t: "漏乘 y′", c: "var(--badbg)", st: "var(--bad)", d: "跨模块规律：练习错 3 次、聊天里问过 2 次、笔记里有收藏", src: "L3 跨模块知识" },
    { id: "chain", x: 300, y: 380, r: 18, t: "链式法则", c: "#F7D9CC", d: "已掌握（第 5 关）；是“漏乘 y′”的根源", src: "L2 练习" },
    { id: "style", x: 470, y: 330, r: 20, t: "先例题后讲解", c: "var(--okbg)", d: "学习方式偏好，已用于第 6 关", src: "L3 跨模块知识" },
    { id: "night", x: 600, y: 250, r: 18, t: "晚上效率高", c: "var(--hover)", d: "置信度低：只来自练习统计", src: "L3 跨模块知识" },
    { id: "nonfin", x: 640, y: 380, r: 18, t: "非谓语作主语", c: "#DCEFEC", d: "长难句主要障碍", src: "L3 跨模块知识" },
  ],
  edges: [["me", "calc"], ["me", "eng"], ["calc", "implicit"], ["implicit", "mistake"], ["mistake", "chain"], ["me", "style"], ["me", "night"], ["eng", "nonfin"], ["style", "implicit"], ["chain", "calc"]],
};

PAGES.space = {
  render(el) {
    this.css();
    el.innerHTML = `${topnav("space")}
    <div class="bwrap" style="position:relative">
      <aside class="side sp-side" id="sp-side"></aside>
      <main class="main sp-main" id="sp-main"></main>
    </div>`;
    this.side();
    this.main();
  },

  side() {
    document.getElementById("sp-side").innerHTML = SP_SECS.map((g) => `<div class="g">${g.g}</div>${g.items.map((t) => `<button class="${t[0] === SP.sec ? "on" : ""}" data-a="sp-sec" data-k="${t[0]}">${ic(t[1], 16)}<span style="flex:1">${t[2]}</span>${t[0] === "mcp" ? `<span class="sp-adm">${SP.admin ? "" : ic("lock", 12)}仅管理员</span>` : t[0] === "history" ? '<span class="muted small">9</span>' : ""}</button>`).join("")}`).join('<div class="sp-gap"></div>') +
      `<div class="sp-role"><div class="muted small">原型视角</div><div class="seg" style="margin-top:6px;width:100%"><button style="flex:1" class="${SP.admin ? "" : "on"}" data-a="sp-role" data-v="0">学习者</button><button style="flex:1" class="${SP.admin ? "on" : ""}" data-a="sp-role" data-v="1">管理员</button></div></div>`;
  },

  main() {
    const box = document.getElementById("sp-main");
    closeDrawer();
    box.innerHTML = `<div class="sp-w">${this[SP.sec]()}</div>`;
    if (SP.sec === "history") this.bindHist();
    if (SP.sec === "persona" && SP.pedit) this.bindPersona();
  },

  ph(t, d, right = "") {
    return `<div class="ph"><div><h1>${t}</h1><div class="muted">${d}</div></div>${right ? `<div class="row" style="margin-left:auto">${right}</div>` : ""}</div>`;
  },

  /* ---------- 对话与资料 ---------- */
  history() {
    return `${this.ph("聊天历史", "这个学习空间里的所有对话。重开会接着原来的上下文继续。", `<button class="btn" data-a="go" data-p="chat">${ic("plus", 15)}新对话</button>`)}
      <div class="row" style="margin-bottom:14px;flex-wrap:wrap">
        <div style="position:relative;width:260px"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" id="sp-hq" style="padding-left:36px" placeholder="搜索对话…" value="${SP.hq}"></div>
        <div class="seg">${["全部", "高等数学", "线性代数", "考研英语", "未分类"].map((s) => `<button class="${s === SP.hsub ? "on" : ""}" data-a="sp-hsub" data-v="${s}">${s}</button>`).join("")}</div>
        <div class="seg" style="margin-left:auto"><button class="${SP.harch ? "" : "on"}" data-a="sp-harch" data-v="0">进行中</button><button class="${SP.harch ? "on" : ""}" data-a="sp-harch" data-v="1">已归档 ${SP_HIST.filter((h) => h.arch).length}</button></div>
      </div>
      <div id="sp-htable">${this.histTable()}</div>`;
  },
  histTable() {
    const q = SP.hq.trim();
    const rows = SP_HIST.filter((h) => !!h.arch === SP.harch && (SP.hsub === "全部" || h.s === SP.hsub) && (!q || h.t.includes(q)));
    if (!rows.length) return `<div class="sp-empty">${ic(SP.harch ? "archive" : "search", 24)}<div style="font-weight:600;margin-top:6px">${q ? `没有找到“${q}”` : SP.harch ? "没有归档的对话" : "这个科目下还没有对话"}</div><div class="muted">${q ? "换个关键词，或者切到“已归档”看看。" : "在聊天里选这个科目开始一段对话。"}</div></div>`;
    const st = { 空闲: '<span class="muted small">空闲</span>', 运行中: '<span class="tag warn"><span class="spin" style="width:10px;height:10px;border-width:1.5px"></span>运行中</span>', 未读: '<span class="tag dark">未读</span>', 失败: '<span class="tag bad">失败</span>' };
    return `<div class="card" style="overflow:hidden"><table class="tb"><thead><tr><th>对话</th><th>科目</th><th>模式</th><th>最近活动</th><th>消息</th><th>状态</th><th></th></tr></thead><tbody>
      ${rows.map((h) => { const i = SP_HIST.indexOf(h); return `<tr><td style="font-weight:500">${h.t}</td><td>${h.s === "未分类" ? '<span class="muted">未分类</span>' : `<span class="row" style="gap:6px">${av({ 高等数学: "calc", 线性代数: "linear", 考研英语: "eng" }[h.s], 18)}${h.s}</span>`}</td><td class="muted">${h.m}</td><td class="muted">${h.at}</td><td class="muted">${h.n}</td><td>${st[h.st]}</td>
        <td style="text-align:right;white-space:nowrap">${h.arch ? `<button class="btn sm ghost" data-a="sp-arch" data-i="${i}">从归档恢复</button>` : `<button class="btn sm ghost" data-a="go" data-p="chat">${h.st === "失败" ? "重试" : "重开"}</button><button class="ibtn" data-a="sp-arch" data-i="${i}" title="归档">${ic("archive", 15)}归档</button>`}</td></tr>`; }).join("")}
      </tbody></table></div>`;
  },
  bindHist() {
    const i = document.getElementById("sp-hq");
    i.addEventListener("input", () => { SP.hq = i.value; document.getElementById("sp-htable").innerHTML = this.histTable(); });
  },

  journal() {
    const days = [
      ["今天 · 12 月 1 日", "学习 1.2 小时 · 答题 14 道 · 掌握 1 个知识点", ["复习了两个重要极限 2 道到期题，全对", "第 6 关看完讲解第 2 段，例题 2 漏乘 y′", "笔记《第 2 章 导数》新增 Dito 例题 1 段"], true],
      ["11 月 30 日", "学习 2.5 小时 · 答题 31 道", ["和导师排了 12 月复习计划", "英语阅读 Unit 3 读完第 1–2 段，批注 5 条"]],
      ["11 月 29 日", "学习 3.1 小时 · 答题 39 道 · 掌握 2 个知识点", ["精通之路：第 5 关“求导法则与高阶导数”通过", "错题：3 道漏乘 y′ 进入错题本"]],
    ];
    return `${this.ph("学习日志", "每天自动记下学了什么、卡在哪；只给你自己看。", `<button class="btn ghost" data-a="sp-jexp">${ic("upload", 15)}导出 Markdown</button><button class="btn" data-a="sp-jgen" ${SP.jgen ? "disabled" : ""}>${ic("sparkle", 15)}生成本周小结</button>`)}
      <div id="sp-jsum"></div>
      ${days.map((d) => `<div class="card sp-day"><div class="row"><b class="serif" style="font-size:18px">${d[0]}</b>${d[3] ? '<span class="tag warn">记录中</span>' : ""}<span class="muted small" style="margin-left:auto">${d[1]}</span></div><ul>${d[2].map((x) => `<li>${x}</li>`).join("")}</ul></div>`).join("")}`;
  },

  bank() {
    return `${this.ph("题库", "所有地方做过的题都汇到这里：聊天测验、精通之路、练习集、导入的题。", `<button class="btn" data-a="go" data-p="practice">去练习页${ic("chev", 15)}</button>`)}
      <div class="grid2" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px">${[["128", "题目总数"], ["4", "未结错题"], ["3", "今天到期"], ["71%", "近 30 天正确率"]].map((s) => `<div class="stat"><div class="n">${s[0]}</div><div class="muted small">${s[1]}</div></div>`).join("")}</div>
      <div class="card" style="overflow:hidden"><table class="tb"><thead><tr><th>最近加入</th><th>来源</th><th>状态</th></tr></thead><tbody>
      ${[["求 y = x<sup>x</sup> 的导数", "测验 · 高等数学", '<span class="tag bad">错题</span>'], ["由 xy = e<sup>x+y</sup> 求 y′", "精通之路 · 第 6 关", '<span class="tag bad">错题</span>'], ["lim<sub>x→0</sub> (1 + 2x)<sup>1/x</sup>", "练习 · 到期复习", '<span class="tag warn">今天到期</span>'], ["行列式按第 2 行展开的符号", "测验 · 线性代数", '<span class="tag warn">今天到期</span>'], ["calling… 作主语的句子成分", "沉浸阅读 · 就这一页测一测", '<span class="tag ok">已掌握</span>']].map((r) => `<tr><td style="font-weight:500">${r[0]}</td><td class="muted">${r[1]}</td><td>${r[2]}</td></tr>`).join("")}
      </tbody></table></div>`;
  },

  kb() {
    return `${this.ph("知识中心", "这个学习空间可以检索的知识库。上传、建索引、换引擎都在知识中心里做。", `<button class="btn" data-a="go" data-p="kb">打开知识中心${ic("chev", 15)}</button>`)}
      <div class="lst" style="background:var(--card)">${[["高等数学 · 同济七版（上册）", "LightRAG · 3 份文档", '<span class="tag ok">已索引</span><span class="tag dark">默认</span>'], ["考研数学真题 2010–2024", "PageIndex · 15 份文档", '<span class="tag ok">已索引</span>'], ["考研英语外刊精读", "LightRAG · 24 份文档", '<span class="tag warn">索引中 62%</span>'], ["线代讲义扫描版", "WeKnora · 2 份文档", '<span class="tag bad">失败</span>']].map((r) => `<div class="li" style="padding:14px 16px">${ic("book", 17)}<div style="flex:1"><b style="font-weight:600">${r[0]}</b><div class="muted small">${r[1]}</div></div><span class="row" style="gap:6px">${r[2]}</span></div>`).join("")}</div>
      <div class="muted small">聊天输入框里的“知识库”可以选：选择知识库 / 无知识库 / 跟随工作区（就是这里的默认）。</div>`;
  },

  notes() {
    return `${this.ph("笔记本", "块式笔记和收藏夹。Dito 在笔记里帮你写，写入前都先给你审核。", `<button class="btn" data-a="go" data-p="notes">打开笔记${ic("chev", 15)}</button>`)}
      <div class="grid2"><div class="card" style="padding:18px 20px"><div class="pr-h">最近编辑的页面</div>${[["第 2 章 导数", "今天 10:42 · 15 个块"], ["12 月复习计划", "11 月 30 日"], ["错题复盘：求导法则", "11 月 29 日"]].map((r) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line2)">${ic("note", 16)}<span style="flex:1">${r[0]}</span><span class="muted small">${r[1]}</span></div>`).join("")}</div>
      <div class="card" style="padding:18px 20px"><div class="pr-h">收藏夹</div>${[["高数聊天精选", "18 条记录"], ["英语长难句", "9 条记录"], ["阅读摘录", "0 条记录"]].map((r) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line2)">${ic("folder", 16)}<span style="flex:1">${r[0]}</span><span class="muted small">${r[1]}</span></div>`).join("")}</div></div>`;
  },

  /* ---------- 个性化 ---------- */
  persona() {
    if (SP.pedit) return this.personaForm();
    return `${this.ph("人格", "人格决定导师说话的方式。聊天时在输入框“人格”里切换。", `<button class="btn ghost" data-a="go" data-p="chat">${ic("chat", 15)}在聊天里起草</button><button class="btn" data-a="sp-pnew">${ic("plus", 15)}新建人格</button>`)}
      <div class="sp-cards">${SP_PERSONAS.map((p, i) => `<button class="card sp-pc ${p.fresh ? "rise" : ""}" data-a="sp-pedit" data-i="${i}"><div class="row" style="gap:10px">${av(["guide", "solve", "reader"][i % 3], 36)}<div style="flex:1;min-width:0"><div class="sp-code">${p.n}</div><div class="muted small">${p.src === "内置" ? "内置 · 只读" : "我的"}</div></div>${i === 1 ? '<span class="tag ok">正在使用</span>' : ""}</div><div style="margin-top:10px;color:#3C3A35">${p.d}</div></button>`).join("")}</div>`;
  },
  personaForm() {
    const p = SP.pedit === "new" ? { n: "", d: "", body: "# 新人格\n\n- 说话风格：\n- 什么时候给提示：\n", src: "我的" } : SP_PERSONAS[SP.pedit];
    const ro = p.src === "内置";
    return `<button class="ibtn" style="margin:-6px 0 8px -10px" data-a="sp-pback">${ic("back", 15)}人格</button>
      ${this.ph(SP.pedit === "new" ? "新建人格" : p.n, ro ? "内置人格只读。想改的话先复制一份。" : "改动保存后，下一条消息开始生效。", ro ? `<button class="btn" data-a="sp-pcopy">${ic("copy", 15)}复制为我的人格</button>` : SP.pedit === "new" ? "" : `<button class="btn danger" data-a="sp-pdel">${ic("trash", 15)}删除</button>`)}
      <div class="card" style="padding:22px 24px;max-width:860px">
        <div class="grid2">
          <div class="fld"><label>名称 <b>*</b></label><input class="inp sp-mono" id="sp-pn" value="${p.n}" placeholder="比如 exam-coach" ${ro ? "disabled" : ""}><span class="small" id="sp-pnh" style="color:var(--sub)">只能用小写字母和连字符</span></div>
          <div class="fld"><label>描述 <b>*</b></label><input class="inp" id="sp-pd" value="${p.d}" placeholder="一句话说明这个人格适合什么时候用" ${ro ? "disabled" : ""}></div>
        </div>
        <div class="fld"><div class="row"><label style="font-size:13px;color:var(--sub)">正文（Markdown）</label><div class="seg" style="margin-left:auto"><button class="${SP.ptab === "edit" ? "on" : ""}" data-a="sp-ptab" data-v="edit">编辑</button><button class="${SP.ptab === "prev" ? "on" : ""}" data-a="sp-ptab" data-v="prev">预览</button></div></div>
          ${SP.ptab === "edit" ? `<textarea class="ta sp-mono" id="sp-pb" rows="12" ${ro ? "disabled" : ""}>${p.body}</textarea>` : `<div class="sp-prev">${this.md(document.getElementById("sp-pb") ? document.getElementById("sp-pb").value : p.body)}</div>`}</div>
        ${ro ? "" : `<div class="row"><span class="muted small">在你确认之前不会保存任何内容</span><button class="btn ghost" style="margin-left:auto" data-a="sp-pback">取消</button><button class="btn" data-a="sp-psave">保存</button></div>`}
      </div>`;
  },
  bindPersona() {
    const n = document.getElementById("sp-pn");
    if (!n || n.disabled) return;
    n.addEventListener("input", () => this.checkName(false));
  },
  checkName(strict) {
    const n = document.getElementById("sp-pn"); const h = document.getElementById("sp-pnh");
    const v = n.value;
    let err = "";
    if (!v && strict) err = "名称不能为空";
    else if (v && !/^[a-z-]+$/.test(v)) err = "名称只能包含小写字母和连字符（a–z、-），不能有空格、数字或中文";
    else if (v && (/^-|-$/.test(v) || /--/.test(v))) err = "连字符不能放在开头、结尾，也不能连着写";
    else if (v && SP_PERSONAS.some((p, i) => p.n === v && i !== SP.pedit)) err = "已经有同名的人格";
    n.classList.toggle("err", !!err);
    h.style.color = err ? "var(--bad)" : "var(--sub)";
    h.textContent = err || (v ? "格式正确" : "只能用小写字母和连字符");
    return !err;
  },
  md(s) {
    return s.replace(/</g, "&lt;").split("\n").map((l) => l.startsWith("# ") ? `<h3>${l.slice(2)}</h3>` : l.startsWith("- ") ? `<li>${l.slice(2)}</li>` : l.trim() ? `<p>${l}</p>` : "").join("").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  },

  skills() {
    const list = SP_SKILLS.filter((s) => (SP.stab === "全部" || s.src === SP.stab || (SP.stab === "导入" && s.src === "EduHub")) && (!SP.stag || s.tags.includes(SP.stag)));
    const tags = [...new Set(SP_SKILLS.flatMap((s) => s.tags))];
    return `${this.ph("技能", "技能是一段可复用的做法，导师在合适的时候自动调用，也可以在输入框“技能”里点名。", `<button class="btn ghost" data-a="sp-stags">${ic("tag2", 15)}管理标签</button><button class="btn ghost" data-a="sp-hub">${ic("globe", 15)}从 EduHub 导入</button><button class="btn" data-a="sp-snew">${ic("plus", 15)}新建技能</button>`)}
      <div class="row" style="margin-bottom:14px;flex-wrap:wrap"><div class="seg">${["全部", "内置", "预设", "我的", "EduHub"].map((t) => `<button class="${t === SP.stab ? "on" : ""}" data-a="sp-stab" data-v="${t}">${t}</button>`).join("")}</div>
        <div class="row" style="gap:6px;margin-left:8px">${tags.map((t) => `<button class="chip ${t === SP.stag ? "sp-chipon" : ""}" style="height:30px" data-a="sp-stag" data-v="${t}">${t}</button>`).join("")}</div></div>
      ${list.length ? `<div class="sp-cards">${list.map((s) => { const i = SP_SKILLS.indexOf(s); return `<div class="card sp-sk ${s.fresh ? "rise" : ""}"><div class="row"><b style="font-weight:600;font-size:15px">${s.n}</b><span class="tag ${s.src === "内置" ? "dark" : s.src === "EduHub" ? "line" : ""}">${s.src}</span><label class="sp-sw" style="margin-left:auto" title="${s.on ? "已启用" : "已停用"}"><input type="checkbox" ${s.on ? "checked" : ""} data-a="sp-son" data-i="${i}"><i></i></label></div>
        <div class="muted" style="margin:6px 0 10px;min-height:44px">${s.d}</div><div class="row" style="gap:6px">${s.tags.map((t) => `<span class="tag">${t}</span>`).join("")}${s.src === "内置" || s.src === "预设" ? '<span class="muted small" style="margin-left:auto">只读</span>' : `<button class="ibtn" style="margin-left:auto" data-a="sp-sdel" data-i="${i}">${ic("trash", 14)}删除</button>`}</div></div>`; }).join("")}</div>`
        : `<div class="sp-empty">${ic("bolt", 24)}<div style="font-weight:600;margin-top:6px">这里还没有技能</div><div class="muted">从 EduHub 导入别人做好的，或者自己新建一个。</div><button class="btn sm ghost" style="margin-top:10px" data-a="sp-hub">从 EduHub 导入</button></div>`}`;
  },

  mcp() {
    if (!SP.admin) return `${this.ph("MCP 服务", "MCP 服务让导师能调用外部工具（画图、查资料、操作软件）。")}
      <div class="card sp-lock">${ic("lock", 28)}<div class="serif" style="font-size:20px;margin-top:10px">已锁定——请联系管理员开通</div><div class="muted" style="max-width:460px;margin:6px auto 0">添加和配置 MCP 服务需要管理员权限，因为它们能在服务器上运行程序。下面是管理员已经开通、你可以直接使用的服务。</div></div>
      <div class="sub-h" style="margin-top:22px">可以使用的服务</div>
      <div class="lst" style="background:var(--card)">${[["GeoGebra", "画函数图像、几何作图 · 6 个工具"], ["arXiv 论文检索", "按关键词查论文摘要 · 2 个工具"]].map((r) => `<div class="li" style="padding:14px 16px">${ic("plug", 17)}<div style="flex:1"><b style="font-weight:600">${r[0]}</b><div class="muted small">${r[1]}</div></div><span class="tag ok">管理员已开通</span></div>`).join("")}</div>
      <div class="muted small">在聊天输入框的“MCP”里可以选择本次对话用哪些服务。</div>`;
    return `${this.ph("MCP 服务", "管理员视角：添加、测试、停用 MCP 服务。学习者只能使用已开通的服务。", `<button class="btn" data-a="sp-mcpadd">${ic("plus", 15)}添加服务</button>`)}
      <div class="card" style="overflow:hidden"><table class="tb"><thead><tr><th>服务</th><th>连接方式</th><th>工具</th><th>状态</th><th>对学习者开放</th><th></th></tr></thead><tbody id="sp-mcpt">
      ${[["GeoGebra", "stdio · npx geogebra-mcp", "6", "ok", true], ["arXiv 论文检索", "HTTP · https://mcp.xinghe.edu/arxiv", "2", "ok", true], ["文件系统（只读）", "stdio · ~/DeepTutor/workspace", "4", "off", false], ["学校课表", "HTTP · https://mcp.xinghe.edu/timetable", "—", "bad", false]].map((r, i) => `<tr><td style="font-weight:600">${r[0]}</td><td class="muted sp-mono" style="font-size:12.5px">${r[1]}</td><td>${r[2]}</td><td>${r[3] === "ok" ? '<span class="tag ok">运行中</span>' : r[3] === "off" ? '<span class="tag">已停用</span>' : '<span class="tag bad">连接失败</span>'}</td><td><label class="sp-sw"><input type="checkbox" ${r[4] ? "checked" : ""} ${r[3] === "bad" ? "disabled" : ""} data-a="sp-mcpopen"><i></i></label></td>
        <td style="text-align:right;white-space:nowrap"><button class="btn sm ghost" data-a="sp-mcptest">测试</button><button class="ibtn" data-a="sp-mcpdel" data-n="${r[0]}">${ic("trash", 14)}</button></td></tr>`).join("")}
      </tbody></table></div>`;
  },

  cli() {
    return `${this.ph("CLI 应用", "导师在“执行”工具里可以调用的本机命令行程序。只会在你确认后运行。", `<button class="btn ghost" data-a="sp-clicheck">${ic("refresh", 15)}重新检测</button>`)}
      <div class="sp-cards" id="sp-cli">${[["pandoc", "文档格式转换：把笔记导出成 Word、PDF", "3.6.2", "ok", true], ["manim", "数学动画：可视化和视频讲解要用", "0.18.1", "ok", true], ["ffmpeg", "音视频处理：视频讲解合成旁白", "7.1", "ok", false], ["gnuplot", "画函数图像和数据图", "", "miss", false]].map((r) => `<div class="card sp-sk"><div class="row"><span class="sp-mono" style="font-weight:600;font-size:15px">${r[0]}</span>${r[3] === "ok" ? `<span class="tag ok">已安装 ${r[2]}</span>` : '<span class="tag warn">未安装</span>'}<label class="sp-sw" style="margin-left:auto"><input type="checkbox" ${r[4] ? "checked" : ""} ${r[3] === "ok" ? "" : "disabled"} data-a="sp-clion" data-n="${r[0]}"><i></i></label></div><div class="muted" style="margin-top:6px">${r[1]}</div>${r[3] === "ok" ? "" : `<div class="code" style="margin-top:10px;font-size:12.5px;padding:8px 12px">brew install ${r[0]}</div>`}</div>`).join("")}</div>
      <div class="banner info" style="margin-top:16px">${ic("shield", 16)}<span>每次运行前导师都会把完整命令给你看，你点“允许”才执行。</span></div>`;
  },

  memory() {
    const tabs = [["l1", "L1 工作区镜像"], ["l2", "L2 各模块摘要"], ["l3", "L3 跨模块知识"], ["graph", "记忆图谱"]];
    let body = "";
    if (SP.mem === "l1") {
      const f = SP_MEM_L1[SP.l1];
      body = `<div class="row" style="margin-bottom:12px"><span class="muted">学习空间里的目标、科目和资料，原样镜像给导师读。你改文件，导师下一条消息就知道。</span><span class="muted small" style="margin-left:auto" id="sp-l1t">同步于 今天 10:42</span><button class="btn sm ghost" data-a="sp-l1sync">${ic("refresh", 14)}立即同步</button></div>
        <div class="sp-l1"><div class="sp-files">${SP_MEM_L1.map((x, i) => `<button class="${i === SP.l1 ? "on" : ""}" data-a="sp-l1" data-i="${i}">${ic("file", 15)}<span><span class="sp-mono">${x[0]}</span><br><span class="muted small">${x[1]}</span></span></button>`).join("")}</div>
        <div class="card" style="flex:1;min-width:0;padding:14px 16px"><div class="row" style="margin-bottom:8px"><span class="sp-mono" style="font-weight:600">${f[0]}</span><span class="muted small">~/DeepTutor/workspaces/考研2027/memory/</span><button class="btn sm" style="margin-left:auto" data-a="sp-l1save">保存</button></div><textarea class="ta sp-mono" rows="13">${f[2]}</textarea></div></div>`;
    } else if (SP.mem === "l2") {
      body = `<div class="muted" style="margin-bottom:12px">每个模块自己的近况摘要，由后台模型定期整理。觉得不对可以直接改，或让它重新整理。</div>
        <div class="sp-cards">${SP_L2.map((m, i) => `<div class="card sp-sk" id="sp-l2-${i}"><div class="row">${av(m[0], 28)}<b style="font-weight:600">${m[1]}</b><span class="muted small" style="margin-left:auto">更新于 ${m[3]}</span></div><div class="sp-l2t" style="margin:10px 0">${m[2]}</div><div class="row" style="gap:4px"><button class="ibtn" data-a="sp-l2re" data-i="${i}">${ic("refresh", 14)}重新整理</button><button class="ibtn" data-a="sp-l2ed" data-i="${i}">${ic("edit", 14)}编辑</button></div></div>`).join("")}</div>`;
    } else if (SP.mem === "l3") {
      body = `<div class="row" style="margin-bottom:12px"><span class="muted">从多个模块里归纳出的规律。导师会用它们调整讲法和出题。</span><label class="sp-sw" style="margin-left:auto"><input type="checkbox" checked data-a="sp-memw"><i></i></label><span class="small">允许导师写入新规律</span></div>
        <div id="sp-l3">${SP_L3.map((m, i) => `<div class="card sp-l3" id="sp-l3-${i}"><div style="flex:1"><div style="font-weight:600;font-size:15px">${m.t}</div><div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><span class="muted small">证据</span>${m.src.map((s) => `<span class="tag line">${s}</span>`).join("")}<span class="tag ${m.conf === "高" ? "ok" : m.conf === "中" ? "" : "warn"}">置信度 ${m.conf}</span></div></div><button class="btn sm ghost" data-a="sp-l3fix" data-i="${i}">修正</button><button class="btn sm danger" data-a="sp-l3del" data-i="${i}">忘掉</button></div>`).join("")}</div>`;
    } else {
      body = `<div class="muted" style="margin-bottom:12px">L1–L3 的记忆连成图。点一个节点看它从哪来。</div><div class="sp-gwrap"><div class="card sp-graph">${this.graph()}</div><div class="card sp-gside" id="sp-gside">${this.gnode()}</div></div>`;
    }
    return `${this.ph("记忆", "导师记得的关于你的事，分三层。你能看到、改掉、删掉每一条。", `<button class="btn danger" data-a="sp-memclear">${ic("trash", 15)}清空记忆</button>`)}
      <div class="tabs">${tabs.map((t) => `<button class="${SP.mem === t[0] ? "on" : ""}" data-a="sp-mem" data-v="${t[0]}">${t[1]}</button>`).join("")}</div>${body}`;
  },
  graph() {
    const N = Object.fromEntries(SP_GRAPH.nodes.map((n) => [n.id, n]));
    return `<svg viewBox="0 0 710 440" width="100%" style="display:block">
      ${SP_GRAPH.edges.map((e) => { const a = N[e[0]], b = N[e[1]]; const on = SP.node === e[0] || SP.node === e[1]; return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${on ? "var(--sub)" : "var(--line)"}" stroke-width="${on ? 2 : 1.5}"/>`; }).join("")}
      ${SP_GRAPH.nodes.map((n) => `<g class="sp-gn ${SP.node === n.id ? "on" : ""}" data-a="sp-node" data-id="${n.id}" style="cursor:pointer"><circle cx="${n.x}" cy="${n.y}" r="${n.r + (SP.node === n.id ? 4 : 0)}" fill="${n.c}" stroke="${SP.node === n.id ? "var(--ink)" : n.st || "rgba(0,0,0,.12)"}" stroke-width="${SP.node === n.id ? 2.5 : 1.5}"/><text x="${n.x}" y="${n.y + n.r + 18}" text-anchor="middle" font-size="13" fill="#3C3A35" stroke="var(--card)" stroke-width="5" stroke-linejoin="round" paint-order="stroke" font-family="PingFang SC, sans-serif" font-weight="${n.id === "me" || SP.node === n.id ? 600 : 400}">${n.t}</text>${n.id === "me" ? `<text x="${n.x}" y="${n.y + 5}" text-anchor="middle" font-size="15" fill="var(--card)" font-weight="600" font-family="PingFang SC, sans-serif">诺</text>` : ""}</g>`).join("")}
      <g font-size="12" fill="var(--sub)" font-family="PingFang SC, sans-serif"><circle cx="20" cy="20" r="6" fill="#F7D9CC"/><text x="32" y="24">知识点</text><circle cx="92" cy="20" r="6" fill="var(--badbg)" stroke="var(--bad)"/><text x="104" y="24">易错规律</text><circle cx="176" cy="20" r="6" fill="var(--okbg)"/><text x="188" y="24">学习偏好</text></g>
    </svg>`;
  },
  gnode() {
    const n = SP_GRAPH.nodes.find((x) => x.id === SP.node);
    const nb = SP_GRAPH.edges.filter((e) => e.includes(n.id)).map((e) => SP_GRAPH.nodes.find((x) => x.id === (e[0] === n.id ? e[1] : e[0])).t);
    return `<div class="muted small">${n.src}</div><div class="serif" style="font-size:20px;margin:4px 0 8px">${n.t}</div><div>${n.d}</div>
      <div class="sub-h">相连的记忆</div><div class="row" style="gap:6px;flex-wrap:wrap">${nb.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
      ${n.id === "me" ? "" : `<div class="row" style="margin-top:18px"><button class="btn sm ghost" data-a="sp-mem" data-v="${n.src.startsWith("L1") ? "l1" : n.src.startsWith("L2") ? "l2" : "l3"}">去 ${n.src.slice(0, 2)} 查看</button><button class="btn sm danger" data-a="sp-gforget" data-id="${n.id}">忘掉</button></div>`}`;
  },

  /* ---------- 更多项目 ---------- */
  miyu() {
    return `${this.ph("密语", "心理咨询练习用的双席位督导房间：一个席位是来访者，一个是受训者；AI 督导在结束后给复盘。", `<button class="btn" data-a="sp-mynew">${ic("plus", 15)}新建房间</button>`)}
      <div class="banner info">${ic("shield", 16)}<span>房间里的对话只保存在你的学习空间，不进入记忆，也不会出现在聊天历史里。</span></div>
      <div class="sp-cards" id="sp-rooms">${[["初次访谈 · 学业焦虑", "来访者：AI 扮演（个案：考研压力）", "受训者：你", "进行中", "warn"], ["倾听与共情练习", "来访者：AI 扮演（个案：室友矛盾）", "受训者：你", "已结束 · 有督导复盘", "ok"], ["同伴互练", "来访者：等待加入", "受训者：你", "等待来访者", ""]].map((r, i) => `<div class="card sp-sk"><div class="row"><b style="font-weight:600;font-size:15px">${r[0]}</b><span class="tag ${r[4]}" style="margin-left:auto">${r[3]}</span></div>
        <div class="sp-seats"><div class="sp-seat">${av("partner", 28)}<span>${r[1]}</span></div><div class="sp-seat">${av("mentor", 28)}<span>${r[2]}</span></div></div>
        <div class="row">${i === 2 ? `<button class="btn sm ghost" data-a="sp-myinv">${ic("copy", 14)}复制邀请链接</button>` : ""}${i === 1 ? '<button class="btn sm ghost" data-a="sp-myrev">看督导复盘</button>' : ""}<button class="btn sm" style="margin-left:auto" data-a="sp-myenter" data-n="${r[0]}">${i === 1 ? "回看" : "进入房间"}</button></div></div>`).join("")}</div>`;
  },

  css() {
    if (document.getElementById("sp-css")) return;
    const s = document.createElement("style");
    s.id = "sp-css";
    s.textContent = `
.sp-side{display:flex;flex-direction:column;overflow:auto;width:228px}
.sp-gap{height:6px}
.sp-side button{height:36px}
.sp-side .g{padding-top:4px}
.sp-adm{display:inline-flex;align-items:center;gap:3px;font-size:12px;color:var(--sub);font-weight:400}
.sp-role{margin-top:auto;padding:14px 12px 44px;border-top:1px solid var(--line)}
.sp-main{padding:28px var(--page-gutter) 60px}
.sp-empty{border:1px dashed var(--line);border-radius:18px;padding:40px;text-align:center;color:var(--sub);background:var(--inset)}
.sp-day{padding:16px 20px;margin-bottom:12px}
.sp-day ul{margin:10px 0 0;padding-left:20px;line-height:1.9;color:var(--text)}
.sp-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.sp-pc{text-align:left;padding:18px;transition:box-shadow .2s}
.sp-pc:hover{box-shadow:0 10px 30px rgba(60,50,30,.07)}
.sp-code,.sp-mono{font-family:var(--mono)}
.sp-code{font-weight:600;font-size:15px}
.sp-sk{padding:16px 18px;display:flex;flex-direction:column}
.sp-prev{border:1px solid var(--line);border-radius:10px;padding:12px 16px;min-height:280px;background:var(--inset);line-height:1.8}
.sp-prev h3{font-family:var(--serif);margin:0 0 8px;font-size:20px}.sp-prev p{margin:0 0 6px}
.inp.err{border-color:var(--bad);box-shadow:0 0 0 3px var(--badbg)}
.inp:disabled,.ta:disabled{background:var(--inset);color:var(--text)}
.sp-sw{position:relative;display:inline-flex;align-items:center;cursor:pointer}
.sp-sw input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}
.sp-sw i{width:36px;height:20px;border-radius:999px;background:var(--line);position:relative;transition:background .2s}
.sp-sw i::after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:var(--card);transition:transform .2s;box-shadow:0 1px 2px rgba(0,0,0,.15)}
.sp-sw input:checked+i{background:var(--ok)}.sp-sw input:checked+i::after{transform:translateX(16px)}
.sp-sw input:disabled+i{opacity:.45}
.sp-chipon{border-color:var(--ink);background:var(--ink);color:var(--contrast)}
.sp-lock{padding:38px;text-align:center;color:var(--text);background:var(--inset)}
.sp-l1{display:flex;gap:14px}
.sp-files{width:220px;flex:none;display:flex;flex-direction:column;gap:4px}
.sp-files button{display:flex;gap:10px;align-items:flex-start;text-align:left;padding:10px 12px;border-radius:12px;line-height:1.4}
.sp-files button:hover{background:var(--hover)}.sp-files button.on{background:var(--card);box-shadow:inset 0 0 0 1px var(--line)}
.sp-files svg{margin-top:2px}
.sp-l2t{line-height:1.75;color:var(--text);flex:1}
.sp-l3{display:flex;align-items:center;gap:10px;padding:14px 18px;margin-bottom:10px}
.sp-gwrap{display:flex;gap:14px;align-items:stretch}
.sp-graph{flex:1;min-width:0;padding:10px}
.sp-gside{width:280px;flex:none;padding:18px 20px}
.sp-gn:hover circle{stroke:var(--ink)}
.sp-seats{display:flex;flex-direction:column;gap:8px;margin:12px 0 14px;padding:12px;border-radius:12px;background:var(--soft)}
.sp-seat{display:flex;align-items:center;gap:10px;font-size:13.5px}
`;
    document.head.appendChild(s);
  },
};

Object.assign(HANDLERS, {
  "sp-sec": (b) => { SP.sec = b.dataset.k; SP.pedit = null; PAGES.space.side(); PAGES.space.main(); },
  "sp-role": (b) => { SP.admin = b.dataset.v === "1"; PAGES.space.side(); if (SP.sec === "mcp") PAGES.space.main(); toast(SP.admin ? "已切换到管理员视角（原型）" : "已切换到学习者视角（原型）"); },
  "sp-hsub": (b) => { SP.hsub = b.dataset.v; PAGES.space.main(); },
  "sp-harch": (b) => { SP.harch = b.dataset.v === "1"; PAGES.space.main(); },
  "sp-arch": (b) => { const h = SP_HIST[+b.dataset.i]; h.arch = !h.arch; PAGES.space.main(); toast(h.arch ? `已归档“${h.t}”` : `已恢复“${h.t}”`); },
  "sp-jexp": () => toast("已导出 学习日志-2026-12.md"),
  "sp-jgen": () => {
    SP.jgen = true; PAGES.space.main();
    document.getElementById("sp-jsum").innerHTML = `<div class="card sp-day" style="background:var(--inset)"><div class="row"><span class="spin"></span><span>正在读本周 7 天的日志…</span></div></div>`;
    setTimeout(() => {
      SP.jgen = false;
      const b = document.querySelector("[data-a=sp-jgen]"); if (b) b.disabled = false;
      const s = document.getElementById("sp-jsum");
      if (s) s.innerHTML = `<div class="card sp-day rise" style="border-color:var(--goodline);background:var(--okbg)"><div class="row"><b class="serif" style="font-size:18px">本周小结 · 11 月 25 日–12 月 1 日</b><span class="tag ok" style="margin-left:auto">刚生成</span></div><ul><li>学习 14.6 小时，答题 152 道，正确率从 64% 升到 71%</li><li>掌握 3 个知识点：两个重要极限、无穷小的比较、求导法则</li><li>反复出现的问题：隐函数求导漏乘 y′（已写进记忆 L3）</li><li>下周建议：先过第 6 关，再开微分中值定理；英语保持每天 2 篇</li></ul></div>`;
    }, 1500);
  },
  "sp-pnew": () => { SP.pedit = "new"; SP.ptab = "edit"; PAGES.space.main(); document.getElementById("sp-pn").focus(); },
  "sp-pedit": (b) => { SP.pedit = +b.dataset.i; SP.ptab = "edit"; PAGES.space.main(); },
  "sp-pback": () => { SP.pedit = null; PAGES.space.main(); },
  "sp-ptab": (b) => {
    const n = document.getElementById("sp-pn"), d = document.getElementById("sp-pd"), t = document.getElementById("sp-pb");
    const keep = { n: n.value, d: d.value, body: t ? t.value : SP.pbody };
    if (t) SP.pbody = t.value;
    SP.ptab = b.dataset.v; PAGES.space.main();
    document.getElementById("sp-pn").value = keep.n; document.getElementById("sp-pd").value = keep.d;
    if (SP.ptab === "edit") document.getElementById("sp-pb").value = keep.body;
    else document.querySelector(".sp-prev").innerHTML = PAGES.space.md(keep.body);
  },
  "sp-psave": () => {
    if (!PAGES.space.checkName(true)) { document.getElementById("sp-pn").focus(); toast("名称格式不对", false); return; }
    const d = document.getElementById("sp-pd").value.trim();
    if (!d) { const i = document.getElementById("sp-pd"); i.classList.add("err"); i.focus(); toast("请写一句描述", false); return; }
    const t = document.getElementById("sp-pb");
    const body = t ? t.value : SP.pbody;
    const n = document.getElementById("sp-pn").value;
    if (SP.pedit === "new") SP_PERSONAS.push({ n, d, body, src: "我的", fresh: true });
    else Object.assign(SP_PERSONAS[SP.pedit], { n, d, body });
    SP.pedit = null; PAGES.space.main(); SP_PERSONAS.forEach((p) => { p.fresh = false; });
    toast(`人格“${n}”已保存`);
  },
  "sp-pcopy": () => { const p = SP_PERSONAS[SP.pedit]; SP_PERSONAS.push({ n: p.n + "-copy", d: p.d, body: p.body, src: "我的" }); SP.pedit = SP_PERSONAS.length - 1; PAGES.space.main(); toast("已复制，可以改了"); },
  "sp-pdel": () => { const p = SP_PERSONAS[SP.pedit]; confirmBox(`删除人格“${p.n}”？`, "正在用它的对话会换回默认人格。删除后不能恢复。", "删除", () => { SP_PERSONAS.splice(SP.pedit, 1); SP.pedit = null; PAGES.space.main(); toast("人格已删除"); }); },
  "sp-stab": (b) => { SP.stab = b.dataset.v; PAGES.space.main(); },
  "sp-stag": (b) => { SP.stag = SP.stag === b.dataset.v ? "" : b.dataset.v; PAGES.space.main(); },
  "sp-son": (b) => { const s = SP_SKILLS[+b.dataset.i]; s.on = b.checked; toast(s.on ? `已启用“${s.n}”` : `已停用“${s.n}”，导师不会再自动调用`); },
  "sp-sdel": (b) => { const s = SP_SKILLS[+b.dataset.i]; confirmBox(`删除技能“${s.n}”？`, "删除后导师不再调用它。从 EduHub 导入的技能可以重新导入。", "删除", () => { SP_SKILLS.splice(+b.dataset.i, 1); PAGES.space.main(); toast("技能已删除"); }); },
  "sp-hub": () => openModal(`<h3>从 EduHub 导入</h3><p class="muted">EduHub 是社区分享的技能库，导入后会出现在“EduHub”分类里，可以随时停用。</p>
    <div style="position:relative;margin-bottom:10px"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" style="padding-left:36px" placeholder="搜索技能"></div>
    <div class="lst">${SP_EDUHUB.map((h, i) => { const got = SP_SKILLS.some((s) => s.n === h[0]); return `<div class="li"><div style="flex:1"><b style="font-weight:600">${h[0]}</b><div class="muted small">${h[1]} · ${h[3]}</div></div><span class="tag">${h[2]}</span>${got ? '<span class="tag ok">已导入</span>' : `<button class="btn sm ghost" data-a="sp-hubget" data-i="${i}">导入</button>`}</div>`; }).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">完成</button></div>`, true),
  "sp-hubget": (b) => {
    const h = SP_EDUHUB[+b.dataset.i];
    b.outerHTML = `<span class="spin" id="sp-hubsp-${b.dataset.i}"></span>`;
    setTimeout(() => {
      const sp = document.getElementById("sp-hubsp-" + SP_EDUHUB.indexOf(h));
      if (+SP_EDUHUB.indexOf(h) === 1 && sp) { sp.outerHTML = `<span class="tag bad">导入失败：需要 GeoGebra MCP</span>`; return; }
      SP_SKILLS.push({ n: h[0], d: h[1], tags: [h[2]], src: "EduHub", on: true, fresh: true });
      if (sp) sp.outerHTML = '<span class="tag ok">已导入</span>';
      PAGES.space.main(); toast(`已导入“${h[0]}”`);
    }, 1100);
  },
  "sp-snew": () => openModal(`<h3>新建技能</h3><p class="muted">写清楚“什么时候用”和“怎么做”，导师会照着执行。也可以在聊天里让导师帮你起草。</p>
    <div class="fld"><label>名称 <b>*</b></label><input class="inp" id="sp-sn" placeholder="比如：洛必达检查"></div>
    <div class="fld"><label>什么时候用</label><input class="inp" id="sp-sd" placeholder="比如：学生要用洛必达法则求极限时"></div>
    <div class="fld"><label>标签</label><div class="row" style="gap:6px;flex-wrap:wrap">${[...new Set(SP_SKILLS.flatMap((s) => s.tags))].map((t, i) => `<label class="chip" style="height:30px;cursor:pointer"><input type="checkbox" value="${t}" class="sp-stagc" ${i === 1 ? "checked" : ""}>${t}</label>`).join("")}</div></div>
    <div class="fld"><label>做法（Markdown）</label><textarea class="ta sp-mono" rows="5">1. 先检查是不是 0/0 或 ∞/∞ 型\n2. 检查分子分母是否可导\n3. 求导后再判断极限是否存在</textarea></div>
    <div class="mfoot"><span class="muted small" style="margin-right:auto">在你确认之前不会保存任何内容</span><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="sp-snewok">确认并保存</button></div>`),
  "sp-snewok": () => {
    const n = document.getElementById("sp-sn").value.trim();
    if (!n) { document.getElementById("sp-sn").classList.add("err"); toast("请填写名称", false); return; }
    const tags = [...document.querySelectorAll(".sp-stagc:checked")].map((x) => x.value);
    SP_SKILLS.push({ n, d: document.getElementById("sp-sd").value.trim() || "自定义技能", tags: tags.length ? tags : ["未分类"], src: "我的", on: true, fresh: true });
    closeModal(); SP.stab = "全部"; SP.stag = ""; PAGES.space.main(); toast(`技能“${n}”已保存`);
  },
  "sp-stags": () => {
    const tags = [...new Set(SP_SKILLS.flatMap((s) => s.tags))];
    openModal(`<h3>管理标签</h3><p class="muted">改名会同步到所有用这个标签的技能。</p>
      <div class="lst" id="sp-tagl">${tags.map((t) => `<div class="li">${ic("tag2", 15)}<input class="inp" style="height:32px;flex:1" value="${t}" data-old="${t}"><span class="muted small" style="width:60px">${SP_SKILLS.filter((s) => s.tags.includes(t)).length} 个技能</span><button class="ibtn" data-a="sp-tagdel" data-t="${t}" aria-label="删除">${ic("trash", 14)}</button></div>`).join("")}</div>
      <div class="row"><input class="inp" id="sp-tagnew" placeholder="新标签"><button class="btn sm ghost" data-a="sp-tagadd">添加</button></div>
      <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="sp-tagok">保存</button></div>`);
  },
  "sp-tagadd": () => { const i = document.getElementById("sp-tagnew"); const v = i.value.trim(); if (!v) return; document.getElementById("sp-tagl").insertAdjacentHTML("beforeend", `<div class="li rise">${ic("tag2", 15)}<input class="inp" style="height:32px;flex:1" value="${v.replace(/"/g, "")}" data-old=""><span class="muted small" style="width:60px">0 个技能</span><span style="width:30px"></span></div>`); i.value = ""; },
  "sp-tagdel": (b) => { b.closest(".li").style.opacity = ".4"; b.closest(".li").dataset.del = b.dataset.t; b.outerHTML = '<span class="small" style="color:var(--bad);width:30px">删除</span>'; },
  "sp-tagok": () => {
    document.querySelectorAll("#sp-tagl .li").forEach((li) => {
      const inp = li.querySelector("input"); const old = inp.dataset.old;
      SP_SKILLS.forEach((s) => { if (li.dataset.del) s.tags = s.tags.filter((t) => t !== li.dataset.del); else if (old && inp.value.trim() && old !== inp.value.trim()) s.tags = s.tags.map((t) => (t === old ? inp.value.trim() : t)); });
    });
    SP.stag = ""; closeModal(); PAGES.space.main(); toast("标签已更新");
  },
  "sp-mcpadd": () => openModal(`<h3>添加 MCP 服务</h3><div class="fld"><label>名称 <b>*</b></label><input class="inp" placeholder="比如：Wolfram 计算"></div>
    <div class="fld"><label>连接方式</label><div class="seg" style="width:fit-content"><button class="on">stdio（本机命令）</button><button>HTTP</button></div></div>
    <div class="fld"><label>命令</label><input class="inp sp-mono" placeholder="npx -y @example/mcp-server"></div>
    <div class="fld"><label>环境变量</label><textarea class="ta sp-mono" rows="2" placeholder="API_KEY=..."></textarea></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="sp-mcpaddok">添加并测试</button></div>`),
  "sp-mcpaddok": () => { closeModal(); toast("正在启动服务…"); setTimeout(() => toast("已连接，发现 3 个工具；默认不对学习者开放"), 1200); },
  "sp-mcpopen": (b) => toast(b.checked ? "已对学习者开放" : "学习者不能再使用这个服务"),
  "sp-mcptest": (b) => { b.innerHTML = '<span class="spin" style="width:12px;height:12px"></span>'; setTimeout(() => { b.textContent = "测试"; toast(b.closest("tr").querySelector(".tag.bad") ? "连接失败：远端返回 502" : "连接正常，响应 180 ms", !b.closest("tr").querySelector(".tag.bad")); }, 1000); },
  "sp-mcpdel": (b) => confirmBox(`删除 MCP 服务“${b.dataset.n}”？`, "所有学习者都将不能再使用它，正在进行的对话里调用它会失败。", "删除", () => { b.closest("tr").remove(); toast("已删除"); }),
  "sp-clicheck": (b) => { b.innerHTML = '<span class="spin" style="width:14px;height:14px"></span>检测中'; setTimeout(() => { b.innerHTML = `${ic("refresh", 15)}重新检测`; toast("检测完成：3 个已安装，1 个未安装"); }, 1100); },
  "sp-clion": (b) => toast(b.checked ? `导师可以调用 ${b.dataset.n}` : `已禁止调用 ${b.dataset.n}`),
  "sp-mem": (b) => { SP.mem = b.dataset.v; PAGES.space.main(); },
  "sp-l1": (b) => { SP.l1 = +b.dataset.i; PAGES.space.main(); },
  "sp-l1save": () => toast("已保存，导师下一条消息就会读到"),
  "sp-l1sync": (b) => { b.innerHTML = '<span class="spin" style="width:12px;height:12px"></span>同步中'; setTimeout(() => { b.innerHTML = `${ic("refresh", 14)}立即同步`; const t = document.getElementById("sp-l1t"); if (t) t.textContent = "同步于 刚刚"; toast("工作区镜像已同步"); }, 1000); },
  "sp-l2re": (b) => {
    const c = document.getElementById("sp-l2-" + b.dataset.i); const t = c.querySelector(".sp-l2t");
    t.innerHTML = '<span class="row muted"><span class="spin"></span>正在重新整理…</span>';
    setTimeout(() => { t.textContent = SP_L2[+b.dataset.i][2]; c.querySelector(".muted.small").textContent = "更新于 刚刚"; c.classList.add("rise"); toast(`“${SP_L2[+b.dataset.i][1]}”摘要已更新`); }, 1300);
  },
  "sp-l2ed": (b) => {
    const c = document.getElementById("sp-l2-" + b.dataset.i); const t = c.querySelector(".sp-l2t");
    if (t.querySelector("textarea")) { SP_L2[+b.dataset.i][2] = t.querySelector("textarea").value; t.textContent = SP_L2[+b.dataset.i][2]; b.innerHTML = `${ic("edit", 14)}编辑`; toast("摘要已保存"); return; }
    t.innerHTML = `<textarea class="ta" rows="4">${SP_L2[+b.dataset.i][2]}</textarea>`; b.innerHTML = `${ic("check", 14)}保存`;
  },
  "sp-memw": (b) => toast(b.checked ? "导师可以写入新规律" : "导师不再写入新规律，已有的保留"),
  "sp-l3fix": (b) => { const m = SP_L3[+b.dataset.i]; openModal(`<h3>修正这条记忆</h3><div class="fld"><label>内容</label><textarea class="ta" rows="3" id="sp-l3t">${m.t}</textarea></div><div class="muted small">改过的记忆会标为“你确认过”，置信度设为高。</div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="sp-l3ok" data-i="${b.dataset.i}">保存</button></div>`); },
  "sp-l3ok": (b) => { const m = SP_L3[+b.dataset.i]; m.t = document.getElementById("sp-l3t").value.trim() || m.t; m.conf = "高"; m.src = [...new Set([...m.src, "你确认过"])]; closeModal(); PAGES.space.main(); toast("记忆已修正"); },
  "sp-l3del": (b) => { const m = SP_L3[+b.dataset.i]; confirmBox("忘掉这条记忆？", `“${m.t}”会从记忆里删除，导师之后不会再用它。相关的练习记录不受影响。`, "忘掉", () => { SP_L3.splice(+b.dataset.i, 1); PAGES.space.main(); toast("已忘掉"); }); },
  "sp-node": (b) => { SP.node = b.dataset.id; document.querySelector(".sp-graph").innerHTML = PAGES.space.graph(); document.getElementById("sp-gside").innerHTML = PAGES.space.gnode(); },
  "sp-gforget": (b) => { const n = SP_GRAPH.nodes.find((x) => x.id === b.dataset.id); confirmBox(`忘掉“${n.t}”？`, "这个节点和它的连线会从记忆图谱里删除。", "忘掉", () => { SP_GRAPH.nodes.splice(SP_GRAPH.nodes.indexOf(n), 1); SP_GRAPH.edges = SP_GRAPH.edges.filter((e) => !e.includes(n.id)); SP.node = "me"; PAGES.space.main(); toast("已忘掉"); }); },
  "sp-memclear": () => confirmBox("清空全部记忆？", "L2 摘要、L3 跨模块知识和记忆图谱都会清空，导师会像第一次见你一样。L1 工作区镜像是你的文件，不会删除。", "清空记忆", () => toast("记忆已清空（原型里没有真的删除）")),
  "sp-mynew": () => openModal(`<h3>新建密语房间</h3><p class="muted">两个席位各坐一人；AI 可以扮演来访者，结束后 AI 督导给复盘。</p>
    <div class="fld"><label>房间名称 <b>*</b></label><input class="inp" id="sp-myn" placeholder="比如：初次访谈 · 失眠"></div>
    <div class="grid2"><div class="fld"><label>来访者席位</label><select class="inp"><option>AI 扮演 · 个案：考研压力</option><option>AI 扮演 · 个案：室友矛盾</option><option>邀请一位同伴</option></select></div>
    <div class="fld"><label>受训者席位</label><select class="inp"><option>我</option><option>邀请一位同伴</option></select></div></div>
    <div class="fld"><label>督导</label><label class="row" style="gap:8px"><input type="checkbox" checked>结束后由 AI 督导生成复盘（只给房间里的两个人看）</label></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="sp-mynewok">创建房间</button></div>`),
  "sp-mynewok": () => {
    const n = document.getElementById("sp-myn").value.trim();
    if (!n) { document.getElementById("sp-myn").classList.add("err"); toast("请填写房间名称", false); return; }
    closeModal();
    document.getElementById("sp-rooms").insertAdjacentHTML("afterbegin", `<div class="card sp-sk rise"><div class="row"><b style="font-weight:600;font-size:15px">${n.replace(/</g, "&lt;")}</b><span class="tag" style="margin-left:auto">新建</span></div><div class="sp-seats"><div class="sp-seat">${av("partner", 28)}<span>来访者：AI 扮演（个案：考研压力）</span></div><div class="sp-seat">${av("mentor", 28)}<span>受训者：你</span></div></div><div class="row"><button class="btn sm" style="margin-left:auto" data-a="sp-myenter" data-n="${n.replace(/"/g, "")}">进入房间</button></div></div>`);
    toast("房间已创建");
  },
  "sp-myinv": () => toast("邀请链接已复制，24 小时内有效"),
  "sp-myrev": () => openDrawer(document.querySelector("#pg-space .bwrap"), `<div class="dh">${av("mentor", 36)}<div><div class="serif" style="font-size:19px">督导复盘</div><div class="muted small">倾听与共情练习 · 32 分钟</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
    <div class="db"><div class="dsec"><h4>做得好的</h4><div class="muted">开场说明了保密原则；第 12 分钟用复述确认了来访者的感受。</div></div><div class="dsec"><h4>可以试试</h4><div class="muted">来访者提到“和室友一句话都不想说”时，可以先停留在感受上，再问具体事件。</div></div><div class="dsec"><h4>下次练习</h4><div class="muted">开放式提问：目标是封闭式问题少于 3 个。</div></div></div>`),
  "sp-myenter": (b) => openModal(`<h3>${b.dataset.n}</h3><p class="muted">房间界面是独立的全屏视图，原型里只示意入口。</p><div class="sp-seats"><div class="sp-seat">${av("partner", 28)}<span>来访者席位 · 已就座</span></div><div class="sp-seat">${av("mentor", 28)}<span>受训者席位 · 你</span></div></div><div class="mfoot"><button class="btn ghost" data-a="close">关闭</button></div>`),
});
