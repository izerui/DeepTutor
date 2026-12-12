"use strict";
/* ===== 笔记：块式笔记（页面树 ＋ 块编辑器 ＋ AI 助手 Dito）与收藏夹 ===== */
const NT = { view: "page", nb: 0, rec: 0, recFilter: "全部", dito: "ask", q: "", cur: null, html: "", card: 0, flip: false, cardsDone: [], genN: 0 };

Object.assign(P, {
  drag: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  comment: '<path d="M4 5h16v11h-8l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  sigma: '<path d="M17 5H7l6 7-6 7h10"/>',
  checkbox: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
  heading: '<path d="M6 4v16M18 4v16M6 12h12"/>',
  page: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>',
  word: '<path d="M6 3h9l4 4v14H6z"/><path d="M8.5 11l1.5 6 2-5 2 5 1.5-6"/>',
});

const NT_PAGES = [
  { id: "p-plan", t: "12 月复习计划", pin: true, parent: null },
  { id: "p-calc", t: "高等数学", parent: null, open: true },
  { id: "p-c1", t: "第 1 章 函数与极限", parent: "p-calc" },
  { id: "p-c2", t: "第 2 章 导数", parent: "p-calc", pin: true, open: true },
  { id: "p-c24", t: "2.4 参数方程求导", parent: "p-c2" },
  { id: "p-c3", t: "第 3 章 微分中值定理", parent: "p-calc" },
  { id: "p-lin", t: "线性代数", parent: null },
  { id: "p-l1", t: "行列式的计算", parent: "p-lin" },
  { id: "p-eng", t: "考研英语", parent: null },
  { id: "p-e1", t: "长难句积累", parent: "p-eng" },
  { id: "p-wrong", t: "错题复盘：求导法则", parent: null },
];

const NT_NBS = [
  { n: "高数聊天精选", d: "聊天里讲得好的段落，按章节归档", recs: [
    { t: "隐函数求导为什么要乘 y′", s: "链式法则：y 是 x 的函数", src: "聊天", from: "隐函数求导，dy/dx 怎么出来的", at: "11 月 28 日", body: "对方程两边同时对 x 求导时，y 是 x 的函数，所以含 y 的项要用链式法则，每次都要乘上 y′。比如 e<sup>y</sup> 对 x 求导得 e<sup>y</sup>·y′，而不是 e<sup>y</sup>。" },
    { t: "洛必达法则的三个前提", s: "0/0 或 ∞/∞、导数比的极限存在、去心邻域可导", src: "聊天", from: "洛必达什么时候不能用", at: "11 月 25 日", body: "用洛必达之前先检查：① 是 0/0 或 ∞/∞ 型；② 分子分母在去心邻域内可导，分母导数不为 0；③ 导数之比的极限存在（或为无穷）。第 ③ 条不满足时不能说原极限不存在，只能说洛必达失效。" },
    { t: "两个重要极限的变形", s: "(1 + 2x)^(1/x) 怎么凑", src: "练习", from: "今日复习 · 两个重要极限", at: "11 月 26 日", body: "(1 + 2x)<sup>1/x</sup> = [(1 + 2x)<sup>1/(2x)</sup>]<sup>2</sup>，x → 0 时括号里趋于 e，所以极限是 e<sup>2</sup>。关键是把指数凑成底数里那一项的倒数。" },
    { t: "f(x) = |x| 在 0 处不可导", s: "左右导数不相等", src: "阅读", from: "同济七版（上册）p.83", at: "11 月 22 日", body: "f(x) = |x| 在 x = 0 处的左导数为 −1，右导数为 1，二者不相等，所以不可导；但 f 在 0 处连续。这说明连续是可导的必要条件而非充分条件。" },
  ] },
  { n: "英语长难句", d: "阅读里拆过的长难句", recs: [
    { t: "calling… 作主语的动名词短语", s: "先找谓语动词", src: "聊天", from: "Unit 3 长难句拆解", at: "11 月 27 日", body: "句首的 calling plants “intelligent” 是动名词短语作主语，真正的谓语是后面的 remains。拆句时先找谓语，再回头确定主语边界。" },
  ] },
  { n: "阅读摘录", d: "沉浸阅读里保存的引用", recs: [] },
];
NT_NBS[0].count = 18; NT_NBS[1].count = 9; NT_NBS[2].count = 0;

const NT_CARDS = [
  { q: "导数 f′(x<sub>0</sub>) 的定义式是什么？", a: "f′(x<sub>0</sub>) = lim<sub>Δx→0</sub> [f(x<sub>0</sub> + Δx) − f(x<sub>0</sub>)] / Δx，极限存在才可导。" },
  { q: "可导与连续是什么关系？", a: "可导一定连续，连续不一定可导。反例：f(x) = |x| 在 x = 0 处。" },
  { q: "隐函数求导时，e<sup>y</sup> 对 x 的导数是多少？", a: "e<sup>y</sup>·y′。y 是 x 的函数，要用链式法则乘上 y′。" },
];

const NT_SLASH = [
  ["heading", "标题", "大号节标题", "h"],
  ["text", "段落", "普通文字", "p"],
  ["sigma", "公式", "LaTeX 公式块", "eq"],
  ["checkbox", "待办", "可以勾选的事项", "todo"],
  ["quote", "引用", "摘一段原文", "quote"],
  ["bookmark", "插入收藏", "从收藏夹挑一条", "fav"],
  ["cards", "闪卡", "一问一答，可导出到 Anki", "card"],
  ["page", "子页面", "在这一页下面新建页面", "sub"],
  ["sparkle", "让 Dito 写", "在这一行下方生成", "dito"],
];

function ntEq() {
  return `<span class="nt-eq">f′(x<sub>0</sub>) = <span class="nt-lim">lim<small>Δx→0</small></span> <span class="frac"><span>f(x<sub>0</sub> + Δx) − f(x<sub>0</sub>)</span><span>Δx</span></span></span>`;
}

function ntBlk(type, inner, extra = "") {
  const ed = ["p", "h2", "todo", "quote"].includes(type) ? ' contenteditable="true"' : "";
  return `<div class="nt-blk nt-${type}${extra}" data-t="${type}"><div class="nt-gut"><button class="nt-gb" data-a="nt-plus" title="在下方插入" aria-label="在下方插入">${ic("plus", 14)}</button><span class="nt-gb nt-hd" draggable="true" title="拖动调整顺序">${ic("drag", 14)}</span></div><div class="nt-bc"${ed}>${inner}</div></div>`;
}
function ntTodo(t, done) {
  return ntBlk("todo", `<span class="nt-cb ${done ? "on" : ""}" contenteditable="false" data-a="nt-todo">${done ? ic("check", 12, 2.6) : ""}</span><span class="nt-tt">${t}</span>`, done ? " done" : "");
}
function ntFav(r) {
  return ntBlk("fav", `<div class="nt-favh">${ic("bookmark", 14)}<span>来自${r.src}的收藏</span><span class="tag line" style="margin-left:auto">正文只读</span></div><div class="nt-favb">${r.body}</div><button class="nt-src" data-a="${r.src === "聊天" ? "go" : r.src === "阅读" ? "go" : "go"}" data-p="${r.src === "聊天" ? "chat" : r.src === "阅读" ? "read" : "practice"}">${ic("link", 13)}${r.src === "聊天" ? "聊天《" + r.from + "》" : r.from} · ${r.at}</button>`);
}

function ntDoc() {
  const fav = NT_NBS[0].recs[0];
  return [
    `<h1 class="nt-title" contenteditable="true">第 2 章 导数</h1>`,
    `<div class="nt-meta">${av("calc", 20)}高等数学 · 今天 10:42 编辑 · 3 张闪卡 · <span class="nt-saved">${ic("check", 12, 2.4)}已保存</span></div>`,
    ntBlk("h2", "2.1 导数的定义"),
    ntBlk("p", "函数 y = f(x) 在点 x<sub>0</sub> 处的导数，是函数增量与自变量增量之比在 Δx → 0 时的极限："),
    ntBlk("eq", `<div class="nt-eqbox">${ntEq()}<span class="nt-eqtag">公式</span></div>`),
    ntBlk("quote", "可导一定连续，连续不一定可导。<span class=\"nt-cite\" contenteditable=\"false\">同济七版（上册）p.83</span>"),
    ntBlk("p", `例：<span class="nt-cmt" data-a="nt-comments">f(x) = |x| 在 x = 0 处连续但不可导</span>，左导数为 −1，右导数为 1。<span class="nt-cmtn" contenteditable="false" data-a="nt-comments">${ic("comment", 12)}2</span>`),
    ntBlk("h2", "2.3 隐函数求导"),
    ntFav(fav),
    ntBlk("card", `<div class="nt-cardq"><span class="tag">闪卡</span><span>隐函数求导时，e<sup>y</sup> 对 x 的导数是多少？</span></div><div class="nt-carda muted">答：e<sup>y</sup>·y′，y 是 x 的函数，要乘上 y′。</div>`),
    ntTodo("整理 3 道“漏乘 y′”的错题", true),
    ntTodo("做同济习题 2-4 第 3、5 题", false),
    ntTodo("周五前把参数方程求导补进这一章", false),
    ntBlk("sub", `<button class="nt-subl" data-a="nt-open" data-id="p-c24">${ic("page", 15)}2.4 参数方程求导</button>`),
    ntBlk("p", "", " nt-empty"),
  ].join("");
}

