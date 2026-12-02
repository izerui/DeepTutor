"use strict";
/* ===== 练习集 /practice-sets：我加入的练习（作答、交卷看对错）／我出的练习（编辑器、成绩页） ===== */
Object.assign(P, {
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  dn: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
});

const PS = { tab: "joined", view: "list", si: 0, cur: 0, ans: {}, flag: {}, left: 31 * 60 + 47, timer: null, onlyWrong: false, ei: 0, loading: false };

/* 「极限与连续 · 综合 20 题」题目 */
const PS_Q = [
  { k: "single", s: "lim<sub>x→0</sub> sin 3x / x =", o: ["1", "3", "1/3", "0"], a: 1, ex: "sin 3x ~ 3x。" },
  { k: "single", s: "lim<sub>x→∞</sub> (1 + 1/x)<sup>2x</sup> =", o: ["e", "e<sup>2</sup>", "2e", "1"], a: 1, ex: "[(1 + 1/x)<sup>x</sup>]<sup>2</sup> → e<sup>2</sup>。" },
  { k: "single", s: "lim<sub>x→0</sub> (1 − cos x) / x<sup>2</sup> =", o: ["1", "1/2", "2", "0"], a: 1, ex: "1 − cos x ~ x<sup>2</sup>/2。" },
  { k: "blank", s: "lim<sub>x→0</sub> (e<sup>x</sup> − 1) / x = ____", a: "1", ex: "e<sup>x</sup> − 1 ~ x。" },
  { k: "single", s: "x → 0 时，tan x − sin x 是 x 的几阶无穷小？", o: ["1 阶", "2 阶", "3 阶", "4 阶"], a: 2, ex: "tan x − sin x = tan x (1 − cos x) ~ x<sup>3</sup>/2。不能分别替换后相减。" },
  { k: "single", s: "lim<sub>x→0</sub> ln(1 + 2x) / x =", o: ["1", "2", "1/2", "不存在"], a: 1, ex: "ln(1 + 2x) ~ 2x。" },
  { k: "blank", s: "lim<sub>x→1</sub> (x<sup>2</sup> − 1) / (x − 1) = ____", a: "2", ex: "约去 x − 1 后代入。" },
  { k: "single", s: "x = 0 是 f(x) = sin x / x 的哪类间断点？", o: ["可去间断点", "跳跃间断点", "无穷间断点", "振荡间断点"], a: 0, ex: "极限存在为 1，但函数在 0 处无定义。" },
  { k: "single", s: "lim<sub>x→0</sub> x · sin(1/x) =", o: ["0", "1", "∞", "不存在"], a: 0, ex: "无穷小乘有界量仍是无穷小。" },
  { k: "blank", s: "lim<sub>x→∞</sub> (3x<sup>2</sup> + 1) / (x<sup>2</sup> − 2) = ____", a: "3", ex: "分子分母同次，看最高次系数。" },
  { k: "single", s: "lim<sub>x→0<sup>+</sup></sub> x ln x =", o: ["0", "1", "−∞", "不存在"], a: 0, ex: "写成 ln x / (1/x) 用洛必达。" },
  { k: "single", s: "lim<sub>n→∞</sub> (1 + 2/n)<sup>n</sup> =", o: ["e", "2e", "e<sup>2</sup>", "1"], a: 2, ex: "凑成 [(1 + 2/n)<sup>n/2</sup>]<sup>2</sup>。" },
  { k: "blank", s: "lim<sub>x→0</sub> (√(1 + x) − 1) / x = ____", a: "1/2", ex: "√(1 + x) − 1 ~ x/2。" },
  { k: "single", s: "f(x) = (x<sup>2</sup> − 1)/(x − 1)（x ≠ 1），f(1) = a。f 在 x = 1 连续，则 a =", o: ["0", "1", "2", "不存在"], a: 2, ex: "a 等于 x → 1 时的极限 2。" },
  { k: "single", s: "x → 0 时，下列哪个与 x 是等价无穷小？", o: ["sin 2x", "ln(1 + x)", "1 − cos x", "x<sup>2</sup>"], a: 1, ex: "ln(1 + x) ~ x。" },
  { k: "single", s: "lim<sub>x→0</sub> arcsin x / x =", o: ["0", "1", "π/2", "不存在"], a: 1, ex: "arcsin x ~ x。" },
  { k: "blank", s: "lim<sub>x→0</sub> (1 + 3x)<sup>1/x</sup> = ____", a: "e^3", ex: "[(1 + 3x)<sup>1/(3x)</sup>]<sup>3</sup> → e<sup>3</sup>。" },
  { k: "single", s: "lim<sub>x→∞</sub> x · sin(1/x) =", o: ["0", "1", "∞", "不存在"], a: 1, ex: "令 t = 1/x，化成 sin t / t。" },
  { k: "essay", s: "用夹逼准则求 lim<sub>n→∞</sub> [ n/(n<sup>2</sup>+1) + n/(n<sup>2</sup>+2) + … + n/(n<sup>2</sup>+n) ]，写出放缩过程。", a: "1", ex: "每项夹在 n/(n<sup>2</sup>+n) 与 n/(n<sup>2</sup>+1) 之间，n 项求和两边极限都是 1。" },
  { k: "essay", s: "设 f(x) 在 x = 0 处连续，且 lim<sub>x→0</sub> f(x)/x = 2。求 f(0) 与 f′(0)，写出理由。", a: "f(0)=0, f′(0)=2", ex: "分母趋于 0 而极限存在，所以分子极限 f(0) = 0；再由导数定义得 f′(0) = 2。" },
];
const PS_KIND = { single: "单选", blank: "填空", essay: "解答" };

