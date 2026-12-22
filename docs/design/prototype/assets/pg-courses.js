"use strict";
/* ===== 我的课程 /tasks：在学（加入的课程与课时）／创作（作为作者编辑课程、看只读学习报告） ===== */
Object.assign(P, {
  dn: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  upa: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
});

const CO = { tab: "learn", ci: 0, li: 3, fold: true, mi: 0, mview: "edit", loading: false, period: "近 7 天", dirty: 0 };
const CO_TYPE = { set: ["练习集", "flag"], path: ["精通之路", "target"], book: ["书籍章节", "book"] };
const CO_ST = { done: ["已完成", "ok"], cur: ["进行中", "warn"], open: ["可学", ""], lock: ["已撤回", "line"] };

const CO_LEARN = [
  { k: "calc", n: "考研数学一 · 强化 60 讲", by: "数学教研组", total: 60, done: 12, more: "还有 40 课时，按作者的安排陆续开放", foldN: 8, lessons: [
    { no: 9, t: "函数极限的计算方法", type: "book", st: "done", what: "《强化讲义》第 2 章 第 1 节", meta: "约 25 页 · 含 6 道随堂题", note: "先通读一遍，随堂题全部自己做，不要急着看答案。", pct: 80, now: 92, at: "11 月 18 日" },
    { no: 10, t: "两个重要极限专题", type: "path", st: "done", what: "精通之路「两个重要极限」", meta: "3 个知识点 · 导师陪练", note: "重点是凑形式：看到 1 的无穷次方就往第二个重要极限上靠。", pct: 80, now: 88, at: "11 月 21 日" },
    { no: 11, t: "无穷小的比较与等价替换", type: "set", st: "done", what: "练习集「等价无穷小 15 题」", meta: "15 题 · 限时 30 分钟", note: "注意加减法里不能随便等价替换。", pct: 80, now: 86, at: "11 月 24 日" },
    { no: 12, t: "极限与连续 · 综合 20 题", type: "set", st: "cur", what: "练习集「极限与连续 · 综合 20 题」", meta: "20 题 · 限时 40 分钟 · 最多作答 3 次", note: "限时 40 分钟一口气做完，中间不要翻讲义。做错的题会自动进你的错题，下一课之前把它们过一遍效果最好。", pct: 80, now: 70 },
    { no: 13, t: "导数的定义与几何意义", type: "path", st: "open", what: "精通之路「导数的定义与几何意义」", meta: "4 个知识点 · 导师陪练", note: "用定义求导是选择题常考点，分段函数在分界点一定用定义。", pct: 80, now: 0 },
    { no: 14, t: "求导法则与高阶导数", type: "book", st: "open", what: "《强化讲义》第 3 章 第 1–2 节", meta: "约 32 页 · 含 8 道随堂题", note: "高阶导数记住 sin、cos、ln(1+x) 的 n 阶公式。", pct: 75, now: 0 },
    { no: 15, t: "隐函数与参数方程求导", type: "path", st: "open", what: "精通之路「隐函数与参数方程求导」", meta: "3 个知识点", note: "参数方程二阶导是易错点，分母别忘了再除一次 dx/dt。", pct: 80 },
    { no: 16, t: "导数计算 · 30 题", type: "set", st: "open", what: "练习集「导数计算 30 题」", meta: "30 题 · 限时 60 分钟", note: "", pct: 80 },
    { no: 17, t: "微分中值定理", type: "book", st: "open", what: "《强化讲义》第 4 章", meta: "约 40 页", note: "", pct: 80 },
    { no: 18, t: "洛必达法则与泰勒公式", type: "path", st: "open", what: "精通之路「洛必达与泰勒」", meta: "5 个知识点", note: "", pct: 80 },
  ]},
  { k: "viz", n: "数学可视化：直观理解微积分", by: "作者 周老师", total: 18, done: 3, more: "还有 12 课时，已全部开放", foldN: 0, lessons: [
    { no: 1, t: "极限：拖动滑块逼近一个数", type: "book", st: "done", what: "《看得见的微积分》第 1 章", meta: "3 个交互页面", note: "拖到很小的时候，看函数值是不是还在晃。", pct: 70, now: 90, at: "11 月 10 日" },
    { no: 2, t: "连续与间断的样子", type: "book", st: "done", what: "《看得见的微积分》第 2 章", meta: "2 个交互页面", note: "", pct: 70, now: 85, at: "11 月 12 日" },
    { no: 3, t: "极限小测", type: "set", st: "done", what: "练习集「极限直观小测」", meta: "8 题 · 不限时", note: "", pct: 70, now: 75, at: "11 月 15 日" },
    { no: 4, t: "导数是切线的斜率", type: "path", st: "cur", what: "精通之路「导数的几何意义」", meta: "2 个知识点 · 带动画", note: "先拖动割线的那个点，看它怎么变成切线，再去答题。", pct: 80, now: 40 },
    { no: 5, t: "积分是面积的极限", type: "book", st: "open", what: "《看得见的微积分》第 5 章", meta: "4 个交互页面", note: "", pct: 70, now: 0 },
    { no: 6, t: "微积分基本定理", type: "path", st: "open", what: "精通之路「微积分基本定理」", meta: "3 个知识点", note: "", pct: 80, now: 0 },
  ]},
  { k: "linear", n: "线性代数 30 天打底", by: "作者 林老师", total: 30, done: 9, withdrawn: true, more: "课程已撤回，剩下的课时不再开放", foldN: 0, lessons: [
    { no: 8, t: "矩阵乘法的几何意义", type: "book", st: "done", what: "《线性代数：从几何看矩阵》第 3 章", meta: "可拖动的二维图", note: "", pct: 80, now: 84, at: "10 月 30 日" },
    { no: 9, t: "行列式 10 题", type: "set", st: "done", what: "练习集「线性代数 · 行列式 10 题」", meta: "10 题 · 限时 20 分钟", note: "", pct: 80, now: 90, at: "11 月 2 日" },
    { no: 10, t: "逆矩阵与初等变换", type: "path", st: "open", what: "精通之路「逆矩阵」", meta: "3 个知识点", note: "", pct: 80, now: 20 },
    { no: 11, t: "向量组的线性相关性", type: "book", st: "lock", what: "《线性代数：从几何看矩阵》第 5 章", meta: "", note: "", pct: 80, open: "—" },
  ]},
];