PAGES.notes = {
  render(el) {
    this.css();
    el.innerHTML = `${topnav("notes")}
    <div class="bwrap nt-wrap">
      <aside class="nt-tree" id="nt-tree"></aside>
      <main class="nt-center" id="nt-center"></main>
      <aside class="nt-right" id="nt-right"></aside>
    </div>`;
    NT.html = ntDoc();
    this.tree();
    this.center();
    this.right();
  },

  tree() {
    const box = document.getElementById("nt-tree");
    const q = NT.q.trim();
    const match = (p) => !q || p.t.includes(q);
    const kids = (id) => NT_PAGES.filter((p) => p.parent === id);
    const hasMatch = (p) => match(p) || kids(p.id).some(hasMatch);
    const row = (p, d) => {
      if (!hasMatch(p)) return "";
      const ks = kids(p.id);
      const open = p.open || !!q;
      const on = NT.view !== "nb" && p.id === "p-c2";
      return `<div class="nt-node ${on ? "on" : ""} ${p.fresh ? "rise nt-freshrow" : ""}" style="padding-left:${8 + d * 16}px">
        <button class="nt-tw ${ks.length ? "" : "nil"} ${open ? "open" : ""}" data-a="nt-tw" data-id="${p.id}" aria-label="展开">${ks.length ? ic("chev", 13) : ""}</button>
        <button class="nt-nt" data-a="nt-open" data-id="${p.id}">${ic("page", 15)}<span>${p.t}</span></button>
        <button class="nt-more" data-a="nt-menu" data-id="${p.id}" aria-label="更多">${ic("dots", 15)}</button>
      </div>${open ? ks.map((k) => row(k, d + 1)).join("") : ""}`;
    };
    const pinned = NT_PAGES.filter((p) => p.pin && match(p));
    const roots = NT_PAGES.filter((p) => !p.parent).map((p) => row(p, 0)).join("");
    box.innerHTML = `<div class="nt-search"><span class="hm-sic">${ic("search", 15)}</span><input class="inp" id="nt-q" placeholder="搜索页面" value="${NT.q}"></div>
      <div class="row" style="gap:6px;padding:0 12px 6px"><button class="btn sm" style="flex:1" data-a="nt-newpage">${ic("plus", 14)}新建页面</button><button class="btn sm ghost" style="flex:1" data-a="nt-import">${ic("word", 14)}导入 Word</button></div>
      <div class="nt-scroll">
        ${pinned.length ? `<div class="nt-g">${ic("pin", 13)}置顶</div>${pinned.map((p) => `<div class="nt-node ${NT.view !== "nb" && p.id === "p-c2" ? "on" : ""}" style="padding-left:8px"><span class="nt-tw nil"></span><button class="nt-nt" data-a="nt-open" data-id="${p.id}">${ic("page", 15)}<span>${p.t}</span></button><button class="nt-more" data-a="nt-menu" data-id="${p.id}" aria-label="更多">${ic("dots", 15)}</button></div>`).join("")}` : ""}
        <div class="nt-g">页面</div>
        ${roots || `<div class="nt-none">没有匹配“${q}”的页面<br><button class="link" data-a="nt-clearq">清空搜索</button></div>`}
        <div class="nt-g nt-gfav"><span>${ic("bookmark", 13)}收藏夹</span><button class="ibtn" style="height:26px;margin-left:auto" data-a="nt-newnb">${ic("plus", 13)}新建</button></div>
        ${NT_NBS.map((n, i) => `<button class="nt-nb ${NT.view === "nb" && NT.nb === i ? "on" : ""}" data-a="nt-nb" data-i="${i}">${ic("folder", 15)}<span class="t">${n.n}</span><span class="muted small">${n.count} 条记录</span></button>`).join("")}
      </div>`;
    const inp = document.getElementById("nt-q");
    inp.addEventListener("input", () => { NT.q = inp.value; const pos = inp.selectionStart; PAGES.notes.tree(); const ni = document.getElementById("nt-q"); ni.focus(); ni.setSelectionRange(pos, pos); });
  },

  saveDoc() {
    const d = document.getElementById("nt-doc");
    if (d) NT.html = d.innerHTML;
    const m = document.getElementById("nt-dmsgs");
    if (m) NT.dhtml = m.innerHTML;
  },

  center() {
    const box = document.getElementById("nt-center");
    if (NT.view === "nb") return this.nbView(box);
    if (NT.view === "cards") return this.cardsView(box);
    box.innerHTML = `<div class="nt-bar">
        <div class="nt-crumb"><button data-a="nt-open" data-id="p-calc">高等数学</button>${ic("chev", 13)}<b>第 2 章 导数</b></div>
        <button class="ibtn" data-a="nt-backlinks">${ic("link", 15)}反向链接 3</button>
        <button class="ibtn" data-a="nt-comments">${ic("comment", 15)}批注讨论 2</button>
        <button class="ibtn" data-a="nt-review">${ic("cards", 15)}闪卡复习</button>
        <div style="position:relative"><button class="btn sm ghost" data-a="nt-export">${ic("download", 14)}导出${ic("down", 13)}</button><div class="nt-menu nt-exp" id="nt-exp" hidden>
          <button data-a="nt-doexp" data-f="Markdown">${ic("file", 15)}<span><b>Markdown</b><br><span class="muted small">第2章导数.md，公式保留 LaTeX</span></span></button>
          <button data-a="nt-doexp" data-f="Word">${ic("word", 15)}<span><b>Word</b><br><span class="muted small">第2章导数.docx</span></span></button>
          <button data-a="nt-doexp" data-f="闪卡（Anki）">${ic("cards", 15)}<span><b>闪卡（Anki）</b><br><span class="muted small">本页 3 张闪卡，.apkg</span></span></button>
        </div></div>
      </div>
      <div class="nt-scrollc" id="nt-scrollc"><article class="nt-doc" id="nt-doc">${NT.html}</article></div>
      <div class="nt-slash" id="nt-slash" hidden></div>`;
    this.bindDoc();
  },

  bindDoc() {
    const doc = document.getElementById("nt-doc");
    doc.addEventListener("focusin", (e) => { const b = e.target.closest(".nt-blk"); if (b) this.setCur(b); });
    doc.addEventListener("click", (e) => { const b = e.target.closest(".nt-blk"); if (b) this.setCur(b); });
    doc.addEventListener("input", (e) => {
      const b = e.target.closest(".nt-blk");
      if (!b) return;
      b.classList.toggle("nt-empty", !b.querySelector(".nt-bc").textContent.trim());
      const t = b.querySelector(".nt-bc").textContent;
      if (t.endsWith("/")) this.slash(b, true); else this.slash(null);
      const s = doc.querySelector(".nt-saved");
      if (s) { s.innerHTML = '<span class="spin" style="width:10px;height:10px;border-width:1.5px"></span>保存中'; clearTimeout(NT.st); NT.st = setTimeout(() => { s.innerHTML = `${ic("check", 12, 2.4)}已保存`; }, 700); }
    });
    doc.addEventListener("keydown", (e) => {
      const m = document.getElementById("nt-slash");
      if (!m.hidden) {
        const its = [...m.querySelectorAll(".nt-si")];
        let k = its.findIndex((x) => x.classList.contains("on"));
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); k = (k + (e.key === "ArrowDown" ? 1 : its.length - 1)) % its.length; its.forEach((x, i) => x.classList.toggle("on", i === k)); return; }
        if (e.key === "Enter") { e.preventDefault(); this.insert(its[k].dataset.k, true); return; }
        if (e.key === "Escape") { this.slash(null); return; }
      }
      if (e.key === "Enter" && !e.shiftKey) {
        const b = e.target.closest(".nt-blk");
        if (b && ["p", "todo"].includes(b.dataset.t)) {
          e.preventDefault();
          b.insertAdjacentHTML("afterend", b.dataset.t === "todo" ? ntTodo("", false) : ntBlk("p", "", " nt-empty"));
          const n = b.nextElementSibling;
          n.querySelector(b.dataset.t === "todo" ? ".nt-tt" : ".nt-bc").focus();
          if (b.dataset.t === "todo") n.querySelector(".nt-bc").focus();
          this.setCur(n);
        }
      }
    });
    let dragEl = null;
    doc.addEventListener("dragstart", (e) => { const h = e.target.closest(".nt-hd"); if (!h) return; dragEl = h.closest(".nt-blk"); dragEl.classList.add("nt-dragging"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); });
    doc.addEventListener("dragover", (e) => {
      if (!dragEl) return;
      e.preventDefault();
      const t = e.target.closest(".nt-blk");
      doc.querySelectorAll(".nt-dropline").forEach((x) => x.classList.remove("nt-dropline"));
      if (t && t !== dragEl) t.classList.add("nt-dropline");
    });
    doc.addEventListener("drop", (e) => {
      if (!dragEl) return;
      e.preventDefault();
      const t = e.target.closest(".nt-blk");
      if (t && t !== dragEl) { t.after(dragEl); toast("已移动块"); }
    });
    doc.addEventListener("dragend", () => { if (dragEl) dragEl.classList.remove("nt-dragging"); dragEl = null; doc.querySelectorAll(".nt-dropline").forEach((x) => x.classList.remove("nt-dropline")); });
    const fav = doc.querySelector(".nt-fav");
    this.setCur(NT.curIdx != null ? doc.querySelectorAll(".nt-blk")[NT.curIdx] || fav : fav);
  },

  setCur(b) {
    if (!b) return;
    document.querySelectorAll("#nt-doc .nt-blk.cur").forEach((x) => x.classList.remove("cur"));
    b.classList.add("cur");
    NT.cur = b;
    NT.curIdx = [...document.querySelectorAll("#nt-doc .nt-blk")].indexOf(b);
    const lab = document.getElementById("nt-curlab");
    if (lab) lab.textContent = this.curName();
  },
  curName() {
    const b = NT.cur;
    if (!b || !b.isConnected) return "页面末尾";
    const t = b.querySelector(".nt-bc").textContent.replace(/\s+/g, " ").trim();
    const name = b.querySelector(".nt-dtag") ? "Dito 生成的段落" : { fav: "收藏块", eq: "公式块", card: "闪卡", sub: "子页面链接" }[b.dataset.t];
    return name ? `“${name}”` : t ? `“${t.slice(0, 12)}${t.length > 12 ? "…" : ""}”` : "空白行";
  },

  slash(b, typed) {
    const m = document.getElementById("nt-slash");
    if (!b) { m.hidden = true; return; }
    NT.slashBlk = b; NT.slashTyped = typed;
    const wrap = document.getElementById("nt-center").getBoundingClientRect();
    const r = b.getBoundingClientRect();
    m.style.left = (r.left - wrap.left + 40) + "px";
    const below = r.bottom - wrap.top + 4;
    m.style.top = (below + 400 > wrap.height ? Math.max(60, r.top - wrap.top - 404) : below) + "px";
    m.innerHTML = `<div class="nt-slh">插入块${typed ? "<span class=\"muted small\">↑↓ 选择 · 回车插入 · Esc 关闭</span>" : ""}</div>${NT_SLASH.map((s, i) => `<button class="nt-si ${i ? "" : "on"}" data-a="nt-ins" data-k="${s[3]}"><span class="nt-sic">${ic(s[0], 16)}</span><span><b>${s[1]}</b><br><span class="muted small">${s[2]}</span></span></button>`).join("")}`;
    m.hidden = false;
  },

  insert(k) {
    const b = NT.slashBlk;
    this.slash(null);
    if (!b) return;
    if (NT.slashTyped) {
      const bc = b.querySelector(".nt-bc");
      bc.innerHTML = bc.innerHTML.replace(/\/$/, "");
    }
    const empty = b.dataset.t === "p" && !b.querySelector(".nt-bc").textContent.trim();
    let html = "";
    if (k === "h") html = ntBlk("h2", "新小节");
    else if (k === "p") html = ntBlk("p", "", " nt-empty");
    else if (k === "eq") html = ntBlk("eq", `<div class="nt-eqbox"><span class="nt-eq">(uv)′ = u′v + uv′</span><span class="nt-eqtag">公式</span></div>`);
    else if (k === "todo") html = ntTodo("新的待办", false);
    else if (k === "quote") html = ntBlk("quote", "在这里摘一段原文");
    else if (k === "card") html = ntBlk("card", `<div class="nt-cardq"><span class="tag">闪卡</span><span contenteditable="true">写下问题</span></div><div class="nt-carda muted" contenteditable="true">答：写下答案</div>`);
    else if (k === "sub") { this.addSub("新的子页面"); html = ntBlk("sub", `<button class="nt-subl" data-a="toast" data-m="原型：打开子页面">${ic("page", 15)}新的子页面</button>`); }
    else if (k === "fav") { this.favPicker(b); return; }
    else if (k === "dito") { NT.cur = b; this.setCur(b); NT.dito = "ask"; this.right(); const t = document.getElementById("nt-dq"); t.value = "在这一行下方补一段：隐函数求导的三步口诀"; t.focus(); toast("在右侧问 Dito，生成的内容会先给你审核"); return; }
    if (empty && k !== "p") { b.insertAdjacentHTML("afterend", html); const n = b.nextElementSibling; b.remove(); n.classList.add("nt-new"); this.setCur(n); }
    else { b.insertAdjacentHTML("afterend", html); const n = b.nextElementSibling; n.classList.add("nt-new"); this.setCur(n); const e = n.querySelector("[contenteditable=true]"); if (e) e.focus(); }
  },

  favPicker(b) {
    NT.slashBlk = b;
    const recs = NT_NBS.flatMap((n, ni) => n.recs.map((r, ri) => ({ r, ni, ri, nb: n.n })));
    openModal(`<h3>插入收藏</h3><p class="muted">收藏是原始资料，插进来后正文保持只读，并带上来源链接。</p>
      <div class="lst">${recs.map((x) => `<button class="li nt-pick" data-a="nt-favins" data-n="${x.ni}" data-r="${x.ri}"><span class="tag">${x.r.src}</span><span style="flex:1;text-align:left"><b style="font-weight:600">${x.r.t}</b><br><span class="muted small">${x.nb} · ${x.r.at}</span></span>${ic("plus", 15)}</button>`).join("")}</div>
      <div class="mfoot"><button class="btn ghost" data-a="close">取消</button></div>`);
  },

  addSub(name) {
    const id = "p-new" + Date.now();
    NT_PAGES.splice(NT_PAGES.findIndex((p) => p.id === "p-c24") + 1, 0, { id, t: name, parent: "p-c2", fresh: true });
    this.tree();
    NT_PAGES.find((p) => p.id === id).fresh = false;
  },

  nbView(box) {
    const nb = NT_NBS[NT.nb];
    const recs = nb.recs.filter((r) => NT.recFilter === "全部" || r.src === NT.recFilter);
    box.innerHTML = `<div class="nt-bar"><div class="nt-crumb"><span class="muted">收藏夹</span>${ic("chev", 13)}<b>${nb.n}</b></div>
        <button class="btn sm ghost" data-a="nt-nbexp" ${nb.recs.length ? "" : "disabled"}>${ic("download", 14)}导出 Markdown</button>
        <button class="btn sm danger" data-a="nt-nbdel">${ic("trash", 14)}删除</button></div>
      <div class="nt-scrollc"><div class="nt-nbw">
        <h1 class="nt-nbt">${nb.n}</h1>
        <div class="muted">${nb.d || "没有描述"} · ${nb.count} 条记录</div>
        <div class="banner info" style="margin:16px 0 14px">${ic("lock", 16)}<span>收藏是原始资料的归档：<b>正文只读</b>，标题和摘要可以改。想加工它，就“添加到笔记”。</span></div>
        <div class="row" style="margin-bottom:12px"><div class="seg">${["全部", "聊天", "阅读", "练习"].map((f) => `<button class="${f === NT.recFilter ? "on" : ""}" data-a="nt-recf" data-f="${f}">${f}</button>`).join("")}</div><span class="muted small" style="margin-left:auto">${nb.count > nb.recs.length ? `显示最近 ${nb.recs.length} 条，共 ${nb.count} 条` : ""}</span></div>
        ${recs.length ? recs.map((r) => { const ri = nb.recs.indexOf(r); return `<button class="nt-rec ${ri === NT.rec ? "on" : ""}" data-a="nt-rec" data-i="${ri}"><div class="row" style="gap:8px"><span class="tag">${r.src}</span><b>${r.t}</b><span class="muted small" style="margin-left:auto">${r.at}</span></div><div class="muted" style="margin-top:4px">${r.s}</div></button>`; }).join("")
          : `<div class="nt-emptybox">${ic("bookmark", 26)}<div style="font-weight:600;margin-top:8px">${nb.recs.length ? "这个筛选下没有记录" : "还没有收藏"}</div><div class="muted">${nb.recs.length ? "换个来源看看。" : "在聊天、阅读或练习里点“收藏”，就会存到这里。"}</div>${nb.recs.length ? "" : '<button class="btn sm ghost" style="margin-top:12px" data-a="go" data-p="chat">去聊天</button>'}</div>`}
      </div></div>`;
  },

  cardsView(box) {
    const n = NT_CARDS.length;
    if (NT.card >= n) {
      const ok = NT.cardsDone.filter((x) => x === "ok").length;
      box.innerHTML = `<div class="nt-bar"><div class="nt-crumb"><b>闪卡复习 · 第 2 章 导数</b></div><button class="btn sm ghost" data-a="nt-exitcards">退出复习</button></div>
        <div class="nt-cardw"><div class="card nt-flash done"><div class="serif" style="font-size:28px">这一轮复习完了</div><div class="muted" style="margin:8px 0 18px">${n} 张里记住了 ${ok} 张，${n - ok} 张标了“再练”，会在明天再出。</div>
        <div class="row" style="justify-content:center"><button class="btn ghost" data-a="nt-review">再来一轮</button><button class="btn" data-a="nt-anki">${ic("download", 15)}全部导出到 Anki</button></div></div></div>`;
      return;
    }
    const c = NT_CARDS[NT.card];
    box.innerHTML = `<div class="nt-bar"><div class="nt-crumb"><b>闪卡复习 · 第 2 章 导数</b><span class="muted small" style="margin-left:8px">第 ${NT.card + 1} / ${n} 张</span></div>
        <div class="prog" style="width:160px"><i style="width:${(NT.card / n) * 100}%"></i></div>
        <button class="btn sm ghost" data-a="nt-anki">${ic("download", 14)}全部导出到 Anki</button><button class="btn sm ghost" data-a="nt-exitcards">退出复习</button></div>
      <div class="nt-cardw"><div class="card nt-flash">
        <div class="muted small">问</div><div class="nt-fq">${c.q}</div>
        ${NT.flip ? `<div class="nt-fa rise"><div class="muted small">答</div><div>${c.a}</div></div>
          <div class="row" style="justify-content:center;margin-top:26px"><button class="btn ghost" data-a="nt-grade" data-g="again">${ic("refresh", 15)}再练</button><button class="btn" data-a="nt-grade" data-g="ok">${ic("check", 15)}记住了</button></div>`
        : `<div class="row" style="justify-content:center;margin-top:34px"><button class="btn" data-a="nt-flip">显示答案</button></div>`}
      </div><div class="muted small" style="text-align:center;margin-top:14px">闪卡来自本页的“闪卡”块和 Dito 生成后你接受的卡片</div></div>`;
  },

  right() {
    const box = document.getElementById("nt-right");
    if (NT.view === "nb") {
      const nb = NT_NBS[NT.nb];
      const r = nb.recs[NT.rec];
      if (!r) { box.innerHTML = `<div class="nt-rh"><b>记录详情</b></div><div class="nt-emptybox" style="margin:24px">${ic("bookmark", 22)}<div class="muted" style="margin-top:6px">选一条记录查看</div></div>`; return; }
      box.innerHTML = `<div class="nt-rh"><b>记录详情</b><span class="tag" style="margin-left:auto">${r.src}</span></div>
        <div class="nt-rs">
          <div class="fld"><label>标题（可改）</label><input class="inp" id="nt-rt" value="${r.t}"></div>
          <div class="fld"><label>摘要（可改）</label><textarea class="ta" rows="2" id="nt-rsum">${r.s}</textarea></div>
          <div class="fld"><label class="row" style="gap:6px">正文 ${ic("lock", 13)}只读</label><div class="nt-ro">${r.body}</div></div>
          <button class="nt-src" data-a="go" data-p="${r.src === "聊天" ? "chat" : r.src === "阅读" ? "read" : "practice"}">${ic("link", 13)}来源：${r.from} · ${r.at}</button>
          <div class="row" style="margin-top:18px"><button class="btn sm ghost" data-a="nt-recsave">保存标题和摘要</button><button class="btn sm" data-a="nt-addnote">${ic("plus", 14)}添加到笔记</button></div>
        </div>`;
      return;
    }
    box.innerHTML = `<div class="nt-rh">${av("guide", 30)}<div><b>Dito</b><div class="muted small">笔记里的 AI 助手，写入前先给你审核</div></div></div>
      <div style="padding:10px 14px 0"><div class="seg" style="width:100%"><button style="flex:1" class="${NT.dito === "ask" ? "on" : ""}" data-a="nt-dtab" data-k="ask">问 Dito</button><button style="flex:1" class="${NT.dito === "thread" ? "on" : ""}" data-a="nt-dtab" data-k="thread">本页的对话 3</button></div></div>
      ${NT.dito === "ask" ? `<div class="msgs nt-dmsgs" id="nt-dmsgs">${NT.dhtml || `
        <div class="m-me">在“隐函数求导”下面补一道例题，要有完整步骤。</div>
        <div class="m-bot">${av("guide", 26)}<div class="bd"><div class="who">Dito · 读了本页 15 个块</div><div class="tx">好，按你笔记里“先两边求导、再解 y′”的顺序写了一道，放在收藏块下方。</div>
          ${this.pending(0)}
        </div></div>`}
      </div>
      <div class="nt-dcomp">
        <div class="nt-where">${ic("target", 13)}位置：在 <b id="nt-curlab">${this.curName()}</b> 下方</div>
        <div class="composer" style="margin:6px 0 0"><textarea id="nt-dq" placeholder="问 Dito，比如：把这一节做成 3 张闪卡"></textarea>
          <div class="bar"><button class="ibtn" data-a="nt-gen" data-m="below">${ic("sparkle", 14)}在这一行下方生成</button><button class="ibtn" data-a="nt-gen" data-m="sub">${ic("page", 14)}保存为子页面</button><button class="sendbtn" data-a="nt-gen" data-m="below" aria-label="发送">${ic("up", 16)}</button></div></div>
      </div>` : `<div class="nt-rs">
        <div class="muted small" style="margin-bottom:8px">只和这一页有关的对话，新开对话会带上本页内容</div>
        ${[["补一道隐函数求导例题", "今天 10:40 · 1 条待审核", true], ["检查 2.1 公式有没有写错", "昨天 · 已应用 1 处修改", false], ["把第 2 章做成闪卡", "11 月 27 日 · 接受了 3 张", false]].map((t, i) => `<button class="nt-thr ${i ? "" : "on"}" data-a="nt-dtab" data-k="ask"><b>${t[0]}</b><span class="muted small">${t[1]}</span>${t[2] ? '<span class="tag warn" style="margin-left:auto">待审核</span>' : ""}</button>`).join("")}
        <button class="btn sm ghost" style="margin-top:10px" data-a="nt-dtab" data-k="ask">${ic("plus", 14)}新对话</button>
      </div>`}`;
  },

  pending(i, body) {
    const b = body || `<b>例题</b>　由 x<sup>2</sup> + y<sup>2</sup> = 1 确定 y = y(x)，求 dy/dx。<br>① 两边对 x 求导：2x + 2y·y′ = 0<br>② 解出 y′：y′ = −x / y（y ≠ 0）<br>③ 检查：在 (0, 1) 处 y′ = 0，切线水平，和单位圆一致。`;
    return `<div class="nt-pend" id="nt-pend-${i}"><div class="nt-ph"><span class="tag warn">${ic("clock", 12)}待审核</span><span class="muted small">接受后才会写入页面</span></div>
      <div class="nt-pb">${body ? body : b}</div>
      <div class="nt-pf"><button class="btn sm" data-a="nt-accept" data-i="${i}">${ic("check", 14)}接受</button><button class="btn sm ghost" data-a="nt-modify" data-i="${i}">${ic("edit", 14)}修改</button><button class="btn sm ghost" data-a="nt-ignore" data-i="${i}">忽略</button><button class="ibtn" style="margin-left:auto" data-a="nt-tosub" data-i="${i}">保存为子页面</button></div></div>`;
  },

  css() {
    if (document.getElementById("nt-css")) return;
    const s = document.createElement("style");
    s.id = "nt-css";
    s.textContent = `
.nt-wrap{position:relative}
.nt-tree{width:260px;flex:none;border-right:1px solid var(--line);display:flex;flex-direction:column;min-height:0}
.nt-search{position:relative;padding:14px 12px 8px}.nt-search .hm-sic{left:24px;top:23px}.nt-search .inp{height:36px;padding-left:34px}
.nt-scroll{flex:1;overflow:auto;padding:4px 8px 60px}
.nt-g{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sub);padding:12px 8px 4px}
.nt-gfav{border-top:1px solid var(--line);margin-top:10px;padding-top:12px}
.nt-gfav span{display:flex;align-items:center;gap:6px}
.nt-node{display:flex;align-items:center;gap:2px;border-radius:10px;height:34px;padding-right:4px}
.nt-node:hover{background:var(--hover)}.nt-node.on{background:var(--card);box-shadow:inset 0 0 0 1px var(--line)}
.nt-node.on .nt-nt{font-weight:600}
.nt-freshrow{background:var(--fresh)}
.nt-tw{width:20px;height:20px;display:grid;place-items:center;color:var(--sub);border-radius:5px;flex:none;transition:transform .15s}
.nt-tw.open{transform:rotate(90deg)}.nt-tw.nil{visibility:hidden}
.nt-nt{flex:1;min-width:0;display:flex;align-items:center;gap:7px;height:34px;text-align:left;font-size:14px;color:var(--text)}
.nt-nt svg{color:var(--sub)}.nt-nt span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nt-more{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;color:var(--sub);opacity:0}
.nt-node:hover .nt-more,.nt-node.on .nt-more{opacity:1}.nt-more:hover{background:var(--disabled)}
.nt-none{padding:16px 10px;color:var(--sub);text-align:center;font-size:13.5px;line-height:1.8}
.nt-nb{display:flex;align-items:center;gap:8px;width:100%;height:36px;padding:0 8px;border-radius:10px;text-align:left}
.nt-nb:hover{background:var(--hover)}.nt-nb.on{background:var(--card);box-shadow:inset 0 0 0 1px var(--line);font-weight:600}
.nt-nb .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nt-nb svg{color:var(--sub)}
.nt-center{flex:1;min-width:0;display:flex;flex-direction:column;position:relative;background:var(--card)}
.nt-bar{height:56px;flex:none;display:flex;align-items:center;gap:6px;padding:0 18px 0 24px;border-bottom:1px solid var(--line2)}
.nt-crumb{display:flex;align-items:center;gap:4px;margin-right:auto;color:var(--sub);font-size:13.5px;min-width:0}
.nt-crumb button:hover{color:var(--ink);text-decoration:underline}.nt-crumb b{color:var(--ink);font-weight:600}
.nt-scrollc{flex:1;overflow:auto}
.nt-doc{max-width:760px;margin:0 auto;padding:36px 56px 120px 76px}
.nt-title{font-family:var(--serif);font-size:32px;line-height:1.25;margin:0 0 8px;outline:none}
.nt-meta{display:flex;align-items:center;gap:6px;color:var(--sub);font-size:13px;margin-bottom:22px}
.nt-saved{display:inline-flex;align-items:center;gap:4px;color:var(--ok)}
.nt-blk{position:relative;border-radius:8px;margin:2px 0}
.nt-blk .nt-bc{outline:none;padding:3px 6px;font-size:15px;line-height:1.8;color:var(--ink)}
.nt-blk.cur{background:var(--inset);box-shadow:inset 2px 0 0 #C8C2E8}
.nt-gut{position:absolute;left:-54px;top:4px;display:flex;gap:2px;opacity:0;transition:opacity .12s}
.nt-blk:hover .nt-gut,.nt-blk.cur .nt-gut{opacity:1}
.nt-gb{width:24px;height:26px;border-radius:5px;display:grid;place-items:center;color:var(--sub)}
.nt-gb:hover{background:var(--hover);color:var(--ink)}.nt-hd{cursor:grab}
.nt-dragging{opacity:.4}.nt-dropline{box-shadow:0 3px 0 0 var(--text)}
.nt-h2 .nt-bc{font-family:var(--serif);font-weight:700;font-size:22px;line-height:1.4;padding-top:16px}
.nt-empty .nt-bc:empty::before{content:"输入“/”插入块，或直接写";color:#A29D90}
.nt-empty:not(.cur) .nt-bc:empty::before{content:""}
.nt-eqbox{position:relative;background:var(--inset);border:1px solid var(--line2);border-radius:12px;padding:16px 20px;margin:4px 0;text-align:center}
.nt-eqtag{position:absolute;right:10px;top:8px;font-size:12px;color:var(--sub);font-family:var(--sans)}
.nt-eq{font-family:"Times New Roman",var(--serif);font-size:20px}.nt-eq .nt-lim,.nt-eq .frac{vertical-align:middle;margin:0 6px}
.nt-lim{display:inline-flex;flex-direction:column;align-items:center;line-height:1.1}.nt-lim small{font-size:12px}
.nt-quote .nt-bc{border-left:3px solid var(--warnline);padding-left:16px;font-family:var(--serif);color:var(--text)}
.nt-cite{display:inline-flex;margin-left:8px;font-family:var(--sans);font-size:12px;color:var(--sub);background:var(--hover);border-radius:8px;padding:0 7px;vertical-align:2px}
.nt-cmt{background:#FBEBB0;border-bottom:2px solid var(--warnline);cursor:pointer}
.nt-cmtn{display:inline-flex;align-items:center;gap:3px;margin-left:6px;font-size:12px;color:var(--warnt);background:var(--warnbg);border-radius:8px;padding:0 7px;cursor:pointer;vertical-align:2px}
.nt-fav .nt-bc{border:1px solid #DDD7EF;background:#F8F7FC;border-radius:12px;padding:12px 14px;margin:6px 0}
.nt-favh{display:flex;align-items:center;gap:6px;font-size:12.5px;color:#463E7A;margin-bottom:4px}
.nt-favb{font-size:15px;line-height:1.8}
.nt-src{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:var(--text);margin-top:6px;text-decoration:underline;text-decoration-color:var(--strong);text-underline-offset:3px}
.nt-src:hover{color:var(--ink)}
.nt-card .nt-bc{border:1px dashed var(--strong);border-radius:12px;padding:10px 14px;margin:6px 0}
.nt-cardq{display:flex;align-items:center;gap:8px;font-weight:600}
.nt-carda{margin-top:4px;font-size:14px}
.nt-todo .nt-bc{display:flex;align-items:flex-start;gap:10px}
.nt-cb{width:18px;height:18px;border-radius:5px;border:1.5px solid var(--strong);flex:none;margin-top:6px;display:grid;place-items:center;cursor:pointer;color:var(--contrast)}
.nt-cb.on{background:var(--ok);border-color:var(--ok)}
.nt-tt{flex:1;outline:none}.nt-todo.done .nt-tt{color:var(--sub);text-decoration:line-through}
.nt-subl{display:inline-flex;align-items:center;gap:8px;padding:4px 8px;border-radius:8px;text-decoration:underline;text-decoration-color:var(--strong);text-underline-offset:4px;font-size:15px}
.nt-subl:hover{background:var(--hover)}
.nt-new,.nt-fresh{animation:flash 1.6s ease-out;background:var(--fresh)}
.nt-fresh .nt-bc{box-shadow:inset 0 0 0 1px var(--warnline);border-radius:8px}
.nt-dtag{display:inline-flex;align-items:center;gap:4px;font-size:12px;color:#463E7A;margin-bottom:2px}
.nt-slash{position:absolute;z-index:30;width:290px;max-height:400px;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:0 14px 40px rgba(40,35,25,.14);padding:6px}
.nt-slh{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--sub);padding:6px 10px}
.nt-si{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:6px 8px;border-radius:8px;line-height:1.35}
.nt-si b{font-weight:600;font-size:14px}.nt-si:hover,.nt-si.on{background:var(--inset)}
.nt-sic{width:32px;height:32px;border-radius:8px;border:1px solid var(--line);display:grid;place-items:center;background:var(--card);flex:none}
.nt-menu{position:absolute;z-index:30;background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:0 14px 40px rgba(40,35,25,.14);padding:6px;min-width:200px}
.nt-menu button{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;padding:8px 10px;border-radius:8px;font-size:14px;line-height:1.4}
.nt-menu button:hover{background:var(--inset)}.nt-menu svg{margin-top:2px;color:var(--text)}
.nt-menu b{font-weight:600}.nt-menu .dg{color:var(--bad)}.nt-menu .dg svg{color:var(--bad)}
.nt-menu hr{border:0;border-top:1px solid var(--line2);margin:4px 0}
.nt-exp{right:0;top:38px;width:270px}
.nt-right{width:372px;flex:none;border-left:1px solid var(--line);display:flex;flex-direction:column;background:var(--inset);min-height:0}
.nt-rh{display:flex;align-items:center;gap:10px;padding:13px 16px;border-bottom:1px solid var(--line);min-height:57px}
.nt-dmsgs{padding:14px 14px 8px}
.nt-dcomp{padding:6px 12px 12px;border-top:1px solid var(--line)}
.nt-dcomp .composer textarea{height:40px}
.nt-dcomp .composer .bar{gap:2px}.nt-dcomp .ibtn{padding:0 7px;font-size:12.5px}
.nt-where{display:flex;align-items:center;gap:5px;font-size:12.5px;color:var(--sub);padding:2px 4px}
.nt-where b{color:var(--ink);font-weight:600;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nt-pend{background:var(--card);border:1px solid var(--warnline);border-radius:14px;margin-top:8px;overflow:hidden}
.nt-ph{display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--warnbg);border-bottom:1px solid var(--warnline)}
.nt-pb{padding:10px 12px;font-size:14px;line-height:1.75}
.nt-pb textarea{width:100%;min-height:120px}
.nt-pf{display:flex;align-items:center;gap:6px;padding:8px 10px;border-top:1px solid var(--line2);flex-wrap:wrap}
.nt-pend.ok{border-color:var(--goodline)}.nt-pend.ok .nt-ph{background:var(--okbg);border-color:var(--goodline)}
.nt-pend.gone{border-color:var(--line);opacity:.8}.nt-pend.gone .nt-ph{background:var(--soft);border-color:var(--line2)}
.nt-rs{flex:1;overflow:auto;padding:14px 16px}
.nt-thr{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;width:100%;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px}
.nt-thr b{font-weight:600;width:100%}.nt-thr:hover{border-color:var(--strong)}
.nt-thr b+span{flex:1}
.nt-nbw{max-width:760px;margin:0 auto;padding:30px 40px 80px}
.nt-nbt{font-family:var(--serif);font-size:30px;margin:0 0 4px}
.nt-rec{display:block;width:100%;text-align:left;border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:8px;background:var(--card)}
.nt-rec b{font-weight:600}.nt-rec:hover{border-color:var(--strong)}.nt-rec.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.nt-emptybox{border:1px dashed var(--line);border-radius:16px;padding:34px;text-align:center;color:var(--sub);background:var(--inset)}
.nt-ro{background:var(--soft);border:1px solid var(--line2);border-radius:10px;padding:10px 12px;line-height:1.75;color:var(--text);user-select:text;cursor:not-allowed}
.nt-cardw{flex:1;overflow:auto;background:var(--bg);padding:56px 40px}
.nt-flash{max-width:640px;margin:0 auto;padding:36px 44px 34px;text-align:center;box-shadow:0 10px 30px rgba(60,50,30,.06)}
.nt-fq{font-family:var(--serif);font-weight:700;font-size:26px;line-height:1.5;margin:10px 0 0}
.nt-fa{margin-top:24px;padding-top:20px;border-top:1px solid var(--line2);font-size:17px;line-height:1.8}
.nt-pick{width:100%}.nt-pick:hover{background:var(--soft)}
.nt-mv{display:flex;align-items:center;gap:8px;width:100%;text-align:left}
.nt-mv:hover{background:var(--soft)}.nt-mv.on{background:var(--hover);font-weight:600}
.nt-thread{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:12px}
.nt-thread .q{background:#FBEBB0;border-radius:5px;padding:1px 4px;font-size:13.5px}
.nt-c{display:flex;gap:10px;margin-top:12px}
.nt-c .face{width:26px;height:26px;border-radius:50%;background:#D9D1C1;display:grid;place-items:center;font-size:12px;font-weight:600;flex:none}
`;
    document.head.appendChild(s);
  },
};