const PS_JOINED = [
  { k: "calc", n: "极限与连续 · 综合 20 题", by: "数学教研组 · 来自课程「考研数学一 · 强化 60 讲」", q: 20, min: 40, max: 3, used: 2, first: 11, best: 14, rule: "最好的一次" },
  { k: "eng", n: "英语一阅读 · 2015 年 Text 1–4", by: "外语组 刘老师", q: 20, min: 72, max: 0, used: 0, rule: "只算第一次" },
  { k: "linear", n: "线性代数 · 行列式 10 题", by: "作者 林老师", q: 10, min: 20, max: 3, used: 3, first: 7, best: 9, rule: "最好的一次" },
  { k: "quiz", n: "导数应用 · 解答 5 题", by: "考研数学组", q: 5, min: 50, max: 1, used: 1, grading: true, rule: "只算第一次" },
];
const PS_MINE = [
  { k: "calc", n: "求导易错 12 题", status: "pub", takers: 23, min: 30, max: 3, rule: "best", qs: [
    { k: "single", s: "y = x<sup>x</sup>，y′ =", src: "我的题库 · 求导法则" },
    { k: "single", s: "y = sin(x<sup>2</sup>)，y′ =", src: "我的题库 · 复合函数求导" },
    { k: "blank", s: "y = ln(cos x)，y′ = ____", src: "我的题库 · 复合函数求导" },
    { k: "single", s: "y = e<sup>sin x</sup>，y″ 在 x = 0 处的值", src: "AI 出题 · 考研数学讲义 p.86" },
    { k: "essay", s: "y = (x<sup>2</sup> + 1)<sup>sin x</sup>，用对数求导法求 y′", src: "自己写的" },
    { k: "single", s: "y = arcsin √x，y′ =", src: "我的题库 · 复合函数求导" },
    { k: "blank", s: "y = x / (1 + x<sup>2</sup>)，y′(0) = ____", src: "我的题库 · 求导法则" },
    { k: "single", s: "y = |x| 在 x = 0 处", src: "我的题库 · 导数的定义" },
    { k: "blank", s: "y = ln(x + √(1 + x<sup>2</sup>))，y′ = ____", src: "AI 出题 · 考研数学讲义 p.88" },
    { k: "single", s: "y = x<sup>2</sup> sin(1/x)（x ≠ 0），y(0) = 0，则 y′(0) =", src: "我的题库 · 导数的定义" },
    { k: "blank", s: "y = e<sup>2x</sup>，y<sup>(n)</sup> = ____", src: "我的题库 · 高阶导数" },
    { k: "essay", s: "y = tan(x<sup>2</sup> + 1)，求 dy，并写出 x = 0 处的微分", src: "自己写的" },
  ] },
  { k: "linear", n: "隐函数求导 小测", status: "draft", takers: 0, min: 15, max: 0, rule: "first", qs: [
    { k: "blank", s: "由 xy = e<sup>x+y</sup> 确定 y = y(x)，求 y′ = ____", src: "我的题库 · 隐函数求导" },
    { k: "single", s: "x<sup>2</sup> + y<sup>2</sup> = 1 在点 (√2/2, √2/2) 处的切线斜率", src: "我的题库 · 隐函数求导" },
    { k: "essay", s: "由 e<sup>y</sup> + xy = e 确定 y = y(x)，求 y″(0)", src: "自己写的" },
  ] },
];
const PS_BANK = [
  ["由 x = cos t, y = sin t 求 d<sup>2</sup>y/dx<sup>2</sup>", "高等数学 · 参数方程求导", "错 1 次"],
  ["y = arctan(1/x)，求 y′", "高等数学 · 复合函数求导", ""],
  ["x<sup>3</sup> + y<sup>3</sup> − 3xy = 0，求 y′", "高等数学 · 隐函数求导", "错 2 次"],
  ["y = x<sup>2</sup>e<sup>x</sup>，求 y<sup>(n)</sup>", "高等数学 · 高阶导数", ""],
  ["sin(xy) = x + y，求 y′(0)", "高等数学 · 隐函数求导", ""],
];
const PS_ERR = [9, 22, 61, 35, 48, 17, 13, 26, 30, 52, 11, 39];

/* ---------- 样式 ---------- */
const psStyle = document.createElement("style");
psStyle.textContent = `
.ps-side{display:flex;flex-direction:column}
.ps-tip{margin:16px 12px 0;padding:14px;border-top:1px solid var(--line);font-size:13px;color:var(--sub);line-height:1.6}
.ps-main{background:var(--bg)}
.ps-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:16px}
.ps-card{padding:20px 22px;display:flex;flex-direction:column;gap:12px}
.ps-card .nm{font-family:var(--serif);font-weight:700;font-size:19px;line-height:1.3}
.ps-score{display:flex;align-items:baseline;gap:8px}
.ps-score b{font-family:var(--serif);font-size:30px;line-height:1}
.ps-acts{display:flex;gap:8px;align-items:center;margin-top:auto;padding-top:4px}
.ps-meta{display:flex;gap:6px;flex-wrap:wrap}
/* 作答 */
.ps-take{flex:1;min-height:0;display:flex;flex-direction:column}
.ps-bar{height:64px;flex:none;display:flex;align-items:center;gap:14px;padding:0 22px;border-bottom:1px solid var(--line)}
.ps-timer{display:flex;align-items:center;gap:8px;height:38px;padding:0 16px;border-radius:999px;background:#fff;border:1px solid var(--line);font-family:var(--mono);font-size:16px;font-weight:600}
.ps-timer.low{background:var(--warnbg);color:var(--warnt);border-color:#E7C78C}
.ps-tbody{flex:1;min-height:0;display:flex;gap:18px;padding:18px 22px}
.ps-qcard{flex:1;min-width:0;padding:28px 36px;overflow:auto;display:flex;flex-direction:column}
.ps-stem{font-family:"Times New Roman",var(--serif);font-size:26px;line-height:1.5;margin:22px 0 26px}
.ps-qft{display:flex;align-items:center;gap:10px;margin-top:auto;padding-top:22px}
.ps-nav{width:330px;flex:none;padding:20px 22px;display:flex;flex-direction:column}
.ps-nums{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:14px 0}
.ps-num{height:42px;border-radius:12px;border:1px solid var(--line);background:var(--inset);font-weight:600;font-size:14px;position:relative;color:#4D4A43}
.ps-num.done{background:#3A3833;color:#fff;border-color:#3A3833}
.ps-num.cur{box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--ink)}
.ps-num.flag::after{content:"";position:absolute;top:4px;right:4px;width:8px;height:8px;border-radius:50%;background:var(--warn)}
.ps-num.ok{background:var(--okbg);color:var(--ok);border-color:#CFE0D3}
.ps-num.bad{background:var(--badbg);color:var(--bad);border-color:#EBC5BB}
.ps-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--sub)}
.ps-legend i{display:inline-block;width:12px;height:12px;border-radius:5px;vertical-align:-2px;margin-right:4px;border:1px solid var(--line);background:var(--inset)}
.ps-legend i.d{background:#3A3833;border-color:#3A3833}
.ps-legend i.f{background:var(--warn);border-radius:50%;width:9px;height:9px;border:0}
.ps-blank{font-size:20px;height:50px;max-width:320px;font-family:"Times New Roman",var(--serif)}
/* 结果 */
.ps-sum{display:flex;align-items:center;gap:28px;padding:22px 26px}
.ps-big{font-family:var(--serif);font-size:48px;font-weight:700;line-height:1}
.ps-kv{display:flex;flex-direction:column;gap:2px;padding-left:24px;border-left:1px solid var(--line2)}
.ps-kv b{font-size:18px;font-weight:600}
.ps-wrong{display:flex;align-items:center;gap:12px;background:var(--badbg);color:#8A3523;border-radius:14px;padding:12px 16px;margin:16px 0}
.ps-rrow{display:grid;grid-template-columns:34px 52px minmax(0,1fr) 150px 150px;gap:12px;align-items:center;padding:12px 18px;border-bottom:1px solid var(--line2);font-size:14px}
.ps-rrow:last-child{border-bottom:0}
.ps-rrow .tag{justify-self:start}
.ps-rrow .st{font-family:"Times New Roman",var(--serif);font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ps-rrow .ex{grid-column:3 / -1;color:var(--sub);font-size:13px;margin-top:-4px}
.ps-rhead{font-size:12.5px;color:var(--sub);padding:10px 18px;border-bottom:1px solid var(--line)}
/* 编辑器 */
.ps-ed{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;align-items:start}
.ps-qi{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:#fff;margin-bottom:8px}
.ps-qi .st{font-family:"Times New Roman",var(--serif);font-size:17px;line-height:1.5}
.ps-qi.new{background:var(--fresh);animation:flash 1.2s ease-out}
.ps-addbar{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
.ps-form{border:1px solid var(--ink);border-radius:14px;padding:16px 18px;background:#fff;margin-bottom:8px}
.ps-optin{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.ps-optin input[type=radio]{accent-color:#1C1C1C;width:16px;height:16px}
.ps-set .card{padding:18px 20px;margin-bottom:14px}
.ps-set h4{margin:0 0 12px;font-size:14px}
.ps-pick{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line2);cursor:pointer}
.ps-pick:last-child{border-bottom:0}
.ps-pick input{accent-color:#1C1C1C;width:16px;height:16px;flex:none}
.ps-pick .st{font-family:"Times New Roman",var(--serif);font-size:16px}
.ps-pick.dis{color:var(--sub);cursor:not-allowed}
.ps-empty{border:1.5px dashed var(--line);border-radius:16px;padding:34px 20px;text-align:center;color:var(--sub);line-height:1.7;background:#fff}
/* 成绩 */
.ps-err{display:grid;grid-template-columns:200px minmax(0,1fr) 48px;gap:12px;align-items:center;margin-bottom:10px;font-size:13.5px}
.ps-err .lb{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ps-err .bar{height:14px;background:#F1EFEA;border-radius:5px;overflow:hidden}
.ps-err .bar i{display:block;height:100%;background:#C9826F;border-radius:5px}
.ps-err .v{text-align:right;font-weight:600}
`;
document.head.appendChild(psStyle);