const CO_MAKE = [
  { k: "calc", n: "高数错题精讲 8 课", desc: "把考研高数里最常错的 8 类题拆开讲：先做题，错了再看精讲，再用同类题确认真的会了。适合一轮复习结束、错题开始堆起来的时候。", status: "pub", ver: 3, learners: 23, at: "11 月 28 日", lessons: [
    { t: "极限里的“假”等价替换", type: "set", what: "等价替换易错 10 题", pct: 80, note: "先做，做完再看第 2 页的精讲。" },
    { t: "洛必达用错的三种情况", type: "path", what: "洛必达法则", pct: 80, note: "每次用之前先确认是不是 0/0 或 ∞/∞。" },
    { t: "复合函数求导漏链", type: "set", what: "求导易错 12 题", pct: 80, note: "" },
    { t: "隐函数求导漏乘 y′", type: "set", what: "隐函数求导 小测", pct: 80, note: "对含 y 的项求导时，在旁边写一个 y′ 提醒自己。" },
    { t: "参数方程的二阶导", type: "book", what: "《高数错题精讲》第 3 章", pct: 75, note: "" },
    { t: "中值定理怎么构造辅助函数", type: "path", what: "辅助函数构造", pct: 70, note: "这一课难，掌握到 70% 就可以往下走。" },
    { t: "分部积分选错 u", type: "set", what: "分部积分 10 题", pct: 80, note: "" },
    { t: "定积分换元忘了换上下限", type: "book", what: "《高数错题精讲》第 6 章", pct: 80, note: "" },
  ]},
  { k: "linear", n: "线代公式速记", desc: "", status: "draft", lessons: [] },
];

const CO_POOL = [
  ["path", "泰勒公式展开到几阶", "精通之路 · 你写的 · 未放进任何课程"],
  ["set", "反常积分敛散性 8 题", "练习集 · 你出的 · 草稿"],
  ["book", "《高数错题精讲》第 7 章 · 二重积分换序", "书籍章节"],
  ["set", "求导易错 12 题", "练习集 · 已在第 3 课使用"],
];

const CO_REPORT = [
  ["gaoyan", "今天 10:31", 27, 6, 4], ["lishu", "今天 09:12", 46, 9, 6], ["songdi", "今天 07:55", 58, 11, 7],
  ["heqing", "昨天 22:40", 31, 7, 5], ["luojing", "昨天 19:05", 19, 5, 4], ["tangyue", "11 月 28 日", 12, 4, 3],
  ["sunmo", "11 月 26 日", 4, 2, 2], ["liuqiang", "11 月 24 日", 0, 3, 2],
];
const CO_KP = [["等价无穷小替换", 18], ["洛必达法则的使用条件", 15], ["复合函数链式法则", 16], ["隐函数求导", 11], ["参数方程二阶导", 7], ["辅助函数构造", 4], ["分部积分选 u", 9], ["定积分换元换限", 12]];

/* ---------- 样式 ---------- */
const coStyle = document.createElement("style");
coStyle.textContent = `
.co-top{display:flex;align-items:center;gap:16px;padding:18px 28px 16px;border-bottom:1px solid var(--line)}
.co-top h1{font-family:var(--serif);font-size:26px;margin:0;line-height:1.2}
.co-top .co-diff{color:var(--sub);font-size:13.5px;max-width:560px;line-height:1.5}
.co-top .co-diff .link{color:var(--ink)}
.co-list{width:288px}
.co-list .bl-it{align-items:flex-start}
.co-list .bl-it .av{margin-top:2px}
.co-list .prog{width:100%;margin-top:6px;height:5px}
.co-body{flex:1;min-height:0;display:flex;gap:16px;padding:16px}
.co-col{background:var(--card);border:1px solid var(--line);border-radius:18px;display:flex;flex-direction:column;overflow:hidden;min-width:0}
.co-col .co-ch{display:flex;align-items:center;gap:10px;padding:12px 18px;border-bottom:1px solid var(--line2);min-height:52px}
.co-scroll{flex:1;overflow:auto}
.co-ls{display:flex;align-items:center;gap:12px;padding:11px 18px;border-bottom:1px solid var(--line2);width:100%;text-align:left}
.co-ls:hover{background:var(--inset)}
.co-ls .t{font-weight:500;line-height:1.35}
.co-ls .s{font-size:12px;color:var(--sub);display:flex;align-items:center;gap:5px;margin-top:2px}
.co-no{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12.5px;font-weight:600;flex:none;border:1.5px solid var(--strong);color:var(--text)}
.co-no.done{background:var(--ok);border-color:var(--ok);color:var(--contrast)}
.co-no.cur{border-color:var(--warn);color:var(--warnt);background:var(--warnbg)}
.co-no.lock{border-style:dashed;color:var(--sub)}
.co-fold{display:flex;align-items:center;gap:10px;padding:10px 18px;border-bottom:1px solid var(--line2);color:var(--sub);font-size:13px;width:100%;text-align:left}
.co-fold:hover{color:var(--ink);background:var(--inset)}
.co-more{padding:14px 18px;color:var(--sub);font-size:13px}
.co-dt{width:452px;flex:none}
.co-dt .co-in{padding:22px 26px 26px}
.co-dt h2{font-family:var(--serif);font-size:24px;line-height:1.3;margin:10px 0 4px}
.co-what{display:flex;align-items:center;gap:12px;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--inset)}
.co-what .ic{width:36px;height:36px;border-radius:10px;background:var(--card);border:1px solid var(--line);display:grid;place-items:center;color:var(--text);flex:none}
.co-note{border-left:3px solid var(--warnline);padding:4px 0 4px 14px;line-height:1.75;color:var(--text)}
.co-h{font-size:13px;color:var(--sub);margin:20px 0 8px;display:flex;align-items:center;gap:8px}
.co-bar{position:relative;height:10px;background:var(--hover);border-radius:999px;margin:28px 0 8px}
.co-bar i{position:absolute;left:0;top:0;bottom:0;background:var(--ok);border-radius:5px}
.co-bar b{position:absolute;top:-6px;width:2px;height:22px;background:var(--ink)}
.co-bar b span{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);font-size:12px;white-space:nowrap;font-weight:600}
.co-acts{display:flex;gap:10px;margin-top:22px;align-items:center}
.co-banner{display:flex;gap:10px;align-items:flex-start;border-radius:14px;padding:12px 16px;margin:16px 16px 0;line-height:1.6}
.co-banner.warn{background:var(--warnbg);color:var(--warnt)}
.co-banner.info{background:var(--inset);color:var(--text)}
.co-banner svg{margin-top:3px}
.co-load{flex:1;display:grid;place-items:center;color:var(--sub)}
.co-load>div{display:flex;align-items:center;gap:10px}
/* 创作 */
.co-form{padding:20px 24px 26px}
.co-row{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;margin-bottom:8px;background:var(--card);transition:background .4s}
.co-row.flash{background:var(--fresh)}
.co-row .t{font-weight:600}
.co-row .s{font-size:12.5px;color:var(--sub);margin-top:2px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.co-row .acts{margin-left:auto;display:flex;gap:2px;flex:none}
.co-row .acts .ibtn{width:32px;padding:0;justify-content:center}
.co-row .acts .ibtn[disabled]{opacity:.35;cursor:not-allowed;background:none}
.co-empty{border:1.5px dashed var(--line);border-radius:16px;padding:34px 20px;text-align:center;color:var(--sub);line-height:1.7}
.co-side{width:344px;flex:none;display:flex;flex-direction:column;gap:14px;overflow:auto}
.co-side .card{padding:18px 20px}
.co-side h4{margin:0 0 6px;font-size:14px}
.co-kv{display:flex;justify-content:space-between;padding:6px 0;font-size:13.5px;border-bottom:1px solid var(--line2)}
.co-kv:last-child{border-bottom:0}
.co-types{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.co-type{border:1px solid var(--line);border-radius:12px;padding:12px;text-align:left;display:flex;flex-direction:column;gap:6px;background:var(--inset)}
.co-type.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink);background:var(--card)}
.co-type b{font-weight:600}
.co-range{display:flex;align-items:center;gap:14px}
.co-range input{flex:1;accent-color:var(--btn)}
.co-range output{font-family:var(--serif);font-weight:700;font-size:22px;width:60px;text-align:right}
.co-pick{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line2);cursor:pointer}
.co-pick:last-child{border-bottom:0}
.co-pick input{accent-color:var(--btn);width:16px;height:16px}
.co-pick.dis{color:var(--sub);cursor:not-allowed}
.co-kp{display:grid;grid-template-columns:150px 1fr 54px;gap:10px;align-items:center;font-size:13.5px;margin-bottom:9px}
.co-kp .bar{height:10px;background:var(--hover);border-radius:999px;overflow:hidden}
.co-kp .bar i{display:block;height:100%;background:#7FA88D;border-radius:5px}
.co-chips{display:flex;flex-wrap:wrap;gap:6px}
.co-mini{display:inline-flex;align-items:center;gap:6px}
.co-mini .prog{width:80px;height:5px}
`;
document.head.appendChild(coStyle);

