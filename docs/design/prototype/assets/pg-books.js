"use strict";
/* ===== 书籍：书库 → 新建书籍三步（意图 → 方案 → 主线）→ 逐章生成 ===== */
const BK = {
  view: "lib", // lib | spine
  filter: "全部",
  q: "",
  menu: -1,
  step: 1,
  plan: null,
  spineTitle: "",
  chapters: [],
  running: false,
  stop: false,
  timers: [],
};

const BK_BOOKS = [
  { k: "linear", n: "线性代数：从几何看矩阵", meta: "9 章 · 已生成 5 章", st: ["", "读到第 3 章 · 第 1 页"], pub: false, act: "read", pct: 33 },
  { k: "calc", n: "高数错题精讲：导数篇", meta: "6 章 · 来自我的错题", st: ["run", "生成中 3/6 章"], pub: false, act: "run", pct: 50 },
  { k: "eng", n: "考研英语长难句 30 讲", meta: "6 章 · 已全部生成", st: ["ok", "已读完"], pub: true, act: "start", pct: 100, fav: 12 },
  { k: "research", n: "概率论入门：从掷骰子开始", meta: "草稿 · 主线待确认", st: ["", "还没生成章节"], pub: false, act: "draft", pct: 0 },
  { k: "viz", n: "微分中值定理图解", meta: "5 章 · 已生成 3 章", st: ["bad", "第 4 章生成失败"], pub: false, act: "fail", pct: 60 },
];

const BK_TYPES = ["讲解", "例题", "插图", "交互页面", "随堂测验", "闪卡"];
const BK_KBS = [["高等数学 · 同济七版（上册）", "412 页"], ["线性代数 · 同济六版", "286 页"], ["考研数学真题 2010–2024", "15 套"], ["我的笔记：线代错题", "38 条"]];

const BK_DEMO_CH = [
  ["向量空间回顾", "能说出基、维数和坐标的含义", ["讲解", "插图", "随堂测验"]],
  ["矩阵就是线性变换", "看到一个 2×2 矩阵能想象它把平面怎样拉伸", ["讲解", "交互页面", "随堂测验"]],
  ["特征值与特征向量", "会求特征值，并解释“方向不变”的几何意义", ["讲解", "例题", "交互页面", "闪卡"]],
  ["相似对角化", "判断能否对角化，会写出 P 和 Λ", ["讲解", "例题", "随堂测验"]],
  ["实对称矩阵", "知道正交对角化的步骤和为什么一定可行", ["讲解", "例题"]],
  ["二次型与标准形", "会用配方法和正交变换化标准形", ["讲解", "例题", "插图", "随堂测验"]],
  ["正定二次型", "会用顺序主子式判断正定", ["讲解", "例题", "闪卡"]],
];
const BK_DRAFT_CH = [
  ["随机事件与样本空间", "会写出样本空间，用集合运算表示事件", ["讲解", "插图", "随堂测验"]],
  ["古典概型与几何概型", "会算掷骰子、抽球这类基本概率", ["讲解", "例题", "随堂测验"]],
  ["条件概率与全概率公式", "能画树状图解两阶段问题", ["讲解", "交互页面", "例题"]],
  ["独立性", "区分互斥和独立", ["讲解", "闪卡"]],
];