const psSet = () => PS_JOINED[PS.si];
const psMine = () => PS_MINE[PS.ei];
const psFmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const psRight = (q, a) => a !== undefined && a !== "" && (q.k === "single" ? a === q.a : q.k === "blank" ? String(a).replace(/\s/g, "").replace("^", "") === String(q.a).replace("^", "") : String(a).trim().length > 4);
const psAnsText = (q, a) => a === undefined || a === "" ? '<span class="muted">没答</span>' : q.k === "single" ? `${String.fromCharCode(65 + a)}. ${q.o[a]}` : q.k === "essay" ? "已写过程" : a;
const psKeyText = (q) => q.k === "single" ? `${String.fromCharCode(65 + q.a)}. ${q.o[q.a]}` : q.a;

PAGES["practice-sets"] = {
  render(el) {
    el.innerHTML = `${topnav("practice-sets")}<div class="bwrap" id="ps-wrap" style="position:relative"></div>`;
    this.draw();
  },

  draw() {
    clearInterval(PS.timer);
    const wrap = document.getElementById("ps-wrap");
    if (PS.view === "take") { this.take(wrap); return; }
    wrap.innerHTML = `<aside class="side ps-side">
        <div class="g">练习集</div>
        ${[["joined", "flag", "我加入的练习", PS_JOINED.length], ["mine", "pen", "我出的练习", PS_MINE.length]].map((t) => `<button class="${t[0] === PS.tab ? "on" : ""}" data-a="ps-tab" data-k="${t[0]}">${ic(t[1], 16)}<span style="flex:1">${t[2]}</span><span class="muted small">${t[3]}</span></button>`).join("")}
        <div class="ps-tip">交卷后，做错的题会自动进<span class="link" data-a="go" data-p="practice">练习 › 错题</span>，排进今日复习。</div>
      </aside>
      <main class="main ps-main" id="ps-main"></main>`;
    const box = document.getElementById("ps-main");
    /* 列表=浏览（铺满加列）；作答结果、编辑=专注；成绩=总览 */
    box.classList.toggle("in-focus", PS.view === "result" || PS.view === "edit");
    box.classList.toggle("in-over", PS.view === "grades");
    if (PS.loading) { box.innerHTML = `<div class="row muted" style="padding:60px;justify-content:center"><span class="spin"></span>正在加载…</div>`; return; }
    ({ list: this.list, result: this.result, edit: this.edit, grades: this.grades }[PS.view]).call(this, box);
  },

  /* ---------- 列表 ---------- */
  list(box) {
    if (PS.tab === "joined") {
      box.innerHTML = `<div class="ph"><div><h1>我加入的练习</h1><div class="muted">从学习市场或课程里加入的练习集。成绩按出题人设的规则算。</div></div>
        <button class="btn ghost" style="margin-left:auto" data-a="go" data-p="market">${ic("search", 15)}去学习市场找练习</button></div>
        <div class="ps-grid">${PS_JOINED.map((s, i) => {
          const left = s.max ? s.max - s.used : Infinity;
          const btn = s.grading ? `<button class="btn dis" disabled><span class="spin"></span>解答题评分中</button>`
            : !s.used ? `<button class="btn" data-a="ps-start" data-i="${i}">${ic("play", 15)}开始</button>`
            : left > 0 ? `<button class="btn" data-a="ps-start" data-i="${i}">${ic("refresh", 15)}再做一次</button>`
            : `<button class="btn dis" disabled title="作答次数已用完">再做一次</button>`;
          return `<div class="card ps-card">
            <div class="row" style="gap:12px;align-items:flex-start">${av(s.k, 40)}<div style="min-width:0"><div class="nm">${s.n}</div><div class="muted small">${s.by}</div></div></div>
            <div class="ps-meta"><span class="tag line">${s.q} 题</span><span class="tag line">限时 ${s.min} 分钟</span><span class="tag line">${s.max ? `最多作答 ${s.max} 次` : "不限次数"}</span><span class="tag line">成绩算：${s.rule}</span></div>
            ${s.best !== undefined ? `<div class="ps-score"><span class="muted">最好成绩</span><b>${s.best} / ${s.q}</b><span class="muted small" style="margin-left:6px">首次 ${s.first} / ${s.q} · 已作答 ${s.used}${s.max ? " / " + s.max : ""} 次</span></div>`
              : s.grading ? `<div class="ps-score"><span class="muted">已交卷，成绩出来后会通知你</span></div>` : `<div class="ps-score"><span class="muted">还没做过</span></div>`}
            <div class="ps-acts">${btn}${s.used && !s.grading ? `<button class="btn ghost" data-a="ps-history" data-i="${i}">作答记录</button>` : ""}
              ${left === 0 && !s.grading ? `<span class="muted small" style="margin-left:auto">作答次数已用完</span>` : s.max && s.used ? `<span class="muted small" style="margin-left:auto">还能作答 ${left} 次</span>` : ""}</div></div>`;
        }).join("")}</div>`;
    } else {
      box.innerHTML = `<div class="ph"><div><h1>我出的练习</h1><div class="muted">你出的练习集，你就是作者。作者能看成绩，不做排名或点评。</div></div>
        <button class="btn" style="margin-left:auto" data-a="ps-new">${ic("plus", 15)}新建练习集</button></div>
        <div class="ps-grid">${PS_MINE.map((s, i) => `<div class="card ps-card">
            <div class="row" style="gap:12px;align-items:flex-start">${av(s.k, 40)}<div style="min-width:0;flex:1"><div class="nm">${s.n}</div><div class="muted small">${s.qs.length} 题 · 限时 ${s.min} 分钟 · ${s.max ? `最多作答 ${s.max} 次` : "不限次数"} · 成绩算：${s.rule === "best" ? "最好的一次" : "只算第一次"}</div></div>
              ${s.status === "pub" ? `<span class="tag ok">已发布</span>` : `<span class="tag">草稿</span>`}</div>
            <div class="ps-score">${s.status === "pub" ? `<b>${s.takers}</b><span class="muted">人作答过</span>` : `<span class="muted">还没发布，只有你看得到</span>`}</div>
            <div class="ps-acts"><button class="btn ghost" data-a="ps-edit" data-i="${i}">${ic("edit", 15)}编辑</button>
              ${s.status === "pub" ? `<button class="btn ghost" data-a="ps-grades" data-i="${i}">${ic("chart", 15)}成绩</button>` : `<button class="btn ghost dis" disabled title="发布后才有成绩">成绩</button>`}</div></div>`).join("")}</div>`;
    }
  },

  /* ---------- 作答 ---------- */
  take(wrap) {
    const s = psSet();
    wrap.innerHTML = `<div class="ps-take">
      <div class="ps-bar">
        <button class="xbtn" style="margin:0" data-a="ps-leave" aria-label="返回">${ic("back", 18)}</button>
        ${av(s.k, 34)}
        <div><div style="font-weight:600;font-size:15px">${s.n}</div><div class="muted small">第 ${s.used + 1} 次作答${s.max ? ` · 最多 ${s.max} 次` : ""} · 成绩算：${s.rule}</div></div>
        <div class="ps-timer" id="ps-timer" style="margin-left:auto">${ic("clock", 16)}<span>${psFmt(PS.left)}</span></div>
        <button class="btn" data-a="ps-submit">交卷</button>
      </div>
      <div class="ps-tbody">
        <section class="card ps-qcard" id="ps-q"></section>
        <aside class="card ps-nav" id="ps-nav"></aside>
      </div></div>`;
    this.question(); this.nav();
    PS.timer = setInterval(() => {
      PS.left = Math.max(0, PS.left - 1);
      const t = document.getElementById("ps-timer");
      if (!t) { clearInterval(PS.timer); return; }
      t.querySelector("span").textContent = psFmt(PS.left);
      t.classList.toggle("low", PS.left < 300);
    }, 1000);
  },

  question() {
    const i = PS.cur; const q = PS_Q[i]; const a = PS.ans[i];
    let body = "";
    if (q.k === "single") body = `<div class="pr-opts">${q.o.map((o, j) => `<button class="opt pr-opt ${a === j ? "on" : ""}" data-a="ps-pick" data-j="${j}"><span class="pr-l">${String.fromCharCode(65 + j)}</span><span>${o}</span></button>`).join("")}</div>`;
    else if (q.k === "blank") body = `<div class="fld"><label>填写答案（分数写成 1/2，幂写成 e^3）</label><input class="inp ps-blank" id="ps-blank" value="${a || ""}" placeholder="在这里填"></div>`;
    else body = `<div class="fld"><label>写出过程，交卷后由 AI 按参考答案评分</label><textarea class="ta" rows="6" id="ps-essay" placeholder="一步一步写，最后写结论">${a || ""}</textarea></div>
      <button class="btn sm ghost" style="align-self:flex-start" data-a="toast" data-m="原型：拍照上传手写过程">${ic("camera", 14)}拍照上传手写过程</button>`;
    document.getElementById("ps-q").innerHTML = `<div class="row" style="gap:8px"><span class="tag dark">第 ${i + 1} 题</span><span class="tag line">${PS_KIND[q.k]}</span><span class="muted small">${q.k === "essay" ? "2 分" : "1 分"}</span>
        <button class="ibtn" style="margin-left:auto" data-a="ps-flag">${ic("flag", 14)}${PS.flag[i] ? "取消标记" : "标记这题"}</button></div>
      <div class="ps-stem">${q.s}</div>${body}
      <div class="ps-qft"><button class="btn ghost ${i === 0 ? "dis" : ""}" data-a="ps-go" data-d="-1" ${i === 0 ? "disabled" : ""}>${ic("back", 15)}上一题</button>
        <span class="muted small">${i + 1} / ${PS_Q.length}</span>
        ${i === PS_Q.length - 1 ? `<button class="btn" style="margin-left:auto" data-a="ps-submit">交卷</button>` : `<button class="btn" style="margin-left:auto" data-a="ps-go" data-d="1">下一题${ic("chev", 15)}</button>`}</div>`;
    const inp = document.getElementById("ps-blank") || document.getElementById("ps-essay");
    if (inp) inp.addEventListener("input", () => { PS.ans[i] = inp.value; PAGES["practice-sets"].nav(); });
  },

  nav() {
    const n = Object.keys(PS.ans).filter((k) => PS.ans[k] !== "" && PS.ans[k] !== undefined).length;
    document.getElementById("ps-nav").innerHTML = `<div class="row" style="justify-content:space-between"><b style="font-weight:600">题号导航</b><span class="muted small">已答 ${n} / ${PS_Q.length}</span></div>
      <div class="prog" style="width:100%;margin-top:10px"><i style="width:${n / PS_Q.length * 100}%"></i></div>
      <div class="ps-nums">${PS_Q.map((q, i) => `<button class="ps-num ${PS.ans[i] !== undefined && PS.ans[i] !== "" ? "done" : ""} ${i === PS.cur ? "cur" : ""} ${PS.flag[i] ? "flag" : ""}" data-a="ps-jump" data-i="${i}">${i + 1}</button>`).join("")}</div>
      <div class="ps-legend"><span><i class="d"></i>已答</span><span><i></i>没答</span><span><i class="f"></i>标记了</span></div>
      <div class="muted small" style="margin-top:auto;line-height:1.6">离开页面计时不会暂停；时间到会自动交卷。每题答案随时保存。</div>
      <button class="btn" style="margin-top:12px;width:100%" data-a="ps-submit">交卷</button>`;
  },

  /* ---------- 交卷后 ---------- */
  result(box) {
    const s = psSet();
    const res = PS_Q.map((q, i) => psRight(q, PS.ans[i]));
    const score = res.filter(Boolean).length;
    const wrong = PS_Q.length - score;
    const best = Math.max(s.best || 0, score);
    const rows = PS_Q.map((q, i) => ({ q, i, ok: res[i] })).filter((r) => !PS.onlyWrong || !r.ok);
    box.innerHTML = `<div class="ph" style="align-items:center"><button class="xbtn" style="margin:0" data-a="ps-back" aria-label="返回">${ic("back", 18)}</button><div><h1>${s.n}</h1><div class="muted">第 ${s.used} 次作答 · 交卷于今天 ${new Date().toTimeString().slice(0, 5)}</div></div></div>
      <div class="card ps-sum">
        <div><div class="muted small">本次成绩</div><div class="ps-big">${score} / ${PS_Q.length}</div></div>
        <div class="ps-kv"><span class="muted small">首次成绩</span><b>${s.first} / ${s.q}</b></div>
        <div class="ps-kv"><span class="muted small">最好成绩</span><b>${best} / ${s.q} ${score > (s.prevBest || 0) ? '<span class="tag ok">新的最好成绩</span>' : ""}</b></div>
        <div class="ps-kv"><span class="muted small">作答次数</span><b>${s.used}${s.max ? " / " + s.max : ""}</b></div>
        <div class="ps-kv"><span class="muted small">计入成绩</span><b>${s.rule}</b></div>
        <div style="margin-left:auto" class="row">${s.max && s.used >= s.max ? `<button class="btn dis" disabled>次数已用完</button>` : `<button class="btn" data-a="ps-start" data-i="${PS.si}">${ic("refresh", 15)}再做一次</button>`}</div>
      </div>
      ${wrong ? `<div class="ps-wrong">${ic("flag", 16)}<span style="flex:1">做错的 ${wrong} 题已自动进错题，会按复习计划出现在今日复习里，答对才结案。</span><button class="btn sm ghost" data-a="go" data-p="practice">去错题</button></div>` : `<div class="co-banner" style="background:var(--okbg);color:#2C5C40;border-radius:14px;padding:12px 16px;margin:16px 0">全对，没有题进错题。</div>`}
      <div class="row" style="margin-bottom:10px"><b style="font-weight:600">每题对错</b><div class="seg" style="margin-left:auto"><button class="${PS.onlyWrong ? "" : "on"}" data-a="ps-only" data-v="0">全部 ${PS_Q.length}</button><button class="${PS.onlyWrong ? "on" : ""}" data-a="ps-only" data-v="1">只看错题 ${wrong}</button></div></div>
      <div class="card" style="overflow:hidden">
        <div class="ps-rrow ps-rhead"><span>题号</span><span>结果</span><span>题目</span><span>你的答案</span><span>正确答案</span></div>
        ${rows.map((r) => `<div class="ps-rrow"><span class="muted">${r.i + 1}</span><span class="tag ${r.ok ? "ok" : "bad"}">${r.ok ? "对" : "错"}</span><span class="st">${r.q.s}</span><span>${psAnsText(r.q, PS.ans[r.i])}</span><span>${r.q.k === "essay" ? (r.ok ? "AI 评分 2 / 2" : "见解析") : psKeyText(r.q)}</span>${r.ok ? "" : `<span class="ex">解析：${r.q.ex}</span>`}</div>`).join("")}
      </div>`;
  },

  /* ---------- 编辑器 ---------- */
  edit(box) {
    const s = psMine();
    box.innerHTML = `<div class="ph" style="align-items:center"><button class="xbtn" style="margin:0" data-a="ps-back" aria-label="返回">${ic("back", 18)}</button>
        <div style="flex:1;min-width:0"><input class="inp" id="ps-name" value="${s.n}" placeholder="练习集名称" style="font-family:var(--serif);font-size:24px;font-weight:700;height:48px;border-color:transparent;background:transparent;padding-left:6px"></div>
        ${s.status === "pub" ? `<span class="tag ok">已发布</span>` : `<span class="tag">草稿</span>`}
        <button class="btn ghost" data-a="ps-save">存草稿</button>
        <button class="btn ${s.qs.length ? "" : "dis"}" data-a="ps-publish" ${s.qs.length ? "" : "disabled"}>${s.status === "pub" ? "发布更新" : "发布"}</button></div>
      ${s.status === "pub" ? `<div class="co-banner" style="background:#F3F1EB;border-radius:14px;padding:12px 16px;margin:0 0 16px;display:flex;gap:10px">${ic("warn", 16)}<span>已有 ${s.takers} 人作答。改题只影响之后的作答，已交卷的成绩不变。</span></div>` : ""}
      <div class="ps-ed">
        <section>
          <div class="row" style="margin-bottom:10px"><b style="font-weight:600;font-size:15px">题目</b><span class="muted">${s.qs.length} 题</span></div>
          <div id="ps-qs">${s.qs.length ? s.qs.map((q, i) => `<div class="ps-qi ${q.isNew ? "new" : ""}"><span class="co-no" style="width:28px;height:28px;border-radius:50%;border:1.5px solid #C9C4B8;display:grid;place-items:center;font-size:12.5px;font-weight:600;flex:none">${i + 1}</span>
              <div style="flex:1;min-width:0"><div class="row" style="gap:6px;margin-bottom:4px"><span class="tag line">${PS_KIND[q.k]}</span><span class="muted small">${q.src}</span></div><div class="st">${q.s}</div></div>
              <button class="ibtn" title="编辑" data-a="toast" data-m="原型：展开编辑这道题">${ic("edit", 15)}</button><button class="ibtn" title="删除" data-a="ps-qdel" data-i="${i}">${ic("trash", 15)}</button></div>`).join("")
            : `<div class="ps-empty">${ic("list", 22)}<div style="margin-top:6px;color:var(--ink);font-weight:600">还没有题目</div><div>自己写、从题库挑，或者让 AI 按你的资料出几道。<br>至少要有 1 道题才能发布。</div></div>`}</div>
          <div id="ps-form"></div>
          <div class="ps-addbar">
            <button class="btn ghost" data-a="ps-addq" data-k="single">${ic("plus", 15)}添加单选</button>
            <button class="btn ghost" data-a="ps-addq" data-k="blank">${ic("plus", 15)}添加填空</button>
            <button class="btn ghost" data-a="ps-addq" data-k="essay">${ic("plus", 15)}添加解答</button>
            <button class="btn ghost" data-a="ps-bank">${ic("list", 15)}从我的题库挑题</button>
            <button class="btn" data-a="ps-ai">${ic("sparkle", 15)}用 AI 出题</button>
          </div>
        </section>
        <aside class="ps-set">
          <div class="card"><h4>作答规则</h4>
            <div class="fld"><label>限时</label><div class="row"><input class="inp" value="${s.min}" style="width:90px"><span class="muted">分钟，填 0 不限时</span></div></div>
            <div class="fld"><label>最多作答次数</label><select class="inp" id="ps-max">${[1, 2, 3, 5, 0].map((v) => `<option value="${v}" ${v === s.max ? "selected" : ""}>${v ? v + " 次" : "不限"}</option>`).join("")}</select></div>
            <div class="fld" style="margin-bottom:0"><label>成绩算</label>
              <div class="hm-modes" style="margin-top:0">${[["best", "最好的一次", "鼓励多练，适合平时巩固"], ["first", "只算第一次", "看真实水平，适合模拟考"]].map((r) => `<button class="radio ${s.rule === r[0] ? "on" : ""}" data-a="ps-rule" data-k="${r[0]}"><span class="dot"></span><span><b style="font-weight:600">${r[1]}</b><br><span class="muted small">${r[2]}</span></span></button>`).join("")}</div></div>
          </div>
          <div class="card"><h4>交卷之后</h4><div class="muted" style="line-height:1.7">作答者能看到每题对错和解析；做错的题自动进他们自己的错题。解答题由 AI 按你写的参考答案评分。</div></div>
          <div class="card"><h4>谁能做</h4><div class="muted" style="line-height:1.7">发布后可以放进课程当课时，或在学习市场申请上架。</div>
            <button class="btn sm ghost" style="margin-top:10px" data-a="go" data-p="courses">放进我的课程</button></div>
        </aside>
      </div>`;
    s.qs.forEach((q) => delete q.isNew);
  },

  /* ---------- 成绩页 ---------- */
  grades(box) {
    const s = psMine();
    const L = [["gaoyan", 6, 11, 3, "今天 10:40"], ["heqing", 9, 10, 2, "昨天 21:15"], ["lishu", 8, 12, 3, "今天 09:30"], ["luojing", 7, 9, 2, "11 月 29 日"], ["songdi", 10, 12, 2, "今天 08:02"], ["sunmo", 5, 5, 1, "11 月 26 日"], ["tangyue", 7, 8, 3, "11 月 28 日"]];
    box.innerHTML = `<div class="ph" style="align-items:center"><button class="xbtn" style="margin:0" data-a="ps-back" aria-label="返回">${ic("back", 18)}</button><div><h1>${s.n} · 成绩</h1><div class="muted">${s.qs.length} 题 · 成绩算：${s.rule === "best" ? "最好的一次" : "只算第一次"} · 最多作答 ${s.max || "不限"} 次</div></div>
        <button class="btn ghost" style="margin-left:auto" data-a="ps-csv">${ic("download", 15)}导出 CSV</button></div>
      <div class="co-banner" style="background:#F3F1EB;border-radius:14px;padding:12px 16px;margin:0 0 16px;display:flex;gap:10px">${ic("shield", 16)}<span>只读。按用户名排列，不做排名；这里不能点评或提醒作答者。</span></div>
      <div class="grid2" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px">${[["23", "作答人数"], ["7.4 / 12", "平均首次成绩"], ["9.6 / 12", "平均最好成绩"], ["2.3", "人均作答次数"]].map((x) => `<div class="stat"><div class="muted small">${x[1]}</div><div class="n">${x[0]}</div></div>`).join("")}</div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:16px;align-items:start">
        <div class="card" style="overflow:hidden"><table class="tb"><thead><tr><th>作答者</th><th>首次成绩</th><th>最好成绩</th><th>作答次数</th><th>最近作答</th></tr></thead><tbody>
          ${L.map((r) => `<tr><td><div class="row" style="gap:10px"><span class="ad-av">${r[0][0].toUpperCase()}</span>${r[0]}</div></td><td>${r[1]} / 12</td><td>${r[2]} / 12</td><td>${r[3]} / ${s.max || "不限"}</td><td class="muted">${r[4]}</td></tr>`).join("")}
        </tbody></table><div class="row muted small" style="padding:10px 14px;justify-content:space-between"><span>共 23 人，显示 7</span><span class="row" style="gap:6px"><span class="pg">1</span><button class="ibtn" data-a="toast" data-m="原型只做了第 1 页">2</button><button class="ibtn" data-a="toast" data-m="原型只做了第 1 页">3</button><button class="ibtn" data-a="toast" data-m="原型只做了第 1 页">4</button></span></div></div>
        <div class="card" style="padding:20px 22px"><b style="font-weight:600">每题错误率</b><div class="muted small" style="margin:2px 0 16px">按所有人的首次作答算</div>
          ${s.qs.map((q, i) => `<div class="ps-err"><span class="lb">第 ${i + 1} 题 · <span style="font-family:'Times New Roman',var(--serif)">${q.s}</span></span><span class="bar"><i style="width:${PS_ERR[i % PS_ERR.length]}%"></i></span><span class="v">${PS_ERR[i % PS_ERR.length]}%</span></div>`).join("")}
          <div class="muted small" style="margin-top:12px;line-height:1.6">第 3 题错误率最高（61%），多数人漏了 cos x 求导后的负号；第 10 题（52%）多是 0 处没用定义。</div></div>
      </div>`;
  },
};