/* ---------- 工具 ---------- */
const coTypeTag = (t) => `<span class="tag line">${ic(CO_TYPE[t][1], 12)}${CO_TYPE[t][0]}</span>`;
const coNo = (l) => `<span class="co-no ${l.st}">${l.st === "done" ? ic("check", 14) : l.st === "lock" ? ic("lock", 13) : l.no}</span>`;
const coCourse = () => CO_LEARN[CO.ci];
const coMine = () => CO_MAKE[CO.mi];

PAGES.courses = {
  render(el) {
    const query=new URLSearchParams(location.search);
    const course=Number(query.get("course"));
    const lesson=Number(query.get("lesson"));
    if(query.has("lesson")&&CO_LEARN[course]?.lessons[lesson]){
      CO.ci=course;
      CO.li=lesson;
    }
    el.innerHTML = `${topnav("courses")}
    <div class="co-top">
      <h1>我的课程</h1>
      <div class="seg" id="co-seg">${[["learn", "在学", CO_LEARN.length], ["make", "创作", CO_MAKE.length]].map((s) => `<button class="${s[0] === CO.tab ? "on" : ""}" data-a="co-tab" data-k="${s[0]}">${s[1]} ${s[2]}</button>`).join("")}</div>
      <div style="margin-left:auto" id="co-topact"></div>
    </div>
    <div class="bwrap" id="co-wrap" style="position:relative"></div>`;
    this.draw();
  },

  draw() {
    document.querySelectorAll("#co-seg button").forEach((b) => b.classList.toggle("on", b.dataset.k === CO.tab));
    document.getElementById("co-topact").innerHTML = CO.tab === "learn"
      ? `<button class="btn ghost" data-a="go" data-p="market">${ic("search", 15)}去学习市场找课程</button>`
      : `<button class="btn" data-a="co-newcourse">${ic("plus", 15)}新建课程</button>`;
    const wrap = document.getElementById("co-wrap");
    wrap.innerHTML = `<aside class="blist co-list" id="co-list"></aside><main class="bmain" id="co-main"></main>`;
    this.list();
    this.main();
  },

  list() {
    const box = document.getElementById("co-list");
    if (CO.tab === "learn") {
      box.innerHTML = `<div class="hd"><span>已加入的课程</span></div>` + CO_LEARN.map((c, i) => `<button class="bl-it ${i === CO.ci ? "on" : ""}" data-a="co-course" data-i="${i}">${av(c.k, 36)}<div style="min-width:0;flex:1">
        <div class="t">${c.n}</div><div class="s">${c.by} · ${c.done} / ${c.total} 课时</div>
        ${c.withdrawn ? `<div class="s" style="color:var(--warnt)">作者已撤回</div>` : `<div class="prog"><i style="width:${Math.round(c.done / c.total * 100)}%"></i></div>`}</div></button>`).join("")
        + `<div class="muted small" style="padding:14px 10px;line-height:1.6">在学习市场加入课程后，会出现在这里。退出课程不会删掉你的错题和掌握记录。</div>`;
    } else {
      box.innerHTML = `<div class="hd"><span>我做的课程</span><button class="ibtn" data-a="co-newcourse">${ic("plus", 14)}新建</button></div>` + CO_MAKE.map((c, i) => `<button class="bl-it ${i === CO.mi ? "on" : ""}" data-a="co-mine" data-i="${i}">${av(c.k, 36)}<div style="min-width:0">
        <div class="t">${c.n}</div><div class="s ${c.status === "pub" ? "ok" : ""}">${c.status === "pub" ? `已发布 · ${c.learners} 人在学` : c.status === "off" ? "已撤回" : "草稿"} · ${c.lessons.length} 课时</div></div></button>`).join("")
        + `<div class="muted small" style="padding:14px 10px;line-height:1.6">你做的课程，你就是作者。作者能只读查看学习报告，不能点评或点名。</div>`;
    }
  },

  main() {
    const box = document.getElementById("co-main");
    if (CO.loading) { box.innerHTML = `<div class="co-load"><div><span class="spin"></span>正在打开课程…</div></div>`; return; }
    if (CO.tab === "learn") this.learnMain(box); else this.makeMain(box);
  },

  /* ---------- 在学 ---------- */
  learnMain(box) {
    const c = coCourse();
    const ro = !!c.withdrawn;
    const folded = c.foldN && CO.fold;
    const doneList = c.foldN && !CO.fold ? Array.from({ length: c.foldN }, (_, i) => ({ no: i + 1, t: ["函数的概念与性质", "数列极限的定义", "数列极限的性质", "函数极限的定义", "函数极限的性质", "无穷小与无穷大", "极限的四则运算", "夹逼准则与单调有界准则"][i], type: ["book", "book", "set", "book", "path", "path", "set", "path"][i], st: "done" })) : [];
    box.innerHTML = `<div class="bhead">
        ${av(c.k, 40)}
        <div style="min-width:0"><div class="nm">${c.n}</div><div class="sv">${c.by} · 已完成 ${c.done} / ${c.total} 课时${ro ? " · 只读" : ""}</div></div>
        <div class="prog" style="width:160px;margin-left:8px"><i style="width:${Math.round(c.done / c.total * 100)}%"></i></div>
        <div class="row" style="margin-left:auto">
          <button class="btn sm ghost" data-a="go" data-p="market-detail">课程介绍</button>
          <button class="btn sm danger" data-a="co-quit">退出课程</button>
        </div>
      </div>
      ${ro ? `<div class="co-banner warn">${ic("warn", 16)}<span>作者已撤回这门课。你已完成的 ${c.done} 个课时、错题和掌握记录都保留在你的科目里；没学完的课时不能再打开。</span></div>` : ""}
      <div class="co-body">
        <section class="co-col" style="flex:1">
          <div class="co-ch"><b style="font-weight:600">课时</b><span class="muted small">${ro ? "按作者排的顺序 · 只读" : `按作者排的顺序 · 可学 ${c.lessons.filter((l) => l.st === "open" || l.st === "cur").length}`}</span></div>
          <div class="co-scroll">
            ${c.foldN ? `<button class="co-fold" data-a="co-fold">${ic(folded ? "chev" : "down", 14)}第 1–${c.foldN} 课 · 全部已完成${folded ? "（展开）" : "（收起）"}</button>` : ""}
            ${doneList.map((l) => `<div class="co-ls">${coNo(l)}<div style="flex:1;min-width:0"><div class="t">${l.t}</div><div class="s">${CO_TYPE[l.type][0]}</div></div><span class="tag ok">已完成</span></div>`).join("")}
            ${c.lessons.map((l, i) => `<button class="co-ls ${i === CO.li ? "on" : ""}" data-a="co-lesson" data-i="${i}">${coNo(l)}
              <div style="flex:1;min-width:0"><div class="t">${l.t}</div><div class="s">${ic(CO_TYPE[l.type][1], 12)}${CO_TYPE[l.type][0]} · ${l.what.replace(/^(练习集|精通之路)/, "")}</div></div>
              ${l.st === "cur" ? `<span class="co-mini muted small"><span class="prog"><i style="width:${l.now / l.pct * 100}%"></i></span>${l.now}% / ${l.pct}%</span>` : ""}
              ${ro && l.st !== "done" ? `<span class="tag line">已停止</span>` : `<span class="tag ${CO_ST[l.st][1]}">${CO_ST[l.st][0]}</span>`}</button>`).join("")}
            <div class="co-more">${c.more}</div>
          </div>
        </section>
        <section class="co-col co-dt"><div class="co-scroll" id="co-detail"></div></section>
      </div>`;
    this.detail();
  },

  detail() {
    const c = coCourse();
    const l = c.lessons[CO.li];
    const ro = !!c.withdrawn;
    const lock = l.st === "lock";
    if(!ro&&!lock)rememberStudy("courses",c.n,`第 ${l.no} 课 · ${l.t}`,{course:CO.ci,lesson:CO.li});
    const done = l.st === "done";
    const goKey = { set: "practice-sets", path: "learn", book: "book-read" }[l.type];
    document.getElementById("co-detail").innerHTML = `<div class="co-in">
      <div class="row" style="gap:6px">${coTypeTag(l.type)}${ro && !done ? `<span class="tag line">已停止</span>` : `<span class="tag ${CO_ST[l.st][1]}">${CO_ST[l.st][0]}</span>`}</div>
      <h2>${l.t}</h2>
      <div class="muted small">第 ${l.no} 课 · ${c.n}</div>

      <div class="co-h">要做的内容</div>
      <div class="co-what"><span class="ic">${ic(CO_TYPE[l.type][1], 18)}</span><div style="flex:1;min-width:0"><div style="font-weight:600">${l.what}</div><div class="muted small">${l.meta || CO_TYPE[l.type][0]}</div></div></div>

      <div class="co-h">作者给学习者的说明</div>
      ${l.note ? `<div class="co-note">${l.note}</div>` : `<div class="muted">作者没有写说明。</div>`}

      <div class="co-h">完成条件</div>
      <div style="font-weight:600">掌握到 ${l.pct}% 算完成</div>
      ${lock ? `<div class="muted small" style="margin-top:4px">这门课已撤回，没学过的课时不再记录掌握度。</div>`
        : `<div class="co-bar"><i style="width:${l.now}%"></i><b style="left:${l.pct}%"><span>${l.pct}%</span></b></div>
           <div class="muted small">当前掌握 ${l.now}%${done ? ` · ${l.at} 完成` : ro ? "" : l.now >= l.pct ? " · 已达到，可以标为完成" : ` · 还差 ${l.pct - l.now}%。没达到也可以自己标为完成`}</div>`}

      ${lock ? `<div class="co-banner info" style="margin:18px 0 0">${ic("cal", 16)}<span>这门课已撤回，这个课时不会再开放。</span></div>` : ""}

      <div class="co-acts">
        ${lock || ro && !done ? `<button class="btn dis" disabled>${ic("play", 15)}打开</button>` : `<button class="btn" data-a="go" data-p="${goKey}">${ic("play", 15)}打开</button>`}
        ${done ? `<span class="tag ok" style="height:32px;padding:0 12px">${ic("check", 14)}已完成</span>${ro ? "" : `<button class="ibtn" data-a="co-undone">取消完成</button>`}`
          : lock || ro ? `<button class="btn ghost dis" disabled>标为完成</button>` : `<button class="btn ghost" data-a="co-done">${ic("check", 15)}标为完成</button>`}
      </div>
      ${ro && !done ? `<div class="muted small" style="margin-top:10px">课程已撤回，只能查看。</div>` : ""}
    </div>`;
  },

  /* ---------- 创作 ---------- */
  makeMain(box) {
    const c = coMine();
    const st = c.status === "pub" ? `<span class="tag ok">已发布 v${c.ver}</span>` : c.status === "off" ? `<span class="tag warn">已撤回</span>` : `<span class="tag">草稿</span>`;
    const canPub = c.lessons.length > 0;
    box.innerHTML = `<div class="bhead">
        ${av(c.k, 40)}
        <div style="min-width:0"><div class="nm" id="co-mname">${c.n}</div><div class="sv">你是作者 · ${c.status === "pub" ? `${c.learners} 位学习者在学 · ${c.at} 发布` : c.status === "off" ? "已撤回，学习者暂时打不开" : "还没发布，只有你看得到"}</div></div>
        ${st}
        <div class="stages" style="margin-left:auto;margin-right:12px">${[["edit", "课程编辑"], ["report", "学习报告"]].map((s) => `<button class="stg ${CO.mview === s[0] ? "on" : ""}" data-a="co-mview" data-k="${s[0]}"><span class="nm2">${s[1]}</span></button>`).join("")}</div>
        <div class="row" id="co-pubacts">
          ${c.status === "pub" ? `<button class="btn sm ghost" data-a="co-withdraw">撤回</button><button class="btn sm ${CO.dirty ? "" : "dis"}" data-a="co-publish" ${CO.dirty ? "" : "disabled"}>${CO.dirty ? `发布更新（${CO.dirty} 处修改）` : "已是最新"}</button>`
            : `<button class="btn sm ${canPub ? "" : "dis"}" data-a="co-publish" ${canPub ? "" : 'disabled title="至少要有 1 个课时"'}>${c.status === "off" ? "重新发布" : "发布"}</button>`}
        </div>
      </div>
      <div class="co-body" id="co-mbody"></div>`;
    if (CO.mview === "edit") this.editBody(); else this.reportBody();
  },

  editBody() {
    const c = coMine();
    const n = c.lessons.length;
    document.getElementById("co-mbody").innerHTML = `
      <section class="co-col" style="flex:1"><div class="co-scroll"><div class="co-form">
        <div class="fld"><label>课程名称 <b>*</b></label><input class="inp" id="co-fname" value="${c.n}" maxlength="40"></div>
        <div class="fld"><label>课程说明</label><textarea class="ta" rows="3" placeholder="这门课适合谁、学完能做到什么">${c.desc}</textarea></div>
        <div class="sub-h" style="margin:22px 0 10px"><span style="font-size:15px">课时 · 按顺序 <span class="muted" style="font-weight:400">${n} 个</span></span>
          <span class="row" style="gap:8px"><button class="btn sm ghost" data-a="co-addold">${ic("plus", 14)}添加已有课时</button><button class="btn sm" data-a="co-lessonedit" data-i="-1">${ic("plus", 14)}新建课时并加入</button></span></div>
        <div id="co-rows">${n ? c.lessons.map((l, i) => `<div class="co-row" id="co-row-${i}"><span class="co-no">${i + 1}</span>
          <div style="flex:1;min-width:0"><div class="t">${l.t}</div><div class="s">${coTypeTag(l.type)}<span>${l.what}</span><span>·</span><span>掌握到 ${l.pct}% 算完成</span>${l.note ? `<span>·</span><span>有说明</span>` : ""}</div></div>
          <div class="acts"><button class="ibtn" title="上移" data-a="co-move" data-i="${i}" data-d="-1" ${i === 0 ? "disabled" : ""}>${ic("upa", 15)}</button><button class="ibtn" title="下移" data-a="co-move" data-i="${i}" data-d="1" ${i === n - 1 ? "disabled" : ""}>${ic("dn", 15)}</button>
          <button class="ibtn" title="编辑课时" data-a="co-lessonedit" data-i="${i}">${ic("edit", 15)}</button><button class="ibtn" title="移出课程" data-a="co-rmlesson" data-i="${i}">${ic("trash", 15)}</button></div></div>`).join("")
          : `<div class="co-empty">${ic("list", 22)}<div style="margin-top:6px;color:var(--ink);font-weight:600">还没有课时</div><div>新建一个课时，或把你做过的练习集、精通之路、书籍章节加进来。<br>至少要有 1 个课时才能发布。</div></div>`}</div>
      </div></div></section>
      <aside class="co-side">
        <div class="card"><h4>发布状态</h4>
          ${c.status === "pub" ? `<div class="co-kv"><span class="muted">当前版本</span><span>v${c.ver} · ${c.at}</span></div><div class="co-kv"><span class="muted">在学</span><span>${c.learners} 人</span></div><div class="co-kv"><span class="muted">未发布的修改</span><span>${CO.dirty ? CO.dirty + " 处" : "无"}</span></div>
            <div class="muted small" style="margin-top:8px;line-height:1.6">发布更新后，学习者的已完成课时保留；新加的课时排在原位置。</div>`
            : `<div class="muted" style="line-height:1.6">${c.status === "off" ? "已撤回。学习者的学习记录保留，重新发布后可以继续。" : "草稿只有你看得到。发布后，加入的人才能学。"}</div>`}
        </div>
        <div class="card"><h4>转给一位学习者</h4><div class="muted" style="line-height:1.6;margin-bottom:10px">对方成为这门课的作者，你不再能编辑或查看学习报告。</div><button class="btn sm ghost" data-a="co-transfer">${ic("send", 14)}转给一位学习者</button></div>
        <div class="card"><h4>删除课程</h4><div class="muted" style="line-height:1.6;margin-bottom:10px">课时引用的练习集、精通之路和书籍不会被删。${c.status === "pub" ? "已发布的课要先撤回才能删除。" : ""}</div>
          <button class="btn sm danger ${c.status === "pub" ? "dis" : ""}" data-a="co-delete" ${c.status === "pub" ? "disabled" : ""}>${ic("trash", 14)}删除课程</button></div>
      </aside>`;
  },

  reportBody() {
    const c = coMine();
    const body = document.getElementById("co-mbody");
    if (c.status !== "pub" || !c.learners) {
      body.innerHTML = `<section class="co-col" style="flex:1"><div class="co-load"><div style="flex-direction:column;gap:6px;text-align:center">${ic("chart", 26)}<b style="color:var(--ink);font-weight:600">还没有学习报告</b><span>${c.status === "pub" ? "已发布，还没有人加入。有人开始学了，这里才会有数据。" : "课程发布后，有人开始学了，这里才会有数据。"}</span></div></div></section>`;
      return;
    }
    const k = CO.period === "近 7 天" ? 1 : CO.period === "近 30 天" ? 3.4 : 5.1;
    const rows = CO_REPORT.map((r) => [r[0], r[1], Math.round(r[2] * k), r[3], r[4]]);
    const total = rows.reduce((s, r) => s + r[2], 0) + Math.round(140 * k);
    body.innerHTML = `
      <section class="co-col" style="flex:1"><div class="co-scroll" style="padding:18px 22px 24px">
        <div class="co-banner info" style="margin:0 0 16px">${ic("shield", 16)}<span>只读。作者能看到学习情况，用来改进课程；这里不能点评、催交，也不按成绩排名。</span></div>
        <div class="row" style="margin-bottom:14px"><div class="seg">${["近 7 天", "近 30 天", "全部"].map((p) => `<button class="${p === CO.period ? "on" : ""}" data-a="co-period" data-p="${p}">${p}</button>`).join("")}</div>
          <button class="btn sm ghost" style="margin-left:auto" id="co-csv" data-a="co-csv">${ic("download", 14)}导出 CSV</button></div>
        <div class="grid2" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px">
          <div class="stat"><div class="muted small">在学</div><div class="n">${c.learners}</div></div>
          <div class="stat"><div class="muted small">期间答题数（全部学习者）</div><div class="n">${total}</div></div>
          <div class="stat"><div class="muted small">期间来学过</div><div class="n">${CO.period === "近 7 天" ? 17 : 21} 人</div></div>
        </div>
        <div class="card" style="overflow:hidden"><table class="tb"><thead><tr><th>学习者</th><th>最近学习</th><th>期间答题数</th><th>已掌握的知识点</th><th>完成课时</th><th></th></tr></thead><tbody>
          ${rows.map((r) => `<tr class="click" data-a="co-learner" data-u="${r[0]}"><td><div class="row" style="gap:10px"><span class="ad-av">${r[0][0].toUpperCase()}</span>${r[0]}</div></td><td class="muted">${r[1]}</td><td>${r[2]}</td><td>${r[3]} / 14</td><td>${r[4]} / 8</td><td style="text-align:right">${ic("chev", 15)}</td></tr>`).join("")}
        </tbody></table>
        <div class="row muted small" style="padding:10px 14px;justify-content:space-between"><span>共 23 人 · 按最近学习排序</span><span class="row" style="gap:6px"><span class="pg">1</span><button class="ibtn" data-a="toast" data-m="原型只做了第 1 页">2</button><button class="ibtn" data-a="toast" data-m="原型只做了第 1 页">3</button></span></div></div>
      </div></section>
      <aside class="co-side"><div class="card"><h4>知识点掌握人数</h4><div class="muted small" style="margin-bottom:14px">23 人中已掌握的人数，不区分是谁</div>
        ${CO_KP.map((p) => `<div class="co-kp"><span>${p[0]}</span><span class="bar"><i style="width:${p[1] / 23 * 100}%"></i></span><span class="muted" style="text-align:right">${p[1]} 人</span></div>`).join("")}
        <div class="muted small" style="margin-top:12px;line-height:1.6">“辅助函数构造”掌握的人最少，可以考虑给第 6 课补一道例题。</div></div></aside>`;
  },
};