(function bkStyle() {
  const s = document.createElement("style");
  s.textContent = `
  .bk-wrap{padding:34px var(--page-gutter) 90px}
  .bk-hero{display:flex;align-items:flex-end;gap:16px;margin-bottom:26px}
  .bk-hero h1{font-family:var(--serif);font-size:38px;line-height:1.15;margin:0 0 6px}
  .bk-cover{position:relative;border-radius:5px 12px 12px 5px;padding:16px 14px 14px 20px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:inset 6px 0 0 rgba(0,0,0,.08),0 6px 16px rgba(60,50,30,.10);overflow:hidden;color:var(--ink)}
  .bk-cover .t{font-family:var(--serif);font-weight:700;line-height:1.3}
  .bk-cover .s{font-size:12px;color:rgba(27,27,26,.72)}
  .bk-cover svg.dec{position:absolute;right:-10px;bottom:-10px;opacity:.35}
  .bk-cont{display:flex;gap:26px;padding:22px 26px;align-items:center}
  .bk-cont .bk-cover{width:120px;height:160px;flex:none}
  .bk-cont .bk-cover .t{font-size:15px}
  .bk-sh{display:flex;align-items:center;gap:14px;margin:36px 0 14px}
  .bk-sh h2{font-family:var(--serif);font-size:24px;margin:0}
  .bk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}
  .bk-card{padding:16px;display:flex;flex-direction:column;gap:10px;position:relative}
  .bk-card .bk-cover{height:180px}
  .bk-card .bk-cover .t{font-size:17px;padding-right:34px}
  .bk-card .nm{font-weight:600;font-size:15px;line-height:1.35}
  .bk-st{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--sub)}
  .bk-st.ok{color:var(--ok)}.bk-st.bad{color:var(--bad)}.bk-st.run{color:var(--warnt)}
  .bk-vis{display:inline-flex;background:var(--hover);border-radius:14px;padding:2px}
  .bk-vis button{height:24px;padding:0 10px;border-radius:999px;font-size:12px;color:var(--sub);display:inline-flex;align-items:center;gap:4px}
  .bk-vis button.on{background:var(--card);color:var(--ink);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.06)}
  .bk-foot{display:flex;align-items:center;gap:8px;margin-top:auto}
  .bk-foot .btn{flex:1}
  .bk-dots{position:absolute;top:22px;right:22px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.75);color:var(--ink)}
  .bk-dots:hover{background:var(--card)}
  .bk-menu{position:absolute;top:56px;right:22px;z-index:5;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 30px rgba(40,35,25,.12);padding:6px;width:150px}
  .bk-menu button{display:flex;align-items:center;gap:8px;width:100%;padding:8px 10px;border-radius:8px;font-size:13.5px;text-align:left}
  .bk-menu button:hover{background:var(--inset)}
  .bk-menu .dg{color:var(--bad)}
  .bk-new{border:1.5px dashed var(--strong);border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--sub);min-height:340px;width:100%}
  .bk-new:hover{border-color:var(--strong);color:var(--ink);background:var(--inset)}
  .bk-new .pl{width:44px;height:44px;border-radius:50%;background:var(--card);border:1px solid var(--line);display:grid;place-items:center;color:var(--ink)}
  .bk-empty{grid-column:1/-1;padding:40px;text-align:center;color:var(--sub);border:1px dashed var(--line);border-radius:16px;background:var(--card)}
  .bk-steps{display:flex;align-items:center;gap:6px;margin:14px 0 20px}
  .bk-stp{display:flex;align-items:center;gap:8px;font-size:13.5px;color:var(--sub)}
  .bk-stp .n{width:24px;height:24px;border-radius:50%;border:1.5px solid var(--strong);display:grid;place-items:center;font-size:12px}
  .bk-stp.on{color:var(--ink);font-weight:600}.bk-stp.on .n{background:var(--ink);border-color:var(--ink);color:var(--contrast)}
  .bk-stp.done{color:var(--ok)}.bk-stp.done .n{background:var(--ok);border-color:var(--ok);color:var(--contrast)}
  .bk-ln{width:28px;height:1.5px;background:var(--line)}
  .bk-depth{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .bk-depth .opt{padding:10px 12px;display:flex;flex-direction:column;gap:2px}
  .bk-depth .opt b{font-weight:600;font-size:14px}
  .bk-kb{display:flex;align-items:center;gap:10px}
  .bk-gen{display:flex;flex-direction:column;gap:12px;padding:20px 4px}
  .bk-gen .s{display:flex;align-items:center;gap:10px;color:var(--sub)}
  .bk-gen .s.done{color:var(--ink)}
  .bk-plan{border:1px solid var(--line);border-radius:14px;padding:18px 18px 4px;background:var(--inset)}
  .bk-sp{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:20px;align-items:start}
  .bk-ch{padding:16px 18px;display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:12px;margin-bottom:10px;align-items:start}
  .bk-ch .no{width:30px;height:30px;border-radius:50%;background:var(--hover);display:grid;place-items:center;font-family:var(--serif);font-weight:700;margin-top:4px}
  .bk-ch .ti{font-weight:600;font-size:15px;border:1px solid transparent;border-radius:8px;padding:4px 8px;margin-left:-8px;width:100%;background:transparent;outline:none}
  .bk-ch .ti:hover,.bk-ch .ti:focus{border-color:var(--line);background:var(--card)}
  .bk-ch .goal{display:flex;align-items:center;gap:8px;margin:4px 0 8px;font-size:13.5px}
  .bk-ch .goal input{flex:1;border:1px solid var(--line2);border-radius:8px;padding:5px 8px;outline:none;background:var(--inset);font-size:13.5px}
  .bk-ch .goal input:focus{border-color:var(--strong);background:var(--card)}
  .bk-ty{display:flex;gap:6px;flex-wrap:wrap}
  .bk-ty button{height:26px;padding:0 10px;border-radius:999px;border:1px solid var(--line);font-size:12.5px;color:var(--sub);background:var(--card)}
  .bk-ty button.on{background:var(--ink);border-color:var(--ink);color:var(--contrast)}
  .bk-ty button:disabled{cursor:default;opacity:.75}
  .bk-ch .tools{display:flex;gap:2px}
  .bk-ch .tools button{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;color:var(--sub)}
  .bk-ch .tools button:hover{background:var(--band);color:var(--ink)}
  .bk-ch .tools button.dis{opacity:.35;pointer-events:none}
  .bk-chs{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--sub);margin-top:10px}
  .bk-chs.ok{color:var(--ok)}.bk-chs.run{color:var(--warnt)}
  .bk-chs .prog{width:140px}
  .bk-ch.gen{background:var(--warnbg);border-color:var(--warnline)}
  .bk-side{position:sticky;top:0;display:flex;flex-direction:column;gap:14px}
  .bk-side .card{padding:18px 20px}
  .bk-kv{display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--line2);font-size:13.5px}
  .bk-kv:last-child{border-bottom:0}
  .bk-kv span:first-child{width:72px;color:var(--sub);flex:none}
  `;
  document.head.appendChild(s);
})();