/* ---------- AI 出题 ---------- */
const PS_GEN = [
  ["single", "由 x<sup>2</sup> + xy + y<sup>2</sup> = 3 确定 y = y(x)，在 (1, 1) 处 y′ =", "考研数学讲义 p.92"],
  ["blank", "由 y = 1 + x e<sup>y</sup> 确定 y = y(x)，y′(0) = ____", "考研数学讲义 p.93"],
  ["single", "参数方程 x = t − sin t, y = 1 − cos t，在 t = π/2 处 dy/dx =", "考研数学讲义 p.96"],
  ["essay", "由 e<sup>xy</sup> + y = x 确定 y = y(x)，求 y′ 并说明在哪些点不存在", "考研数学讲义 p.94"],
];
let PS_SRC = "kb";

function psAiModal() {
  PS_SRC = "kb";
  openModal(`<h3>用 AI 出题</h3><p class="muted">选一份资料，AI 按它出题并附出处。生成后你逐题挑，选中的才加入。</p>
    <div class="fld" style="margin-top:14px"><label>素材</label><div class="seg" id="ps-srcseg" style="align-self:flex-start"><button class="on" data-a="ps-src" data-k="kb">知识库</button><button data-a="ps-src" data-k="book">书籍</button></div></div>
    <div class="fld"><label id="ps-srcl">选知识库</label><select class="inp" id="ps-srcsel">${psSrcOpts("kb")}</select></div>
    <div class="fld"><label>范围或知识点</label><input class="inp" id="ps-topic" value="隐函数求导、参数方程求导"></div>
    <div class="grid2"><div class="fld"><label>题数</label><select class="inp"><option>4 道</option><option>8 道</option><option>12 道</option></select></div>
      <div class="fld"><label>难度</label><select class="inp"><option>和考研真题相当</option><option>基础</option><option>偏难</option></select></div></div>
    <div class="fld"><label>题型</label><div class="row" style="gap:16px">${["单选", "填空", "解答"].map((t) => `<label class="row" style="gap:6px;cursor:pointer"><input type="checkbox" checked style="accent-color:#1C1C1C">${t}</label>`).join("")}</div></div>
    <div id="ps-genbox"></div>
    <div class="mfoot" id="ps-genft"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ps-gen">${ic("sparkle", 15)}生成</button></div>`, true);
}
function psSrcOpts(k) {
  return k === "kb" ? `<option>考研数学讲义（已索引 · 312 页）</option><option>历年真题 2010–2024（已索引）</option><option disabled>我的错题笔记（索引中，暂不能用）</option>`
    : `<option>《高数错题精讲》· 我写的书</option><option>《线性代数：从几何看矩阵》</option>`;
}