/* ---------- 课时编辑弹窗 ---------- */
const CO_SRC = {
  set: ["等价替换易错 10 题", "求导易错 12 题", "隐函数求导 小测", "分部积分 10 题", "反常积分敛散性 8 题（草稿）"],
  path: ["洛必达法则", "辅助函数构造", "泰勒公式展开到几阶"],
  book: ["《高数错题精讲》第 3 章 · 参数方程", "《高数错题精讲》第 6 章 · 定积分换元", "《高数错题精讲》第 7 章 · 二重积分换序"],
};
let CO_EDIT = { i: -1, type: "set" };

function coLessonModal(i) {
  const l = i >= 0 ? coMine().lessons[i] : { t: "", type: "set", what: "", pct: 80, note: "" };
  CO_EDIT = { i, type: l.type };
  openModal(`<h3>${i >= 0 ? "编辑课时" : "新建课时并加入"}</h3><p class="muted">${i >= 0 ? `第 ${i + 1} 课 · 改完记得发布更新，学习者才能看到。` : "新课时加在最后，之后可以上移或下移。"}</p>
    <div class="fld" style="margin-top:14px"><label>课时名称 <b>*</b></label><input class="inp" id="co-lt" value="${l.t}" placeholder="比如：隐函数求导漏乘 y′"></div>
    <div class="fld"><label>要做的内容</label><div class="co-types">${Object.keys(CO_TYPE).map((k) => `<button class="co-type ${k === l.type ? "on" : ""}" data-a="co-ltype" data-k="${k}">${ic(CO_TYPE[k][1], 18)}<b>${CO_TYPE[k][0]}</b><span class="muted small">${{ set: "做一套题，交卷看成绩", path: "跟导师一关一关过", book: "读一本书里的一章" }[k]}</span></button>`).join("")}</div></div>
    <div class="fld"><label id="co-srcl">${{ set: "选练习集", path: "选精通之路", book: "选书籍章节" }[l.type]}</label><select class="inp" id="co-src">${coSrcOpts(l.type, l.what)}</select></div>
    <div class="fld"><label>掌握到这个比例算完成</label><div class="co-range"><input type="range" min="50" max="100" step="5" value="${l.pct}" id="co-pct" oninput="document.getElementById('co-pcto').textContent=this.value+'%'"><output id="co-pcto">${l.pct}%</output></div>
      <span class="muted small">按这个课时涉及的知识点算。没达到时，学习者也可以自己标为完成。</span></div>
    <div class="fld"><label>给学习者的说明</label><textarea class="ta" rows="3" id="co-lnote" placeholder="怎么学这一课、要注意什么">${l.note}</textarea></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="co-lsave">${i >= 0 ? "保存" : "加入课程"}</button></div>`, true);
}
function coSrcOpts(type, cur) {
  return CO_SRC[type].map((s) => `<option ${cur && s.indexOf(cur.replace(/[《》]/g, "").slice(0, 6)) >= 0 ? "selected" : ""}>${s}</option>`).join("");
}
function coMarkDirty() {
  if (coMine().status === "pub") CO.dirty++;
}
function coFlash(i) {
  const r = document.getElementById("co-row-" + i);
  if (r) { r.classList.add("flash"); setTimeout(() => r.classList.remove("flash"), 900); }
}