function ntPage(id) { return NT_PAGES.find((p) => p.id === id); }
function ntCloseMenus() { document.querySelectorAll(".nt-floatmenu").forEach((m) => m.remove()); const e = document.getElementById("nt-exp"); if (e) e.hidden = true; }

document.addEventListener("click", (e) => {
  if (!e.target.closest(".nt-floatmenu,[data-a=nt-menu],#nt-exp,[data-a=nt-export]")) ntCloseMenus();
  const sl = document.getElementById("nt-slash");
  if (sl && !sl.hidden && !e.target.closest("#nt-slash,[data-a=nt-plus]")) sl.hidden = true;
}, true);

Object.assign(HANDLERS, {
  "nt-tw": (b) => { const p = ntPage(b.dataset.id); if (p) { p.open = !p.open; PAGES.notes.tree(); } },
  "nt-clearq": () => { NT.q = ""; PAGES.notes.tree(); },
  "nt-open": (b) => {
    const id = b.dataset.id;
    if (id === "p-c2") {
      if (NT.view !== "page") { NT.view = "page"; PAGES.notes.tree(); PAGES.notes.center(); PAGES.notes.right(); }
      return;
    }
    toast(`原型只做了《第 2 章 导数》，“${ntPage(id).t}”不展开`);
  },
  "nt-menu": (b) => {
    ntCloseMenus();
    const p = ntPage(b.dataset.id);
    const r = b.getBoundingClientRect();
    const m = document.createElement("div");
    m.className = "nt-menu nt-floatmenu";
    m.style.cssText = `position:fixed;left:${r.right - 4}px;top:${r.top}px`;
    m.innerHTML = `<button data-a="nt-pin" data-id="${p.id}">${ic("pin", 15)}${p.pin ? "取消置顶" : "置顶"}</button>
      <button data-a="nt-move" data-id="${p.id}">${ic("folder", 15)}移动到…</button>
      <button data-a="nt-rename" data-id="${p.id}">${ic("edit", 15)}重命名</button>
      <button data-a="nt-newchild" data-id="${p.id}">${ic("plus", 15)}新建子页面</button><hr>
      <button class="dg" data-a="nt-delpage" data-id="${p.id}">${ic("trash", 15)}删除</button>`;
    document.body.appendChild(m);
  },
  "nt-pin": (b) => { const p = ntPage(b.dataset.id); p.pin = !p.pin; ntCloseMenus(); PAGES.notes.tree(); toast(p.pin ? `已置顶“${p.t}”` : `已取消置顶“${p.t}”`); },
  "nt-move": (b) => {
    ntCloseMenus();
    const p = ntPage(b.dataset.id);
    const opts = [{ id: "", t: "顶层（不放在任何页面下）" }, ...NT_PAGES.filter((x) => x.id !== p.id && x.parent !== p.id)];
    openModal(`<h3>移动“${p.t}”</h3><p class="muted">移动后，子页面跟着一起走；页面里的链接不会断。</p>
      <div class="lst" style="max-height:340px;overflow:auto">${opts.map((o) => `<button class="li nt-mv ${o.id === (p.parent || "") ? "on" : ""}" data-a="nt-mvpick" data-id="${o.id}" style="padding-left:${12 + (o.parent ? (ntPage(o.parent).parent ? 32 : 16) : 0)}px">${ic(o.id ? "page" : "home", 15)}${o.t}${o.id === (p.parent || "") ? '<span class="muted small" style="margin-left:auto">当前位置</span>' : ""}</button>`).join("")}</div>
      <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="nt-mvok" data-id="${p.id}">移动到这里</button></div>`);
  },
  "nt-mvpick": (b) => { document.querySelectorAll(".nt-mv").forEach((x) => x.classList.toggle("on", x === b)); },
  "nt-mvok": (b) => {
    const sel = document.querySelector(".nt-mv.on");
    const p = ntPage(b.dataset.id);
    p.parent = sel ? sel.dataset.id || null : p.parent;
    if (p.parent) ntPage(p.parent).open = true;
    closeModal(); PAGES.notes.tree();
    toast(`已移动到“${p.parent ? ntPage(p.parent).t : "顶层"}”`);
  },
  "nt-rename": (b) => {
    ntCloseMenus();
    const p = ntPage(b.dataset.id);
    openModal(`<h3>重命名</h3><div class="fld"><label>页面名称</label><input class="inp" id="nt-rn" value="${p.t}"></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="nt-rnok" data-id="${p.id}">保存</button></div>`);
  },
  "nt-rnok": (b) => { const v = document.getElementById("nt-rn").value.trim(); if (!v) { toast("名称不能为空", false); return; } ntPage(b.dataset.id).t = v; closeModal(); PAGES.notes.tree(); toast("已重命名"); },
  "nt-newchild": (b) => { ntCloseMenus(); const p = ntPage(b.dataset.id); p.open = true; const id = "p-n" + Date.now(); NT_PAGES.splice(NT_PAGES.indexOf(p) + 1, 0, { id, t: "未命名页面", parent: p.id, fresh: true }); PAGES.notes.tree(); ntPage(id).fresh = false; toast(`已在“${p.t}”下新建页面`); },
  "nt-delpage": (b) => {
    ntCloseMenus();
    const p = ntPage(b.dataset.id);
    const n = NT_PAGES.filter((x) => x.parent === p.id).length;
    confirmBox(`删除“${p.t}”？`, `${n ? `它下面的 ${n} 个子页面会一起删除。` : ""}删除后可以在 30 天内从回收站恢复，指向它的反向链接会失效。`, "删除", () => {
      if (p.id === "p-c2") { toast("原型里保留示例页，没有真的删除", false); return; }
      const rm = (id) => { NT_PAGES.filter((x) => x.parent === id).forEach((x) => rm(x.id)); NT_PAGES.splice(NT_PAGES.findIndex((x) => x.id === id), 1); };
      rm(p.id); PAGES.notes.tree(); toast("页面已删除");
    });
  },
  "nt-newpage": () => {
    const id = "p-n" + Date.now();
    NT_PAGES.push({ id, t: "未命名页面", parent: null, fresh: true });
    NT.q = ""; PAGES.notes.tree(); ntPage(id).fresh = false;
    const s = document.querySelector("#nt-tree .nt-scroll");
    const row = [...s.querySelectorAll(".nt-node")].find((x) => x.querySelector(`[data-id="${id}"]`));
    if (row) row.scrollIntoView({ block: "center" });
    toast("已新建“未命名页面”，原型里点它不会展开");
  },
  "nt-import": () => {
    openModal(`<h3>导入 Word</h3><p class="muted">每个 .docx 变成一个页面：标题层级变成标题块，公式变成公式块，图片保留。</p>
      <div class="rd-drop">${ic("upload", 22)}<div>把 .docx 拖到这里，或 <button class="link" data-a="nt-impgo">选择文件</button></div><div class="small">单个文件最大 20 MB</div></div>
      <div id="nt-imp" style="margin-top:12px"></div>
      <div class="fld" style="margin-top:12px"><label>放到</label><select class="inp"><option>高等数学</option><option>顶层</option><option>线性代数</option><option>考研英语</option></select></div>
      <div class="mfoot"><button class="btn ghost" data-a="close">关闭</button><button class="btn" data-a="nt-impgo">导入示例文件</button></div>`);
  },
  "nt-impgo": () => {
    const box = document.getElementById("nt-imp");
    box.innerHTML = `<div class="lst">
      <div class="li" id="nt-imp1">${ic("word", 16)}<span style="flex:1">第3章 微分中值定理 课堂笔记.docx</span><span class="spin"></span><span class="muted small">转换中</span></div>
      <div class="li" id="nt-imp2">${ic("word", 16)}<span style="flex:1">线代讲义 扫描版.docx</span><span class="spin"></span><span class="muted small">转换中</span></div></div>`;
    setTimeout(() => {
      const a = document.getElementById("nt-imp1"), c = document.getElementById("nt-imp2");
      if (!a) return;
      a.innerHTML = `${ic("word", 16)}<span style="flex:1">第3章 微分中值定理 课堂笔记.docx</span><span class="tag ok">${ic("check", 12)}已导入 · 24 个块</span>`;
      c.innerHTML = `${ic("word", 16)}<span style="flex:1">线代讲义 扫描版.docx<br><span class="small" style="color:var(--bad)">只有图片没有文字，读取失败</span></span><button class="btn sm ghost" data-a="nt-impre">重试</button>`;
      const p = ntPage("p-c3"); p.t = "第 3 章 微分中值定理（已导入）"; PAGES.notes.tree();
      toast("1 个文件已导入，1 个失败");
    }, 1400);
  },
  "nt-impre": (b) => { b.outerHTML = '<span class="spin"></span>'; setTimeout(() => { const c = document.getElementById("nt-imp2"); if (c) c.innerHTML = `${ic("word", 16)}<span style="flex:1">线代讲义 扫描版.docx<br><span class="small" style="color:var(--bad)">仍然失败：建议先在沉浸阅读里做文字识别</span></span><button class="btn sm ghost" data-a="go" data-p="read">去沉浸阅读</button>`; }, 1100); },
  "nt-newnb": () => openModal(`<h3>新建收藏夹</h3><p class="muted">收藏夹存原始资料：聊天、阅读、练习里点“收藏”的内容会归到这里。</p>
    <div class="fld"><label>名称 <b>*</b></label><input class="inp" id="nt-nbn" placeholder="比如：线代易错点"></div>
    <div class="fld"><label>描述</label><textarea class="ta" rows="2" id="nt-nbd" placeholder="这个收藏夹放什么"></textarea></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="nt-newnbok">创建</button></div>`),
  "nt-newnbok": () => {
    const n = document.getElementById("nt-nbn").value.trim();
    if (!n) { toast("请填写名称", false); document.getElementById("nt-nbn").focus(); return; }
    NT_NBS.push({ n, d: document.getElementById("nt-nbd").value.trim(), recs: [], count: 0 });
    closeModal(); NT.view = "nb"; NT.nb = NT_NBS.length - 1; NT.rec = 0; NT.recFilter = "全部";
    PAGES.notes.saveDoc(); PAGES.notes.tree(); PAGES.notes.center(); PAGES.notes.right(); toast("收藏夹已创建");
  },
  "nt-nb": (b) => { if (NT.view === "page") PAGES.notes.saveDoc(); NT.view = "nb"; NT.nb = +b.dataset.i; NT.rec = 0; NT.recFilter = "全部"; PAGES.notes.tree(); PAGES.notes.center(); PAGES.notes.right(); },
  "nt-recf": (b) => { NT.recFilter = b.dataset.f; PAGES.notes.center(); },
  "nt-rec": (b) => { NT.rec = +b.dataset.i; document.querySelectorAll(".nt-rec").forEach((x) => x.classList.toggle("on", x === b)); PAGES.notes.right(); },
  "nt-recsave": () => {
    const r = NT_NBS[NT.nb].recs[NT.rec];
    const t = document.getElementById("nt-rt").value.trim();
    if (!t) { toast("标题不能为空", false); return; }
    r.t = t; r.s = document.getElementById("nt-rsum").value.trim(); PAGES.notes.center(); toast("标题和摘要已保存，正文未改动");
  },
  "nt-addnote": () => {
    const r = NT_NBS[NT.nb].recs[NT.rec];
    openModal(`<h3>添加到笔记</h3><p class="muted">“${r.t}”会作为收藏块插入，正文保持只读，带来源链接。</p>
      <div class="lst">${NT_PAGES.filter((p) => p.parent).slice(0, 6).map((p, i) => `<button class="li nt-mv ${p.id === "p-c2" ? "on" : ""}" data-a="nt-mvpick">${ic("page", 15)}${p.t}<span class="muted small" style="margin-left:auto">${ntPage(p.parent).t}</span></button>`).join("")}</div>
      <div class="fld"><label>插到</label><select class="inp"><option>页面末尾</option><option>“2.3 隐函数求导”下方</option></select></div>
      <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="nt-addnoteok">添加</button></div>`);
  },
  "nt-addnoteok": () => {
    const r = NT_NBS[NT.nb].recs[NT.rec];
    const tmp = document.createElement("div"); tmp.innerHTML = NT.html;
    const last = tmp.querySelector(".nt-blk.nt-empty:last-child") || tmp.lastElementChild;
    last.insertAdjacentHTML("beforebegin", ntFav(r).replace('class="nt-blk nt-fav"', 'class="nt-blk nt-fav nt-fresh"'));
    NT.html = tmp.innerHTML; NT.curIdx = null;
    closeModal(); NT.view = "page"; PAGES.notes.tree(); PAGES.notes.center(); PAGES.notes.right();
    const f = document.querySelector("#nt-doc .nt-fresh"); if (f) { f.scrollIntoView({ block: "center" }); PAGES.notes.setCur(f); }
    toast("已添加到《第 2 章 导数》");
  },
  "nt-nbexp": (b) => { const nb = NT_NBS[NT.nb]; b.innerHTML = '<span class="spin" style="width:12px;height:12px"></span>导出中'; setTimeout(() => { b.innerHTML = `${ic("download", 14)}导出 Markdown`; toast(`已导出 ${nb.n}.md（${nb.count} 条记录）`); }, 900); },
  "nt-nbdel": () => {
    const nb = NT_NBS[NT.nb];
    confirmBox(`删除收藏夹“${nb.n}”？`, `${nb.count} 条记录会一起删除，不能恢复。已经“添加到笔记”的收藏块不受影响。`, "删除收藏夹", () => {
      NT_NBS.splice(NT.nb, 1); NT.view = "page"; PAGES.notes.tree(); PAGES.notes.center(); PAGES.notes.right(); toast("收藏夹已删除");
    });
  },
  "nt-favins": (b) => {
    const r = NT_NBS[+b.dataset.n].recs[+b.dataset.r];
    closeModal();
    const blk = NT.slashBlk;
    blk.insertAdjacentHTML("afterend", ntFav(r));
    const n = blk.nextElementSibling; n.classList.add("nt-new");
    if (blk.dataset.t === "p" && !blk.textContent.trim() && blk.nextElementSibling !== blk.parentElement.lastElementChild) blk.remove();
    PAGES.notes.setCur(n); toast("已插入收藏");
  },
  "nt-plus": (b) => { const blk = b.closest(".nt-blk"); PAGES.notes.setCur(blk); PAGES.notes.slash(blk, false); },
  "nt-ins": (b) => PAGES.notes.insert(b.dataset.k),
  "nt-todo": (b) => { const blk = b.closest(".nt-blk"); const on = !b.classList.contains("on"); b.classList.toggle("on", on); b.innerHTML = on ? ic("check", 12, 2.6) : ""; blk.classList.toggle("done", on); },
  "nt-export": () => { const e = document.getElementById("nt-exp"); e.hidden = !e.hidden; },
  "nt-doexp": (b) => { ntCloseMenus(); const f = b.dataset.f; toast(`正在导出 ${f}…`); setTimeout(() => toast(f === "闪卡（Anki）" ? "已导出 第2章导数.apkg（3 张闪卡）" : `已导出 第2章导数.${f === "Word" ? "docx" : "md"}`), 1000); },
  "nt-backlinks": () => openDrawer(document.querySelector("#pg-notes .nt-wrap"), `<div class="dh">${ic("link", 20)}<div><div class="serif" style="font-size:19px">反向链接</div><div class="muted small">3 个页面提到了《第 2 章 导数》</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
    <div class="db">${[["高等数学", "“…上册先吃透，<b>第 2 章 导数</b>是后面中值定理的基础…”"], ["错题复盘：求导法则", "“3 道题都错在漏乘 y′，回看 <b>第 2 章 导数</b> 2.3 节的收藏块。”"], ["12 月复习计划", "“12 月 3 日：复习 <b>第 2 章 导数</b> 的闪卡。”"]].map((r) => `<div class="dsec"><div class="row" style="gap:8px">${ic("page", 15)}<b style="font-weight:600">${r[0]}</b><button class="ibtn" style="margin-left:auto" data-a="toast" data-m="原型只做了《第 2 章 导数》">打开</button></div><div class="muted" style="margin-top:6px">${r[1]}</div></div>`).join("")}
    <div class="muted small">在任何页面输入 [[ 就能链接到这一页。</div></div>`),
  "nt-comments": () => openDrawer(document.querySelector("#pg-notes .nt-wrap"), `<div class="dh">${ic("comment", 20)}<div><div class="serif" style="font-size:19px">批注讨论</div><div class="muted small">1 条进行中 · 1 条已解决</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
    <div class="db">
      <div class="nt-thread" id="nt-th1"><div class="muted small">批注在</div><span class="q">f(x) = |x| 在 x = 0 处连续但不可导</span>
        <div class="nt-c"><span class="face">诺</span><div><b style="font-weight:600">陈一诺</b> <span class="muted small">11 月 28 日</span><div>这里能不能再举一个“连续但不可导”的例子？</div></div></div>
        <div class="nt-c">${av("guide", 26)}<div><b style="font-weight:600">Dito</b> <span class="muted small">11 月 28 日</span><div>可以用 f(x) = x<sup>1/3</sup> 在 0 处：导数趋于无穷，切线竖直。要我加到下面吗？</div></div></div>
        <div id="nt-threp"></div>
        <div class="row" style="margin-top:12px"><input class="inp" id="nt-repin" placeholder="回复，输入 @Dito 让它接着回答"><button class="btn sm" data-a="nt-reply">回复</button></div>
        <div class="row" style="margin-top:8px"><button class="ibtn" data-a="nt-resolve">${ic("check", 14)}标为已解决</button></div></div>
      <div class="nt-thread" style="background:var(--inset)"><div class="row"><span class="muted small">批注在</span><span class="tag ok" style="margin-left:auto">已解决</span></div><span class="q">2.1 导数的定义</span><div class="muted" style="margin-top:8px">Δx 写成 h 也可以吗？—— 可以，两种写法等价。</div></div>
    </div>`),
  "nt-reply": () => {
    const i = document.getElementById("nt-repin"); const v = i.value.trim();
    if (!v) { toast("先写点内容", false); return; }
    document.getElementById("nt-threp").insertAdjacentHTML("beforeend", `<div class="nt-c rise"><span class="face">诺</span><div><b style="font-weight:600">陈一诺</b> <span class="muted small">刚刚</span><div>${v.replace(/</g, "&lt;")}</div></div></div>`);
    i.value = "";
    if (v.includes("@Dito")) setTimeout(() => document.getElementById("nt-threp").insertAdjacentHTML("beforeend", `<div class="nt-c rise">${av("guide", 26)}<div><b style="font-weight:600">Dito</b> <span class="muted small">刚刚</span><div>收到。我在右侧给了一张待审核卡片，你确认后才写进页面。</div></div></div>`), 900);
  },
  "nt-resolve": () => { const t = document.getElementById("nt-th1"); t.style.background = "var(--soft)"; t.querySelector(".row:last-child").innerHTML = '<span class="tag ok">已解决</span>'; toast("批注已解决"); },
  "nt-review": () => { if (NT.view === "page") PAGES.notes.saveDoc(); NT.view = "cards"; NT.card = 0; NT.flip = false; NT.cardsDone = []; PAGES.notes.center(); },
  "nt-flip": () => { NT.flip = true; PAGES.notes.center(); },
  "nt-grade": (b) => { NT.cardsDone.push(b.dataset.g); NT.card += 1; NT.flip = false; toast(b.dataset.g === "ok" ? "记住了，下次 3 天后" : "本轮末尾再出一次"); PAGES.notes.center(); },
  "nt-exitcards": () => { NT.view = "page"; PAGES.notes.center(); },
  "nt-anki": (b) => { const o = b.innerHTML; b.innerHTML = '<span class="spin" style="width:12px;height:12px"></span>导出中'; setTimeout(() => { b.innerHTML = o; toast("已导出 第2章导数.apkg，3 张闪卡，可直接导入 Anki"); }, 1000); },
  "nt-dtab": (b) => { const m = document.getElementById("nt-dmsgs"); if (m) NT.dhtml = m.innerHTML; NT.dito = b.dataset.k; PAGES.notes.right(); },
  "nt-gen": (b) => {
    if (NT.view !== "page") return;
    const t = document.getElementById("nt-dq");
    const q = t.value.trim() || (b.dataset.m === "sub" ? "把 2.3 节整理成一页例题集" : "把这一节做成 1 张闪卡");
    t.value = "";
    const i = ++NT.genN;
    const box = document.getElementById("nt-dmsgs");
    box.insertAdjacentHTML("beforeend", `<div class="m-me rise">${q.replace(/</g, "&lt;")}</div><div class="m-bot rise" id="nt-gen-${i}">${av("guide", 26)}<div class="bd"><div class="who">Dito</div><div class="steps"><div class="s done"><span class="chk ok">${ic("check", 11, 2.6)}</span>读了本页和${PAGES.notes.curName()}</div><div class="s"><span class="spin"></span>${b.dataset.m === "sub" ? "正在写子页面…" : "正在写…"}</div></div></div></div>`);
    box.scrollTop = box.scrollHeight;
    setTimeout(() => {
      const el = document.getElementById("nt-gen-" + i);
      if (!el) return;
      const sub = b.dataset.m === "sub";
      el.querySelector(".bd").innerHTML = `<div class="who">Dito</div><div class="tx">${sub ? "写好了，会存成《第 2 章 导数》下的子页面。" : "写好了，接受后插在 " + PAGES.notes.curName() + " 下方。"}</div>${PAGES.notes.pending(i, sub ? "<b>子页面：2.3 隐函数求导 · 例题集</b><br>例 1　e<sup>y</sup> + xy − e = 0，求 y′(0)<br>例 2　x<sup>2</sup> + y<sup>2</sup> = 1，求 dy/dx<br>例 3　xy = e<sup>x+y</sup>，求 y′<br><span class=\"muted\">每题附三步解答和易错点</span>" : '<span class="tag">闪卡</span> 隐函数求导的三步是什么？<br>答：① 两边同时对 x 求导，含 y 的项乘 y′；② 把含 y′ 的项移到一边；③ 解出 y′。')}`;
      if (sub) { const pb = el.querySelector(".nt-pf"); pb.innerHTML = `<button class="btn sm" data-a="nt-tosub" data-i="${i}">${ic("check", 14)}接受并保存为子页面</button><button class="btn sm ghost" data-a="nt-ignore" data-i="${i}">忽略</button>`; }
      box.scrollTop = box.scrollHeight;
    }, 1300);
  },
  "nt-accept": (b) => {
    const c = document.getElementById("nt-pend-" + b.dataset.i);
    const ta = c.querySelector("textarea");
    const body = ta ? ta.value.replace(/\n/g, "<br>") : c.querySelector(".nt-pb").innerHTML;
    const doc = document.getElementById("nt-doc");
    let at = NT.cur && NT.cur.isConnected ? NT.cur : doc.querySelector(".nt-blk:last-child");
    at.insertAdjacentHTML("afterend", ntBlk("p", `<div class="nt-dtag" contenteditable="false">${ic("sparkle", 12)}Dito 生成 · 你已审核</div><div>${body}</div>`, " nt-fresh"));
    const n = at.nextElementSibling;
    n.scrollIntoView({ block: "center", behavior: "smooth" });
    PAGES.notes.setCur(n);
    c.classList.add("ok");
    c.querySelector(".nt-ph").innerHTML = `<span class="tag ok">${ic("check", 12)}已写入页面</span><button class="ibtn" style="margin-left:auto;height:24px" data-a="nt-undo" data-i="${b.dataset.i}">撤销</button>`;
    if (ta) c.querySelector(".nt-pb").innerHTML = body;
    c.querySelector(".nt-pf").remove();
    NT.lastIns = n;
    toast("已写入页面");
  },
  "nt-undo": (b) => { if (NT.lastIns) NT.lastIns.remove(); const c = document.getElementById("nt-pend-" + b.dataset.i); c.classList.remove("ok"); c.classList.add("gone"); c.querySelector(".nt-ph").innerHTML = '<span class="tag">已撤销</span><span class="muted small">页面没有改动</span>'; toast("已撤销"); },
  "nt-modify": (b) => {
    const c = document.getElementById("nt-pend-" + b.dataset.i);
    const pb = c.querySelector(".nt-pb");
    const txt = pb.innerHTML.replace(/<br\s*\/?>/g, "\n").replace(/<sup>(.*?)<\/sup>/g, "^$1").replace(/<[^>]+>/g, "");
    pb.innerHTML = `<textarea class="ta" rows="6">${txt}</textarea>`;
    c.querySelector(".nt-ph").innerHTML = `<span class="tag warn">${ic("edit", 12)}修改中</span><span class="muted small">改完点“接受”写入</span>`;
    b.outerHTML = `<button class="btn sm ghost" data-a="nt-cancelmod" data-i="${b.dataset.i}">取消修改</button>`;
    pb.querySelector("textarea").focus();
  },
  "nt-cancelmod": (b) => {
    const c = document.getElementById("nt-pend-" + b.dataset.i);
    const v = c.querySelector("textarea").value.replace(/\^(\S+)/g, "<sup>$1</sup>").replace(/\n/g, "<br>");
    c.querySelector(".nt-pb").innerHTML = v;
    c.querySelector(".nt-ph").innerHTML = `<span class="tag warn">${ic("clock", 12)}待审核</span><span class="muted small">接受后才会写入页面</span>`;
    b.outerHTML = `<button class="btn sm ghost" data-a="nt-modify" data-i="${b.dataset.i}">${ic("edit", 14)}修改</button>`;
  },
  "nt-ignore": (b) => { const c = document.getElementById("nt-pend-" + b.dataset.i); c.classList.add("gone"); c.querySelector(".nt-ph").innerHTML = '<span class="tag">已忽略</span><span class="muted small">没有写入页面</span>'; c.querySelector(".nt-pf").remove(); },
  "nt-tosub": (b) => {
    const c = document.getElementById("nt-pend-" + b.dataset.i);
    const name = b.dataset.i === "0" ? "2.3 例题：x² + y² = 1" : "2.3 隐函数求导 · 例题集";
    PAGES.notes.addSub(name);
    c.classList.add("ok");
    c.querySelector(".nt-ph").innerHTML = `<span class="tag ok">${ic("check", 12)}已保存为子页面</span><span class="muted small">${name}</span>`;
    const pf = c.querySelector(".nt-pf"); if (pf) pf.remove();
    toast(`已保存为子页面“${name}”`);
  },
});