Object.assign(HANDLERS, {
  "ps-tab": (b) => {
    PS.tab = b.dataset.k; PS.view = "list"; PS.loading = true;
    PAGES["practice-sets"].draw();
    setTimeout(() => { PS.loading = false; PAGES["practice-sets"].draw(); }, 350);
  },
  "ps-back": () => { PS.view = "list"; PAGES["practice-sets"].draw(); },
  "ps-start": (b) => {
    PS.si = +b.dataset.i;
    const s = psSet();
    if (s.max && s.used >= s.max) { toast("作答次数已用完", false); return; }
    PS.view = "take"; PS.cur = 0; PS.ans = {}; PS.flag = {}; PS.left = s.min * 60 - 493;
    PAGES["practice-sets"].draw();
  },
  "ps-leave": () => confirmBox("先离开作答？", "答案已经保存。计时不会暂停，时间到会自动交卷。", "离开", () => { PS.view = "list"; PAGES["practice-sets"].draw(); }, false),
  "ps-pick": (b) => {
    PS.ans[PS.cur] = +b.dataset.j;
    document.querySelectorAll("#ps-q .pr-opt").forEach((x) => x.classList.toggle("on", x === b));
    PAGES["practice-sets"].nav();
  },
  "ps-go": (b) => { PS.cur = Math.min(PS_Q.length - 1, Math.max(0, PS.cur + +b.dataset.d)); PAGES["practice-sets"].question(); PAGES["practice-sets"].nav(); },
  "ps-jump": (b) => { PS.cur = +b.dataset.i; PAGES["practice-sets"].question(); PAGES["practice-sets"].nav(); },
  "ps-flag": () => { PS.flag[PS.cur] = !PS.flag[PS.cur]; PAGES["practice-sets"].question(); PAGES["practice-sets"].nav(); },
  "ps-submit": () => {
    const s = psSet();
    const left = PS_Q.filter((q, i) => PS.ans[i] === undefined || PS.ans[i] === "").length;
    const remain = s.max ? s.max - s.used - 1 : null;
    confirmBox("交卷？", `${left ? `还有 <b>${left}</b> 题没答，没答的按错计。` : "全部答完了。"}交卷后不能再改。${remain !== null ? `这是第 ${s.used + 1} 次作答，交卷后还能作答 ${remain} 次。` : ""}`, "交卷", () => {
      clearInterval(PS.timer);
      s.prevBest = s.best || 0;
      s.used++;
      PS.view = "result"; PS.onlyWrong = false;
      PAGES["practice-sets"].draw();
      const box = document.getElementById("ps-main");
      box.innerHTML = `<div class="card" style="max-width:520px;margin:80px auto;padding:28px 30px"><div class="serif" style="font-size:22px;margin-bottom:14px">正在判分</div>
        <div class="steps" style="border:0;padding:0"><div class="s done" id="ps-s1">${ic("check", 14)}单选、填空已判完</div><div class="s" id="ps-s2"><span class="spin"></span>AI 正在按参考答案给 2 道解答题评分…</div><div class="s" id="ps-s3"><span class="chk wait"></span>把做错的题放进错题</div></div></div>`;
      setTimeout(() => { const e = document.getElementById("ps-s2"); if (e) { e.className = "s done"; e.innerHTML = `${ic("check", 14)}解答题评分完成`; document.getElementById("ps-s3").innerHTML = `<span class="spin"></span>把做错的题放进错题…`; } }, 900);
      setTimeout(() => {
        const score = PS_Q.filter((q, i) => psRight(q, PS.ans[i])).length;
        if (s.first === undefined) s.first = score;
        s.best = Math.max(s.best || 0, score);
        PAGES["practice-sets"].draw();
        toast(`成绩 ${score} / ${PS_Q.length}，做错的题已进错题`);
      }, 1700);
    }, false);
  },
  "ps-only": (b) => { PS.onlyWrong = b.dataset.v === "1"; PAGES["practice-sets"].draw(); },
  "ps-history": (b) => {
    const s = PS_JOINED[+b.dataset.i];
    const hist = s.n.startsWith("极限") ? [["11 月 22 日", s.first], ["11 月 27 日", s.best]] : [["10 月 28 日", s.first], ["10 月 30 日", 8], ["11 月 2 日", s.best]];
    while (hist.length < s.used) hist.push(["今天", s.best]);
    openModal(`<h3>作答记录</h3><p class="muted">${s.n} · 成绩算${s.rule}</p>
      <div class="lst" style="margin-top:12px">${hist.map((h, i) => `<div class="li"><b style="font-weight:600;width:64px">第 ${i + 1} 次</b><span class="muted">${h[0]}</span><span style="margin-left:auto;font-weight:600">${h[1]} / ${s.q}</span>${h[1] === s.best ? '<span class="tag ok">最好</span>' : i === 0 ? '<span class="tag line">首次</span>' : '<span class="tag line" style="visibility:hidden">首次</span>'}</div>`).join("")}</div>
      <div class="mfoot"><button class="btn" data-a="close">好</button></div>`);
  },

  /* 我出的 */
  "ps-new": () => {
    PS_MINE.push({ k: "partner", n: "未命名练习集", status: "draft", takers: 0, min: 30, max: 3, rule: "best", qs: [] });
    PS.ei = PS_MINE.length - 1; PS.view = "edit"; PAGES["practice-sets"].draw();
    const n = document.getElementById("ps-name"); n.focus(); n.select();
  },
  "ps-edit": (b) => { PS.ei = +b.dataset.i; PS.view = "edit"; PAGES["practice-sets"].draw(); },
  "ps-grades": (b) => { PS.ei = +b.dataset.i; PS.view = "grades"; PAGES["practice-sets"].draw(); },
  "ps-rule": (b) => { psMine().rule = b.dataset.k; document.querySelectorAll(".ps-set .radio").forEach((x) => x.classList.toggle("on", x === b)); },
  "ps-qdel": (b) => {
    const q = psMine().qs[+b.dataset.i];
    confirmBox("删除这道题？", `“${q.s.replace(/<[^>]+>/g, "")}”会从练习集里删掉。题库里的原题不受影响。`, "删除", () => { psMine().qs.splice(+b.dataset.i, 1); PAGES["practice-sets"].draw(); toast("已删除"); });
  },
  "ps-addq": (b) => {
    const k = b.dataset.k;
    document.getElementById("ps-form").innerHTML = `<div class="ps-form rise">
      <div class="row" style="margin-bottom:12px"><b style="font-weight:600">新题 · ${PS_KIND[k]}</b><button class="ibtn" style="margin-left:auto" data-a="ps-formx">${ic("x", 15)}</button></div>
      <div class="fld"><label>题干 <b>*</b></label><textarea class="ta" rows="2" id="ps-fs" placeholder="${k === "essay" ? "比如：由 e^y + xy = e 确定 y = y(x)，求 y″(0)" : "比如：y = x^x，求 y′"}"></textarea></div>
      ${k === "single" ? `<div class="fld"><label>选项（点圆圈设为正确答案）</label>${["A", "B", "C", "D"].map((l, i) => `<div class="ps-optin"><input type="radio" name="ps-ok" ${i === 0 ? "checked" : ""}><span class="pr-l">${l}</span><input class="inp" placeholder="选项 ${l}"></div>`).join("")}</div>`
        : k === "blank" ? `<div class="fld"><label>正确答案（多个写法用 ; 隔开）</label><input class="inp" placeholder="比如：1/2; 0.5"></div>`
        : `<div class="fld"><label>参考答案与评分要点（AI 按这个评分）</label><textarea class="ta" rows="3" placeholder="写关键步骤和每步分值"></textarea></div>`}
      <div class="grid2"><div class="fld"><label>知识点</label><input class="inp" value="隐函数求导"></div><div class="fld"><label>解析（交卷后给作答者看）</label><input class="inp" placeholder="可选"></div></div>
      <div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-a="ps-formx">取消</button><button class="btn sm" data-a="ps-formok" data-k="${k}">加入练习集</button></div></div>`;
    document.getElementById("ps-fs").focus();
  },
  "ps-formx": () => { document.getElementById("ps-form").innerHTML = ""; },
  "ps-formok": (b) => {
    const s = document.getElementById("ps-fs").value.trim();
    if (!s) { toast("先写题干", false); return; }
    psMine().qs.push({ k: b.dataset.k, s, src: "自己写的", isNew: true });
    PAGES["practice-sets"].draw(); toast("已加入，同时存进你的题库");
  },
  "ps-bank": () => openModal(`<h3>从我的题库挑题</h3><p class="muted">题库里有 128 道题，包括你导入的和做错过的。</p>
    <div class="row" style="margin:12px 0"><div style="position:relative;flex:1"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" style="padding-left:36px" placeholder="搜索题目" value="求导"></div><select class="inp" style="width:170px"><option>高等数学</option><option>线性代数</option><option>全部科目</option></select></div>
    <div class="lst">${PS_BANK.map((q, i) => `<label class="ps-pick ${i === 4 ? "dis" : ""}"><input type="checkbox" data-bi="${i}" ${i === 4 ? "disabled" : ""}><div style="flex:1;min-width:0"><div class="st">${q[0]}</div><div class="muted small">${q[1]}${q[2] ? " · " + q[2] : ""}${i === 4 ? " · 已在这个练习集里" : ""}</div></div></label>`).join("")}</div>
    <div class="mfoot"><span class="muted small" style="margin-right:auto;align-self:center">显示 5 / 23 条匹配</span><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ps-bankok">加入所选</button></div>`, true),
  "ps-bankok": () => {
    const picks = [...document.querySelectorAll("[data-bi]:checked")].map((x) => PS_BANK[+x.dataset.bi]);
    if (!picks.length) { toast("还没选题", false); return; }
    picks.forEach((q) => psMine().qs.push({ k: "blank", s: q[0], src: "我的题库 · " + q[1].split(" · ")[1], isNew: true }));
    closeModal(); PAGES["practice-sets"].draw(); toast(`已加入 ${picks.length} 道`);
  },
  "ps-ai": () => psAiModal(),
  "ps-src": (b) => {
    PS_SRC = b.dataset.k;
    document.querySelectorAll("#ps-srcseg button").forEach((x) => x.classList.toggle("on", x === b));
    document.getElementById("ps-srcl").textContent = PS_SRC === "kb" ? "选知识库" : "选书籍";
    document.getElementById("ps-srcsel").innerHTML = psSrcOpts(PS_SRC);
  },
  "ps-gen": () => {
    const box = document.getElementById("ps-genbox");
    document.getElementById("ps-genft").innerHTML = `<button class="btn ghost" data-a="close">取消</button><button class="btn dis" disabled><span class="spin" style="border-color:#9C978B;border-top-color:#fff"></span>生成中…</button>`;
    const src = document.getElementById("ps-srcsel").value.replace(/（.*）/, "");
    const st = [["读取资料：" + src, 0], ["按“" + document.getElementById("ps-topic").value + "”出题", 700], ["逐题核对答案和出处", 1400]];
    box.innerHTML = `<div class="steps">${st.map((x, i) => `<div class="s" id="ps-g${i}"><span class="chk wait"></span>${x[0]}</div>`).join("")}</div>`;
    st.forEach((x, i) => {
      setTimeout(() => { const e = document.getElementById("ps-g" + i); if (e) { e.innerHTML = `<span class="spin"></span>${x[0]}…`; } }, x[1]);
      setTimeout(() => { const e = document.getElementById("ps-g" + i); if (e) { e.className = "s done"; e.innerHTML = `${ic("check", 14)}${x[0]}`; } }, x[1] + 650);
    });
    setTimeout(() => {
      if (!document.getElementById("ps-genbox")) return;
      box.insertAdjacentHTML("beforeend", `<div class="sub-h" style="margin-top:16px">生成了 4 道，挑要加入的</div><div class="lst">${PS_GEN.map((g, i) => `<label class="ps-pick"><input type="checkbox" checked data-gi="${i}"><div style="flex:1;min-width:0"><div class="row" style="gap:6px;margin-bottom:2px"><span class="tag line">${PS_KIND[g[0]]}</span><span class="muted small">出处：${PS_SRC === "kb" ? g[2] : "《高数错题精讲》第 3 章"}</span></div><div class="st">${g[1]}</div></div></label>`).join("")}</div>`);
      document.getElementById("ps-genft").innerHTML = `<button class="btn ghost" data-a="ps-gen" style="margin-right:auto">${ic("refresh", 15)}重新生成</button><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ps-genok">加入所选</button>`;
    }, 2200);
  },
  "ps-genok": () => {
    const picks = [...document.querySelectorAll("[data-gi]:checked")].map((x) => PS_GEN[+x.dataset.gi]);
    if (!picks.length) { toast("还没选题", false); return; }
    picks.forEach((g) => psMine().qs.push({ k: g[0], s: g[1], src: "AI 出题 · " + (PS_SRC === "kb" ? g[2] : "《高数错题精讲》第 3 章"), isNew: true }));
    closeModal(); PAGES["practice-sets"].draw(); toast(`已加入 ${picks.length} 道 AI 出的题`);
  },
  "ps-save": (b) => {
    b.innerHTML = `<span class="spin"></span>保存中`;
    setTimeout(() => { b.textContent = "存草稿"; toast(psMine().status === "pub" ? "修改已存为草稿，作答者还看到旧版本" : "草稿已保存"); }, 600);
  },
  "ps-publish": (b) => {
    const s = psMine();
    if (!s.qs.length) { toast("至少要有 1 道题", false); return; }
    const essay = s.qs.filter((q) => q.k === "essay").length;
    confirmBox(s.status === "pub" ? "发布更新？" : "发布练习集？", `${s.qs.length} 道题${essay ? `，其中 ${essay} 道解答题由 AI 评分` : ""}。${s.status === "pub" ? "已交卷的成绩不变，之后的作答用新版本。" : "发布后可以放进课程，或在学习市场申请上架。"}`, "发布", () => {
      const btn = document.querySelector("[data-a=ps-publish]");
      btn.innerHTML = `<span class="spin" style="border-color:#6B6860;border-top-color:#fff"></span>发布中…`; btn.classList.add("dis");
      setTimeout(() => { s.status = "pub"; PAGES["practice-sets"].draw(); toast("已发布"); }, 1000);
    }, false);
  },
  "ps-csv": (b) => {
    b.innerHTML = `<span class="spin"></span>导出中…`;
    setTimeout(() => { b.innerHTML = `${ic("download", 15)}导出 CSV`; toast(`已导出 ${psMine().n}_成绩.csv（首次、最好、作答次数、每题对错）`); }, 900);
  },
});

document.addEventListener("change", (e) => {
  if (e.target.id === "ps-name" && e.target.value.trim()) psMine().n = e.target.value.trim();
  if (e.target.id === "ps-max") psMine().max = +e.target.value;
});