Object.assign(HANDLERS, {
  "co-tab": (b) => { CO.tab = b.dataset.k; PAGES.courses.draw(); },
  "co-course": (b) => {
    CO.ci = +b.dataset.i;
    const c = coCourse();
    CO.li = Math.max(0, c.lessons.findIndex((l) => l.st === "cur" || l.st === "open"));
    CO.loading = true;
    PAGES.courses.list(); PAGES.courses.main();
    setTimeout(() => { CO.loading = false; PAGES.courses.main(); }, 450);
  },
  "co-lesson": (b) => {
    if (CO.li === +b.dataset.i) return;
    CO.li = +b.dataset.i;
    document.querySelectorAll(".co-ls[data-i]").forEach((x) => x.classList.toggle("on", x === b));
    PAGES.courses.detail();
    document.querySelector("#co-detail .co-in").classList.add("dt-detail");
  },
  "co-fold": () => { CO.fold = !CO.fold; PAGES.courses.main(); },
  "co-done": () => {
    const c = coCourse(); const l = c.lessons[CO.li];
    l.st = "done"; l.at = "今天"; c.done++;
    const nx = c.lessons.findIndex((x) => x.st === "open");
    PAGES.courses.list(); PAGES.courses.main();
    toast(l.now >= l.pct ? "已标为完成" : `已标为完成（当前掌握 ${l.now}%，之后仍会按复习计划出题）`);
    if (nx >= 0 && !c.lessons.some((x) => x.st === "cur")) c.lessons[nx].st = "cur";
  },
  "co-undone": () => {
    const c = coCourse(); const l = c.lessons[CO.li];
    l.st = "cur"; c.done--;
    PAGES.courses.list(); PAGES.courses.main();
    toast("已取消完成");
  },
  "co-quit": () => confirmBox(`退出「${coCourse().n}」？`, "课程会从“在学”里移除。你做过的题、错题和知识点掌握记录保留在科目里，之后重新加入可以接着学。", "退出课程", () => toast("已退出课程（原型不移除）")),

  /* 创作 */
  "co-mine": (b) => { CO.mi = +b.dataset.i; CO.dirty = 0; PAGES.courses.list(); PAGES.courses.main(); },
  "co-mview": (b) => {
    CO.mview = b.dataset.k;
    document.querySelectorAll("#co-main .stg").forEach((x) => x.classList.toggle("on", x === b));
    if (CO.mview === "report" && coMine().status === "pub" && coMine().learners) {
      document.getElementById("co-mbody").innerHTML = `<div class="co-load"><div><span class="spin"></span>正在汇总学习报告…</div></div>`;
      setTimeout(() => PAGES.courses.reportBody(), 500);
    } else PAGES.courses.main();
  },
  "co-move": (b) => {
    const ls = coMine().lessons; const i = +b.dataset.i; const j = i + +b.dataset.d;
    if (j < 0 || j >= ls.length) return;
    [ls[i], ls[j]] = [ls[j], ls[i]];
    coMarkDirty(); PAGES.courses.main(); coFlash(j);
  },
  "co-rmlesson": (b) => {
    const i = +b.dataset.i; const l = coMine().lessons[i];
    confirmBox(`把「${l.t}」移出课程？`, `只是从这门课里移出，${CO_TYPE[l.type][0]}「${l.what}」本身不会被删，学习者已有的答题记录也保留。`, "移出", () => {
      coMine().lessons.splice(i, 1); coMarkDirty(); PAGES.courses.list(); PAGES.courses.main(); toast("已移出课程");
    });
  },
  "co-lessonedit": (b) => coLessonModal(+b.dataset.i),
  "co-ltype": (b) => {
    CO_EDIT.type = b.dataset.k;
    document.querySelectorAll(".co-type").forEach((x) => x.classList.toggle("on", x === b));
    document.getElementById("co-srcl").textContent = { set: "选练习集", path: "选精通之路", book: "选书籍章节" }[CO_EDIT.type];
    document.getElementById("co-src").innerHTML = coSrcOpts(CO_EDIT.type);
  },
  "co-lsave": () => {
    const t = document.getElementById("co-lt").value.trim();
    if (!t) { toast("先写课时名称", false); document.getElementById("co-lt").focus(); return; }
    const l = { t, type: CO_EDIT.type, what: document.getElementById("co-src").value.replace(/（草稿）/, ""), pct: +document.getElementById("co-pct").value, note: document.getElementById("co-lnote").value.trim() };
    const ls = coMine().lessons;
    let at = CO_EDIT.i;
    if (at >= 0) ls[at] = l; else { ls.push(l); at = ls.length - 1; }
    closeModal(); coMarkDirty(); PAGES.courses.list(); PAGES.courses.main(); coFlash(at);
    toast(CO_EDIT.i >= 0 ? "课时已保存" : `已加入，排在第 ${at + 1} 课`);
  },
  "co-addold": () => openModal(`<h3>添加已有课时</h3><p class="muted">从你做过的内容里挑，加在课程最后。</p>
    <div class="lst" style="margin-top:12px">${CO_POOL.map((p, i) => `<label class="co-pick ${i === 3 ? "dis" : ""}"><input type="checkbox" ${i === 3 ? "disabled" : ""} data-pi="${i}">${ic(CO_TYPE[p[0]][1], 16)}<div style="flex:1"><div style="font-weight:500">${p[1]}</div><div class="muted small">${p[2]}</div></div></label>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="co-addok">加入课程</button></div>`),
  "co-addok": () => {
    const picks = [...document.querySelectorAll("[data-pi]:checked")].map((x) => CO_POOL[+x.dataset.pi]);
    if (!picks.length) { toast("还没选", false); return; }
    picks.forEach((p) => coMine().lessons.push({ t: p[1].replace(/《.*》第 \d 章 · /, ""), type: p[0], what: p[1], pct: 80, note: "" }));
    closeModal(); coMarkDirty(); PAGES.courses.list(); PAGES.courses.main(); coFlash(coMine().lessons.length - 1);
    toast(`已加入 ${picks.length} 个课时`);
  },
  "co-publish": (b) => {
    const c = coMine();
    if (!c.lessons.length) { toast("至少要有 1 个课时才能发布", false); return; }
    b.innerHTML = `<span class="spin" style="border-color:var(--sub);border-top-color:var(--card)"></span>发布中…`;
    b.classList.add("dis");
    setTimeout(() => {
      const was = c.status;
      if (was === "pub") c.ver++; else { c.ver = (c.ver || 0) + 1; c.learners = c.learners || 0; }
      c.status = "pub"; c.at = "今天"; CO.dirty = 0;
      PAGES.courses.list(); PAGES.courses.main();
      toast(was === "pub" ? `已发布更新 v${c.ver}，学习者下次打开时看到` : "已发布，可以在学习市场申请上架");
    }, 1100);
  },
  "co-withdraw": () => confirmBox(`撤回「${coMine().n}」？`, `${coMine().learners} 位学习者会看到“作者已撤回”，没学完的课时不能再打开；他们已完成的课时、错题和掌握记录都保留。之后可以重新发布。`, "撤回", () => {
    coMine().status = "off"; CO.dirty = 0; PAGES.courses.list(); PAGES.courses.main(); toast("已撤回");
  }),
  "co-delete": () => confirmBox(`删除「${coMine().n}」？`, "课程和课时顺序会被删除，不能恢复。课时引用的练习集、精通之路和书籍还在。", "删除课程", () => {
    CO_MAKE.splice(CO.mi, 1); CO.mi = 0; CO.mview = "edit";
    if (!CO_MAKE.length) CO_MAKE.push({ k: "partner", n: "未命名课程", desc: "", status: "draft", lessons: [] });
    PAGES.courses.draw(); toast("课程已删除");
  }),
  "co-transfer": () => openModal(`<h3>转给一位学习者</h3><p class="muted">对方成为「${coMine().n}」的作者，可以编辑、发布和查看学习报告；你会失去这些权限，学习者的记录不受影响。</p>
    <div class="fld" style="margin-top:14px"><label>转给谁</label><div style="position:relative"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" style="padding-left:36px" placeholder="输入用户名搜索"></div></div>
    <div class="lst">${ACCOUNTS.filter((a) => a[1] === "学习者" && !a[0].startsWith("chenyinuo")).slice(0, 4).map((a, i) => `<label class="co-pick"><input type="radio" name="co-to" value="${a[0]}" ${i === 0 ? "checked" : ""}><span class="ad-av">${a[0][0].toUpperCase()}</span><span>${a[0]}</span></label>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="co-transok">转交</button></div>`),
  "co-transok": () => {
    const to = (document.querySelector("[name=co-to]:checked") || {}).value;
    confirmBox("确认转交？", `转给 ${to} 后不能自己撤销，只能请对方再转回来。`, "确认转交", () => toast(`已转给 ${to}，等对方接受`));
  },
  "co-newcourse": () => {
    CO.tab = "make";
    CO_MAKE.push({ k: "partner", n: "未命名课程", desc: "", status: "draft", lessons: [] });
    CO.mi = CO_MAKE.length - 1; CO.mview = "edit"; CO.dirty = 0;
    PAGES.courses.draw();
    setTimeout(() => { const f = document.getElementById("co-fname"); f.focus(); f.select(); }, 30);
    toast("已新建草稿，先起个名字");
  },
  "co-period": (b) => { CO.period = b.dataset.p; PAGES.courses.reportBody(); },
  "co-csv": (b) => {
    b.innerHTML = `<span class="spin"></span>导出中…`;
    setTimeout(() => { b.innerHTML = `${ic("download", 14)}导出 CSV`; toast(`已导出 ${coMine().n}_学习报告_${CO.period}.csv`); }, 900);
  },
  "co-learner": (b) => {
    document.querySelectorAll("#co-main tr.click").forEach((x) => x.classList.toggle("sel", x === b));
    const r = CO_REPORT.find((x) => x[0] === b.dataset.u);
    const kp = CO_KP.slice(0, r[3] > 8 ? 8 : r[3]).map((p) => p[0]).concat(r[3] > 8 ? ["极限的四则运算", "夹逼准则", "导数定义"].slice(0, r[3] - 8) : []);
    openDrawer(document.getElementById("co-wrap"), `<div class="dh"><span class="ad-av lg">${r[0][0].toUpperCase()}</span><div><div style="font-weight:600;font-size:16px">${r[0]}</div><div class="muted small">最近学习 ${r[1]} · 只读</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
      <div class="db">
        <div class="grid2" style="margin-bottom:12px"><div class="stat"><div class="muted small">${CO.period}答题数</div><div class="n">${r[2]}</div></div><div class="stat"><div class="muted small">完成课时</div><div class="n">${r[4]} / 8</div></div></div>
        <div class="dsec"><h4>已掌握的知识点 · ${r[3]} / 14</h4><div class="co-chips" style="margin-top:8px">${kp.map((k) => `<span class="tag ok">${k}</span>`).join("")}</div></div>
        <div class="dsec"><h4>最近学习</h4>${[["今天", "第 " + (r[4] + 1) + " 课 · 做了 6 题"], ["昨天", "第 " + r[4] + " 课 · 标为完成"], ["11 月 27 日", "第 " + Math.max(1, r[4] - 1) + " 课 · 读完书籍章节"]].map((x) => `<div class="co-kv"><span class="muted">${x[0]}</span><span>${x[1]}</span></div>`).join("")}</div>
        <div class="muted small" style="line-height:1.6">学习报告只用来了解课程哪里难。这里没有留言、评分或提醒功能。</div>
      </div>`);
  },
});

document.addEventListener("change", (e) => {
  if (e.target.id === "co-fname" && e.target.value.trim()) {
    coMine().n = e.target.value.trim(); coMarkDirty();
    PAGES.courses.list(); PAGES.courses.main();
  }
});