function bkCover(b, extra = "") {
  const c = (AV[b.k] || {}).c || "#D9D5CB";
  return `<div class="bk-cover" style="background:${c}">${extra}<div class="t">${b.n}</div><div class="s">${b.sub || "陈一诺 编"}</div>
    <svg class="dec" width="110" height="110" viewBox="0 0 110 110" fill="none" stroke="var(--ink)" stroke-width="1.5"><path d="M10 100L100 10M30 100l70-70M10 80l70-70"/><circle cx="70" cy="70" r="26"/></svg></div>`;
}

PAGES.books = {
  render(el) {
    el.innerHTML = `${topnav("books")}<div class="pbody" id="bk-body"></div>`;
    this.draw();
    /* 书库里“生成中”的那本：每隔几秒多生成一章 */
    const run = BK_BOOKS[1];
    let n = 3;
    const tick = setInterval(() => {
      n += 1;
      run.pct = Math.round((n / 6) * 100);
      run.st = n < 6 ? ["run", `生成中 ${n}/6 章`] : ["ok", "全部 6 章已生成"];
      if (n >= 6) { run.act = "start"; run.meta = "6 章 · 来自我的错题"; clearInterval(tick); }
      if (BK.view === "lib" && document.getElementById("bk-grid")) this.grid();
    }, 4000);
  },

  draw() {
    const body = document.getElementById("bk-body");
    body.innerHTML = BK.view === "lib" ? this.lib() : this.spine();
    if (BK.view === "lib") this.grid();
    body.scrollTop = 0;
  },

  lib() {
    const cur = BK_BOOKS[0];
    return `<div class="bk-wrap">
      <div class="bk-hero"><div><h1>书籍</h1><div class="muted" style="font-size:15px">用你的资料生成一本带随堂题的书：先定方案和主线，再逐章生成，一页一页读。</div></div>
        <div class="row" style="margin-left:auto"><div style="position:relative;width:260px"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" id="bk-q" style="padding-left:36px" placeholder="搜索我的书库" value="${BK.q}"></div><button class="btn" data-a="bk-new">${ic("plus", 16)}新建书籍</button></div></div>

      <div class="card bk-cont">${bkCover(cur)}
        <div style="flex:1;min-width:0"><div class="muted small">继续阅读</div><div class="serif" style="font-size:24px;margin:2px 0 4px">${cur.n}</div>
          <div class="muted">第 3 章 · 线性变换 · 第 1 / 4 页　上次读到“用矩阵表示变换”</div>
          <div class="row" style="margin:14px 0 4px;gap:12px"><div class="prog" style="width:320px"><i style="width:${cur.pct}%"></i></div><span class="muted small">全书 ${cur.pct}% · 已生成 5 / 9 章</span></div>
          <div class="row" style="margin-top:14px"><button class="btn" data-a="go" data-p="book-read">${ic("book", 16)}继续阅读</button><button class="btn ghost" data-a="bk-toc">目录</button><span class="tag line" id="bk-curvis"></span></div></div>
        <div style="width:260px;border-left:1px solid var(--line2);padding-left:24px">
          <div class="muted small" style="margin-bottom:8px">本章随堂题</div>
          <div class="pr-ev" style="margin:0 0 8px">${["对", "对", "错", "", ""].map((x) => `<i class="${x === "对" ? "ok" : x === "错" ? "bad" : ""}">${x}</i>`).join("")}</div>
          <div class="muted small">做错的 1 道已进入练习的错题。</div>
        </div>
      </div>

      <div class="bk-sh"><h2>我的书库</h2><span class="muted" id="bk-count"></span>
        <div class="seg" style="margin-left:auto" id="bk-seg">${["全部", "私有", "公开"].map((f) => `<button class="${f === BK.filter ? "on" : ""}" data-a="bk-filter" data-f="${f}">${f}</button>`).join("")}</div></div>
      <div class="bk-grid" id="bk-grid"></div>
      <p class="muted small" style="margin-top:16px">公开的书同一平台的学习者都能在书库里阅读；想上架到学习市场，在书的菜单里“提交上架”，由管理员审核。</p>
    </div>`;
  },

  grid() {
    const list = BK_BOOKS.map((b, i) => [b, i]).filter(([b]) => (BK.filter === "全部" || (BK.filter === "公开") === b.pub) && (!BK.q || b.n.includes(BK.q)));
    document.getElementById("bk-count").textContent = `${list.length} 本`;
    const cv = document.getElementById("bk-curvis");
    const c0 = BK_BOOKS.find((b) => b.n === "线性代数：从几何看矩阵");
    if (cv && c0) cv.innerHTML = c0.pub ? `${ic("globe", 12)}公开` : `${ic("lock", 12)}私有`;
    const btn = (b, i) => ({
      read: `<button class="btn sm" data-a="go" data-p="book-read">继续阅读</button>`,
      start: `<button class="btn sm" data-a="go" data-p="book-read">开始阅读</button>`,
      run: `<button class="btn sm dis" disabled><span class="spin" style="width:13px;height:13px"></span>生成中…</button>`,
      draft: `<button class="btn sm" data-a="bk-draft">继续编辑主线</button>`,
      fail: `<button class="btn sm ghost" data-a="go" data-p="book-read">开始阅读</button><button class="btn sm" data-a="bk-retry" data-i="${i}">${ic("refresh", 13)}重试</button>`,
    }[b.act]);
    document.getElementById("bk-grid").innerHTML = (list.length ? list.map(([b, i]) => `<div class="card bk-card">
      ${bkCover(b)}
      <button class="bk-dots" data-a="bk-menu" data-i="${i}" aria-label="书籍菜单">${ic("dots", 16)}</button>
      ${BK.menu === i ? `<div class="bk-menu pop"><button data-a="bk-rename" data-i="${i}">${ic("edit", 15)}重命名</button><button data-a="bk-submit" data-i="${i}">${ic("upload", 15)}提交上架</button><button class="dg" data-a="bk-del" data-i="${i}">${ic("trash", 15)}删除</button></div>` : ""}
      <div><div class="nm">${b.n}</div><div class="muted small">${b.meta}</div></div>
      <div class="bk-st ${b.st[0]}" id="bk-st-${i}">${b.st[0] === "run" ? '<span class="spin" style="width:12px;height:12px"></span>' : b.st[0] === "bad" ? ic("warn", 14) : b.st[0] === "ok" ? ic("check", 14) : ic("clock", 14)}${b.st[1]}</div>
      ${b.act === "run" || b.pct ? `<div class="prog" style="width:100%"><i id="bk-pg-${i}" style="width:${b.pct}%"></i></div>` : ""}
      <div class="row" style="justify-content:space-between"><div class="bk-vis">${[[false, "lock", "私有"], [true, "globe", "公开"]].map((v) => `<button class="${b.pub === v[0] ? "on" : ""}" data-a="bk-vis" data-i="${i}" data-v="${v[0] ? 1 : 0}">${ic(v[1], 12)}${v[2]}</button>`).join("")}</div>${b.fav ? `<span class="muted small">${b.fav} 人收藏</span>` : ""}</div>
      <div class="bk-foot">${btn(b, i)}</div>
    </div>`).join("") : `<div class="bk-empty">${BK.q ? `没有找到包含“${BK.q}”的书。` : `还没有${BK.filter}的书。`}</div>`) + (BK.filter === "全部" && !BK.q ? `<button class="bk-new" data-a="bk-new"><span class="pl">${ic("plus", 20)}</span><b style="color:var(--ink);font-weight:600">新建书籍</b><span class="small">说说想学什么，导师先拟方案</span></button>` : "");
  },

  /* ---- 新建书籍弹窗 ---- */
  modal() {
    const st = (n, t) => `<div class="bk-stp ${BK.step === n ? "on" : BK.step > n ? "done" : ""}"><span class="n">${BK.step > n ? ic("check", 12, 2.4) : n}</span>${t}</div>`;
    const head = `<h3>新建书籍</h3><div class="bk-steps">${st(1, "学习意图")}<span class="bk-ln"></span>${st(2, "生成方案")}<span class="bk-ln"></span>${st(3, "确认主线")}</div>`;
    let body = "";
    if (BK.step === 1) {
      body = `<div class="fld"><label>学习意图 <b>*</b></label><textarea class="ta" rows="3" id="bk-intent" placeholder="你想通过这本书学会什么？比如：考研线性代数，重点是特征值和二次型，希望用几何直觉理解">${BK.intent || ""}</textarea>
          <div class="opts" style="margin-top:4px">${["考研线代：特征值和二次型，用几何直觉理解", "把我的高数错题整理成一本精讲", "英语一阅读：长难句拆解"].map((c) => `<button class="opt" data-a="bk-ex">${c}</button>`).join("")}</div></div>
        <div class="grid2"><div class="fld"><label>语言</label><select class="inp" id="bk-lang"><option>中文（简体）</option><option>English</option><option>中英对照</option></select></div>
          <div class="fld"><label>可见性</label><select class="inp"><option>私有（只有我）</option><option>公开（平台内可读）</option></select></div></div>
        <div class="fld"><label>深度</label><div class="bk-depth" id="bk-depth">${[["入门速览", "4–6 章，讲清直觉"], ["标准", "7–9 章，讲解＋例题＋随堂题"], ["深入", "10 章以上，含证明和综合题"]].map((d, i) => `<button class="opt ${i === (BK.depth ?? 1) ? "on" : ""}" data-a="bk-depth" data-i="${i}"><b>${d[0]}</b><span class="muted small">${d[1]}</span></button>`).join("")}</div></div>
        <div class="fld"><label>使用的知识库</label><div class="lst" style="margin:0">${BK_KBS.map((k, i) => `<label class="li bk-kb"><input type="checkbox" ${i === 1 || i === 2 ? "checked" : ""}><span style="flex:1">${k[0]}</span><span class="muted small">${k[1]}</span></label>`).join("")}</div><span class="muted small">不选也可以，导师会用通用知识写，正文里不带页码。</span></div>
        <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn ${(BK.intent || "").trim() ? "" : "dis"}" id="bk-go2" data-a="bk-plan">${ic("sparkle", 15)}生成方案</button></div>`;
    } else if (BK.step === 2 && !BK.plan) {
      body = `<div class="bk-gen" id="bk-gen">${["读取所选知识库：线性代数 · 同济六版、考研数学真题", "梳理知识点和前后依赖", "按“标准”深度拟定章节和目标水平"].map((t, i) => `<div class="s" data-i="${i}"><span class="chk wait"></span>${t}</div>`).join("")}</div>
        <div class="mfoot"><button class="btn ghost" data-a="bk-cancelgen">取消生成</button><button class="btn dis">确认方案并生成主线</button></div>`;
    } else {
      const p = BK.plan;
      body = `<div class="banner ok" style="margin-bottom:14px">${ic("check", 16)}<span>方案已生成。每一项都可以改，确认后再生成主线。</span></div>
        <div class="bk-plan">
          <div class="fld"><label>标题</label><input class="inp" id="bk-ptitle" value="${p.title}"></div>
          <div class="fld"><label>范围</label><textarea class="ta" rows="2">${p.scope}</textarea></div>
          <div class="grid2"><div class="fld"><label>目标水平</label><select class="inp"><option>能做考研真题中档题</option><option>能讲清概念，做课后题</option><option>能做综合题和证明</option></select></div>
            <div class="fld"><label>预计章节数</label><input class="inp" type="number" min="1" max="20" value="${p.n}"></div></div>
          <div class="fld"><label>使用的知识库</label><div class="row" style="flex-wrap:wrap;gap:6px">${p.kbs.map((k) => `<span class="ctxchip">${ic("book", 13)}${k}<button data-a="bk-unkb" aria-label="移除">${ic("x", 11)}</button></span>`).join("")}<button class="ibtn" data-a="toast" data-m="原型：选择知识库">${ic("plus", 13)}添加</button></div></div>
        </div>
        <div class="mfoot"><button class="btn ghost" data-a="bk-back" style="margin-right:auto">上一步</button><button class="btn ghost" data-a="bk-replan">${ic("refresh", 14)}重新生成方案</button><button class="btn" data-a="bk-confirm">确认方案并生成主线</button></div>`;
    }
    openModal(head + body, true);
  },

  /* ---- 主线编辑 ---- */
  spine() {
    const done = BK.chapters.filter((c) => c.st === "ok").length;
    return `<div class="bk-wrap" style="padding-top:22px">
      <div class="row" style="margin-bottom:18px"><button class="ibtn" data-a="bk-lib">${ic("back", 15)}返回书库</button></div>
      <div class="bk-hero" style="margin-bottom:20px"><div><div class="row" style="gap:8px;margin-bottom:6px"><span class="tag">${done === BK.chapters.length && done ? "已生成" : "草稿"}</span><span class="tag line">${ic("lock", 12)}私有</span></div>
        <h1 style="font-size:32px">${BK.spineTitle}</h1><div class="muted">主线编辑：调整章节顺序、每章学习目标和内容类型，再生成正文。</div></div></div>
      <div class="bk-sp">
        <div>
          <div class="row" style="margin-bottom:10px"><b style="font-weight:600">主线 · ${BK.chapters.length} 章</b><span class="muted small">章节标题、目标都能直接改</span></div>
          <div id="bk-chs">${BK.chapters.map((c, i) => this.ch(c, i)).join("")}</div>
          <button class="btn ghost" style="width:100%;border-style:dashed" data-a="bk-addch" ${BK.running ? "disabled" : ""}>${ic("plus", 15)}添加章节</button>
        </div>
        <aside class="bk-side">
          <div class="card"><div class="pr-h" style="margin-bottom:6px">方案</div>
            ${[["范围", BK.plan ? BK.plan.scope : "古典概型到独立性，配掷骰子、抽球的例子"], ["目标水平", "能做考研真题中档题"], ["语言", "中文（简体）"], ["深度", "标准"], ["知识库", BK.plan ? BK.plan.kbs.join("、") : "高等数学 · 同济七版（上册）"]].map((r) => `<div class="bk-kv"><span>${r[0]}</span><span>${r[1]}</span></div>`).join("")}
          </div>
          <div class="card" id="bk-genbox">${this.genbox()}</div>
        </aside>
      </div>
    </div>`;
  },

  genbox() {
    const done = BK.chapters.filter((c) => c.st === "ok").length;
    const all = BK.chapters.length;
    if (BK.running) return `<div class="row" style="gap:10px"><span class="spin"></span><b style="font-weight:600">正在逐章生成</b><span class="muted small" style="margin-left:auto">${done} / ${BK.target}</span></div>
      <div class="prog" style="width:100%;margin:12px 0"><i style="width:${(done / BK.target) * 100}%"></i></div>
      <div class="muted small" style="margin-bottom:12px">离开这一页也会继续生成，完成后在书库里能看到。</div>
      <button class="btn ghost sm" data-a="bk-stop">停止生成</button>`;
    if (done && done === all) return `<div class="row" style="gap:8px;color:var(--ok)">${ic("check", 18, 2.2)}<b style="font-weight:600">全部 ${all} 章已生成</b></div>
      <div class="muted small" style="margin:8px 0 14px">每章末尾有随堂测验，做错的题会自动进错题。</div><button class="btn" style="width:100%" data-a="go" data-p="book-read">${ic("book", 16)}开始阅读</button>`;
    return `<div style="font-weight:600;margin-bottom:4px">生成正文</div><div class="muted small" style="margin-bottom:14px">${done ? `已生成 ${done} / ${all} 章。` : "先只生成第一章看看风格，满意再生成其余章节。"}每章约 1 分钟。</div>
      <div style="display:flex;flex-direction:column;gap:8px"><button class="btn" data-a="bk-genall">${ic("sparkle", 15)}生成全部章节</button><button class="btn ghost" data-a="bk-genone" ${BK.chapters[0] && BK.chapters[0].st === "ok" ? "disabled" : ""}>只生成第一章</button></div>
      ${done ? `<button class="ibtn" style="margin-top:10px" data-a="go" data-p="book-read">${ic("book", 14)}先读已生成的章节</button>` : ""}`;
  },

  ch(c, i) {
    const n = BK.chapters.length;
    const lock = BK.running || c.st !== "todo";
    const stx = { todo: ["", ic("clock", 13), "未生成"], wait: ["", ic("clock", 13), "等待中"], run: ["run", '<span class="spin" style="width:12px;height:12px"></span>', "生成中…"], ok: ["ok", ic("check", 13, 2.2), "已生成 · 6 页 · 2 道随堂题"] }[c.st];
    return `<div class="card bk-ch ${c.st === "run" ? "gen" : ""}" id="bk-ch-${i}">
      <span class="no">${i + 1}</span>
      <div style="min-width:0">
        <input class="ti" value="${c.t}" ${lock ? "readonly" : ""} data-i="${i}" aria-label="章节标题">
        <div class="goal"><span class="muted" style="flex:none">学习目标</span><input value="${c.g}" ${lock ? "readonly" : ""} placeholder="学完这一章能做到什么"></div>
        <div class="bk-ty">${BK_TYPES.map((t) => `<button class="${c.ty.includes(t) ? "on" : ""}" ${lock ? "disabled" : `data-a="bk-ty" data-i="${i}"`}>${t}</button>`).join("")}</div>
        <div class="bk-chs ${stx[0]}">${stx[1]}<span>${stx[2]}</span>${c.st === "run" ? `<div class="prog"><i id="bk-cp-${i}" style="width:${c.p || 0}%"></i></div>` : ""}</div>
      </div>
      <div class="tools"><button class="${i === 0 || lock ? "dis" : ""}" data-a="bk-up" data-i="${i}" title="上移">${ic("up", 15)}</button><button class="${i === n - 1 || lock ? "dis" : ""}" data-a="bk-down" data-i="${i}" title="下移" style="transform:rotate(180deg)">${ic("up", 15)}</button><button class="${lock ? "dis" : ""}" data-a="bk-delch" data-i="${i}" title="删除">${ic("trash", 15)}</button></div>
    </div>`;
  },

  redrawSpine() {
    document.getElementById("bk-chs").innerHTML = BK.chapters.map((c, i) => this.ch(c, i)).join("");
    document.getElementById("bk-genbox").innerHTML = this.genbox();
    const add = document.querySelector('[data-a="bk-addch"]');
    if (add) add.disabled = BK.running;
  },
};

function bkGen(list) {
  BK.running = true;
  BK.stop = false;
  BK.target = BK.chapters.filter((c) => c.st === "ok").length + list.length;
  list.forEach((i) => { BK.chapters[i].st = "wait"; });
  PAGES.books.redrawSpine();
  const next = (k) => {
    if (BK.stop || k >= list.length) {
      BK.running = false;
      BK.chapters.forEach((c) => { if (c.st === "wait" || c.st === "run") c.st = "todo"; });
      PAGES.books.redrawSpine();
      toast(BK.stop ? "已停止，生成好的章节保留" : list.length === 1 ? "第一章已生成，可以先读读看" : "全部章节已生成");
      return;
    }
    const c = BK.chapters[list[k]];
    c.st = "run"; c.p = 0;
    PAGES.books.redrawSpine();
    let p = 0;
    const t = setInterval(() => {
      if (BK.stop) { clearInterval(t); next(list.length); return; }
      p += 20;
      c.p = p;
      const bar = document.getElementById(`bk-cp-${list[k]}`);
      if (bar) bar.style.width = p + "%";
      if (p >= 100) { clearInterval(t); c.st = "ok"; next(k + 1); }
    }, 220);
  };
  next(0);
}

Object.assign(HANDLERS, {
  "bk-filter": (b) => { BK.filter = b.dataset.f; document.querySelectorAll("#bk-seg button").forEach((x) => x.classList.toggle("on", x === b)); PAGES.books.grid(); },
  "bk-menu": (b, e) => { e.stopPropagation(); BK.menu = BK.menu === +b.dataset.i ? -1 : +b.dataset.i; PAGES.books.grid(); },
  "bk-vis": (b) => {
    const bk = BK_BOOKS[+b.dataset.i];
    const v = b.dataset.v === "1";
    if (bk.pub === v) return;
    const apply = () => { bk.pub = v; PAGES.books.grid(); toast(v ? `「${bk.n}」已公开` : `「${bk.n}」已设为私有`); };
    if (v) confirmBox("公开这本书？", "同一平台的学习者可以在书库里阅读它，但看不到你的阅读进度、划线和随堂题作答。上架到学习市场需要另外提交审核。", "公开", apply, false);
    else apply();
  },
  "bk-rename": (b) => {
    const i = +b.dataset.i;
    BK.menu = -1; PAGES.books.grid();
    openModal(`<h3>重命名</h3><div class="fld" style="margin-top:14px"><label>书名</label><input class="inp" id="bk-rn" value="${BK_BOOKS[i].n}"></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="bk-rnok" data-i="${i}">保存</button></div>`);
  },
  "bk-rnok": (b) => {
    const v = document.getElementById("bk-rn").value.trim();
    if (!v) { toast("书名不能为空", false); return; }
    BK_BOOKS[+b.dataset.i].n = v; closeModal(); PAGES.books.grid(); toast("已重命名");
  },
  "bk-submit": (b) => { BK.menu = -1; PAGES.books.grid(); toast(`已提交「${BK_BOOKS[+b.dataset.i].n}」，管理员审核后上架到学习市场`); },
  "bk-del": (b) => {
    const i = +b.dataset.i;
    const bk = BK_BOOKS[i];
    BK.menu = -1; PAGES.books.grid();
    confirmBox(`删除「${bk.n}」？`, "所有章节、划线和收藏会一起删除，无法恢复。随堂题里做错的题仍保留在练习的错题中。", "删除书籍", () => { BK_BOOKS.splice(i, 1); PAGES.books.grid(); toast("已删除"); });
  },
  "bk-retry": (b) => {
    const i = +b.dataset.i;
    const bk = BK_BOOKS[i];
    bk.st = ["run", "重新生成第 4 章…"]; bk.act = "run";
    PAGES.books.grid();
    setTimeout(() => { bk.st = ["", "已生成 4 / 5 章"]; bk.meta = "5 章 · 已生成 4 章"; bk.act = "start"; bk.pct = 80; PAGES.books.grid(); toast("第 4 章已重新生成"); }, 2200);
  },
  "bk-toc": () => openModal(`<h3>目录</h3><p class="muted">线性代数：从几何看矩阵 · 9 章</p><div class="lst">${["向量与线性组合", "矩阵与矩阵运算", "线性变换", "行列式的几何意义", "逆矩阵与线性方程组", "特征值与特征向量", "相似对角化", "实对称矩阵", "二次型"].map((t, i) => `<div class="li"><span class="muted" style="width:44px">第 ${i + 1} 章</span><span style="flex:1">${t}</span>${i < 2 ? '<span class="tag ok">已读</span>' : i === 2 ? '<span class="tag warn">在读</span>' : i < 5 ? '<span class="tag">已生成</span>' : '<span class="tag line">未生成</span>'}</div>`).join("")}</div><div class="mfoot"><button class="btn ghost" data-a="close">关闭</button><button class="btn" data-a="go" data-p="book-read">打开第 3 章</button></div>`, true),

  /* 新建流程 */
  "bk-new": () => { BK.step = 1; BK.plan = null; BK.intent = ""; BK.depth = 1; PAGES.books.modal(); },
  "bk-ex": (b) => { BK.intent = b.textContent; document.getElementById("bk-intent").value = BK.intent; document.getElementById("bk-go2").classList.remove("dis"); },
  "bk-depth": (b) => { BK.depth = +b.dataset.i; document.querySelectorAll("#bk-depth .opt").forEach((x) => x.classList.toggle("on", x === b)); },
  "bk-plan": () => {
    if (!(BK.intent || "").trim()) { toast("先写下你的学习意图", false); return; }
    BK.step = 2; BK.plan = null;
    PAGES.books.modal();
    const rows = () => document.querySelectorAll("#bk-gen .s");
    [0, 1, 2].forEach((i) => {
      BK.timers.push(setTimeout(() => { const r = rows()[i]; if (r) r.querySelector(".chk").outerHTML = '<span class="spin"></span>'; }, i * 800));
      BK.timers.push(setTimeout(() => { const r = rows()[i]; if (r) { r.classList.add("done"); r.querySelector(".spin").outerHTML = `<span class="chk ok">${ic("check", 11, 2.6)}</span>`; } }, i * 800 + 760));
    });
    BK.timers.push(setTimeout(() => {
      if (BK.step !== 2) return;
      BK.plan = { title: "线性代数：特征值与二次型的几何直觉", scope: "从“矩阵是线性变换”讲起，到特征值、相似对角化、二次型和正定性；每章配几何示意和考研真题改编题。", n: 7, kbs: ["线性代数 · 同济六版", "考研数学真题 2010–2024"] };
      PAGES.books.modal();
    }, 2500));
  },
  "bk-cancelgen": () => { BK.timers.forEach(clearTimeout); BK.timers = []; BK.step = 1; PAGES.books.modal(); toast("已取消生成方案"); },
  "bk-back": () => { BK.step = 1; BK.plan = null; PAGES.books.modal(); },
  "bk-replan": () => { BK.plan = null; HANDLERS["bk-plan"](); },
  "bk-unkb": (b) => b.closest(".ctxchip").remove(),
  "bk-confirm": (b) => {
    const t = document.getElementById("bk-ptitle").value.trim() || BK.plan.title;
    b.classList.add("dis");
    b.innerHTML = '<span class="spin" style="border-color:var(--sub);border-top-color:var(--card)"></span>正在生成主线…';
    setTimeout(() => {
      closeModal();
      BK.view = "spine"; BK.spineTitle = t; BK.step = 3;
      BK.chapters = BK_DEMO_CH.map((c) => ({ t: c[0], g: c[1], ty: [...c[2]], st: "todo" }));
      BK_BOOKS.unshift({ k: "linear", n: t, meta: "7 章 · 主线已确认", st: ["", "还没生成章节"], pub: false, act: "draft", pct: 0 });
      PAGES.books.draw();
      toast("主线已生成，可以调整后再生成正文");
    }, 1300);
  },
  "bk-draft": () => {
    BK.view = "spine"; BK.spineTitle = "概率论入门：从掷骰子开始"; BK.plan = null;
    BK.chapters = BK_DRAFT_CH.map((c) => ({ t: c[0], g: c[1], ty: [...c[2]], st: "todo" }));
    PAGES.books.draw();
  },
  "bk-lib": () => {
    if (BK.running) { confirmBox("返回书库？", "章节会在后台继续生成，完成后书库里能看到。", "返回书库", () => { BK.view = "lib"; PAGES.books.draw(); }, false); return; }
    BK.view = "lib"; PAGES.books.draw();
  },
  "bk-ty": (b) => {
    const c = BK.chapters[+b.dataset.i];
    const t = b.textContent;
    if (c.ty.includes(t)) { if (c.ty.length === 1) { toast("每章至少保留一种内容类型", false); return; } c.ty = c.ty.filter((x) => x !== t); } else c.ty.push(t);
    b.classList.toggle("on");
  },
  "bk-up": (b) => { const i = +b.dataset.i; [BK.chapters[i - 1], BK.chapters[i]] = [BK.chapters[i], BK.chapters[i - 1]]; PAGES.books.redrawSpine(); },
  "bk-down": (b) => { const i = +b.dataset.i; [BK.chapters[i + 1], BK.chapters[i]] = [BK.chapters[i], BK.chapters[i + 1]]; PAGES.books.redrawSpine(); },
  "bk-delch": (b) => {
    const i = +b.dataset.i;
    confirmBox(`删除第 ${i + 1} 章「${BK.chapters[i].t}」？`, "只是从主线里去掉，之后可以再添加。", "删除章节", () => { BK.chapters.splice(i, 1); PAGES.books.redrawSpine(); toast("已删除章节"); });
  },
  "bk-addch": () => {
    BK.chapters.push({ t: "新章节", g: "", ty: ["讲解"], st: "todo" });
    PAGES.books.redrawSpine();
    const el = document.querySelector(`#bk-ch-${BK.chapters.length - 1} .ti`);
    el.focus(); el.select();
  },
  "bk-genall": () => bkGen(BK.chapters.map((c, i) => (c.st === "todo" ? i : -1)).filter((i) => i >= 0)),
  "bk-genone": () => bkGen([0]),
  "bk-stop": () => { BK.stop = true; },
});

document.addEventListener("input", (e) => {
  if (e.target.id === "bk-intent") {
    BK.intent = e.target.value;
    document.getElementById("bk-go2").classList.toggle("dis", !BK.intent.trim());
  }
  if (e.target.id === "bk-q") { BK.q = e.target.value.trim(); PAGES.books.grid(); }
  if (e.target.classList.contains("ti") && e.target.dataset.i) BK.chapters[+e.target.dataset.i].t = e.target.value;
});
document.addEventListener("click", (e) => {
  if (BK.menu >= 0 && !e.target.closest(".bk-menu") && !e.target.closest(".bk-dots")) { BK.menu = -1; PAGES.books.grid(); }
});
