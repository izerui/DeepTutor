"use strict";
/* ===== 日历与任务：日历（月 / 周时间网格 / 日程列表）＋ 任务看板（想法 → 进行中 → 完成 → 归档） ===== */

Object.assign(P, {
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  repeat: '<path d="M17 3l3 3-3 3"/><path d="M4 11V9a3 3 0 0 1 3-3h13"/><path d="M7 21l-3-3 3-3"/><path d="M20 13v2a3 3 0 0 1-3 3H4"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  kanban: '<rect x="4" y="4" width="4.5" height="16" rx="1.2"/><rect x="10" y="4" width="4.5" height="11" rx="1.2"/><rect x="16" y="4" width="4.5" height="7" rx="1.2"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  archive: '<rect x="3.5" y="4" width="17" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
});

const CA_TODAY = "2026-12-01";
/* 日程种类：mine 我的日程（可改） / task 任务时间块（可改） / review 复习（只读） */  /* 课时开放层已按 2026-12-02 决定移除 */
const CA_KIND = {
  mine: { n: "我的日程", c: "var(--warnline)", t: "var(--warnt)" },
  task: { n: "任务时间块", c: "#C8C2E8", t: "#463E7A" },
  review: { n: "到期复习", c: "var(--goodline)", t: "var(--ok)", ro: "来自精通之路的复习计划" },
};

const CA = {
  mode: "cal", view: matchMedia("(max-width:840px)").matches?"list":"month", cur: "2026-12-01", q: "", loading: false,
  show: { mine: true, task: true, review: true },
  seq: 100,
  ev: [
    { id: 1, k: "mine", t: "英语阅读 2 篇", d: "2026-11-02", s: "07:30", e: "08:20", rep: "工作日", rem: "提前 10 分钟", ws: "考研 2027" },
    { id: 2, k: "mine", t: "高数：洛必达法则专题", d: "2026-12-01", s: "19:00", e: "20:30", rep: "不重复", rem: "提前 10 分钟", ws: "考研 2027", note: "做完同济七版 p.134–138 的例题，再和 Ada 过 3 道题" },
    { id: 3, k: "mine", t: "线代：特征值与特征向量", d: "2026-12-02", s: "19:00", e: "20:30", rep: "不重复", rem: "提前 10 分钟", ws: "考研 2027" },
    { id: 4, k: "mine", t: "周末复盘", d: "2026-11-01", s: "20:00", e: "21:00", rep: "每周", rem: "开始时", ws: "考研 2027", note: "和老林一起看这周的学习时长和错题" },
    { id: 5, k: "mine", t: "数学一模拟考（自测）", d: "2026-12-12", s: "08:30", e: "11:30", rep: "不重复", rem: "提前 1 天", ws: "考研 2027", note: "按考场时间做一套 2024 年真题" },
    { id: 6, k: "mine", t: "高一生物 · 细胞的结构", d: "2026-12-05", s: "15:00", e: "16:00", rep: "不重复", rem: "不提醒", ws: "高一下学期" },
    { id: 7, k: "task", t: "整理第 2 章错题本", d: "2026-12-03", s: "21:00", e: "22:00", rep: "不重复", rem: "开始时", ws: "考研 2027", task: 3 },
    { id: 8, k: "mine", t: "英语作文模板背诵", d: "2026-12-04", s: "12:30", e: "13:00", rep: "不重复", rem: "不提醒", ws: "考研 2027" },
    { id: 20, k: "review", t: "复习 2 道到期题：两个重要极限", d: "2026-12-01", s: "08:30", e: "09:00", from: "高等数学 · 精通之路", go: "practice" },
    { id: 21, k: "review", t: "复习 1 道到期题：行列式按行展开", d: "2026-12-01", s: "09:00", e: "09:30", from: "线性代数 · 精通之路", go: "practice" },
    { id: 22, k: "review", t: "复习：极限的定义与性质", d: "2026-12-04", s: "08:30", e: "09:00", from: "高等数学 · 精通之路", go: "practice" },
    { id: 23, k: "review", t: "复习：无穷小的比较", d: "2026-12-08", s: "08:30", e: "09:00", from: "高等数学 · 精通之路", go: "practice" },
  ],
  tasks: [
    { id: 1, col: "idea", t: "把泰勒公式常用展开做成闪卡", note: "e^x、sin x、ln(1+x) 展到 3 阶", ws: "考研 2027" },
    { id: 2, col: "idea", t: "试试用书籍功能写一本“线代几何直观”", note: "", ws: "考研 2027" },
    { id: 3, col: "doing", t: "整理第 2 章错题本", note: "11 道错题按错因分组：漏乘 y′、幂指函数、复合函数", ws: "考研 2027", block: 7 },
    { id: 4, col: "doing", t: "英语一阅读真题 2015–2017", note: "每天 2 篇，做完对答案后精读一篇", ws: "考研 2027" },
    { id: 5, col: "doing", t: "生物必修一第 3 章预习", note: "", ws: "高一下学期" },
    { id: 6, col: "done", t: "隐函数求导 10 道专项", note: "正确率 80%", ws: "考研 2027" },
    { id: 7, col: "done", t: "选定数学一参考书目", note: "同济七版 + 真题 2010–2024", ws: "考研 2027" },
    { id: 8, col: "arch", t: "暑期基础班笔记誊抄", note: "", ws: "考研 2027" },
  ],
};
const CA_COLS = [["idea", "想法"], ["doing", "进行中"], ["done", "完成"], ["arch", "归档"]];
const CA_WK = ["一", "二", "三", "四", "五", "六", "日"];

/* 日期工具（统一用本地时区的 YYYY-MM-DD 字符串） */
const caD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const caS = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
const caAdd = (s, n) => { const d = caD(s); d.setDate(d.getDate() + n); return caS(d); };
const caMon = (s) => { const d = caD(s); const w = (d.getDay() + 6) % 7; return caAdd(s, -w); };
const caMD = (s) => { const d = caD(s); return `${d.getMonth() + 1} 月 ${d.getDate()} 日`; };
const caWd = (s) => "周" + CA_WK[(caD(s).getDay() + 6) % 7];

function caOn(day) {
  const dd = caD(day);
  return CA.ev.filter((e) => {
    if (!CA.show[e.k]) return false;
    if (CA.q && !e.t.includes(CA.q)) return false;
    if (e.d === day) return true;
    if (day < e.d || !e.rep || e.rep === "不重复") return false;
    const w = dd.getDay();
    if (e.rep === "每天") return true;
    if (e.rep === "工作日") return w >= 1 && w <= 5;
    if (e.rep === "每周") return caD(e.d).getDay() === w;
    if (e.rep === "每月") return caD(e.d).getDate() === dd.getDate();
    return false;
  }).sort((a, b) => (b.allday || 0) - (a.allday || 0) || a.s.localeCompare(b.s));
}

PAGES.calendar = {
  render(el) {
    if (!document.getElementById("ca-style")) document.head.insertAdjacentHTML("beforeend", `<style id="ca-style">${CA_CSS}</style>`);
    el.innerHTML = `${topnav("calendar")}<div class="bwrap" style="position:relative" id="ca-wrap"></div>`;
    this.draw();
  },

  draw() {
    const w = document.getElementById("ca-wrap");
    if (CA.mode === "cal") {
      w.innerHTML = `<aside class="blist ca-side" id="ca-side"></aside><main class="bmain"><div class="ca-bar" id="ca-bar"></div><div class="ca-body" id="ca-body"></div></main>`;
      this.side(); this.bar(); this.body();
    } else {
      w.innerHTML = `<main class="main ca-board" id="ca-board"></main>`;
      this.board();
    }
  },

  modeSeg() {
    return `<div class="seg ca-mode">${[["cal", "cal", "日历"], ["board", "kanban", "任务看板"]].map((m) => `<button class="${CA.mode === m[0] ? "on" : ""}" data-a="ca-mode" data-k="${m[0]}">${ic(m[1], 14)} ${m[2]}</button>`).join("")}</div>`;
  },

  side() {
    const cur = caD(CA.cur);
    const first = caS(new Date(cur.getFullYear(), cur.getMonth(), 1));
    const start = caMon(first);
    let cells = "";
    for (let i = 0; i < 42; i++) {
      const d = caAdd(start, i);
      const inm = caD(d).getMonth() === cur.getMonth();
      const has = caOn(d).length;
      cells += `<button class="ca-mc ${inm ? "" : "out"} ${d === CA_TODAY ? "today" : ""} ${d === CA.cur ? "sel" : ""}" data-a="ca-pick" data-d="${d}">${caD(d).getDate()}${has && inm ? "<i></i>" : ""}</button>`;
    }
    const todays = caOn(CA_TODAY);
    document.getElementById("ca-side").innerHTML = `
      <div style="padding:0 4px 10px">${this.modeSeg()}</div>
      <button class="btn" style="width:100%" data-a="ca-new">${ic("plus", 16)}新建日程</button>
      <div class="ca-mini">
        <div class="row" style="justify-content:space-between;margin-bottom:6px"><b style="font-weight:600">${cur.getFullYear()} 年 ${cur.getMonth() + 1} 月</b><span class="row" style="gap:0"><button class="ibtn" style="padding:0 6px" data-a="ca-nav" data-n="-1" aria-label="上个月">${ic("back", 14)}</button><button class="ibtn" style="padding:0 6px" data-a="ca-nav" data-n="1" aria-label="下个月">${ic("next", 14)}</button></span></div>
        <div class="ca-mg">${CA_WK.map((w) => `<span>${w}</span>`).join("")}${cells}</div>
      </div>
      <div class="hd" style="margin-top:8px"><span>显示</span></div>
      ${Object.entries(CA_KIND).map(([k, v]) => `<label class="ca-flt"><input type="checkbox" ${CA.show[k] ? "checked" : ""} data-a="ca-show" data-k="${k}"><i style="background:${v.c}"></i><span style="flex:1">${v.n}</span>${v.ro ? '<span class="muted small">只读</span>' : ""}</label>`).join("")}
      <div class="ca-todaybox"><div class="muted small" style="margin-bottom:6px">今天 · ${caMD(CA_TODAY)} ${caWd(CA_TODAY)}</div>${todays.length ? todays.map((e) => `<button class="ca-tl" data-a="ca-ev" data-id="${e.id}"><i style="background:${CA_KIND[e.k].c}"></i><span class="muted small" style="width:40px;flex:none">${e.allday ? "全天" : e.s}</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e.t}</span></button>`).join("") : '<div class="muted small">今天没有日程</div>'}</div>`;
  },

  bar() {
    const cur = caD(CA.cur);
    let title;
    if (CA.view === "week") { const m = caMon(CA.cur); title = `${caMD(m)} – ${caMD(caAdd(m, 6))}`; }
    else title = `${cur.getFullYear()} 年 ${cur.getMonth() + 1} 月`;
    document.getElementById("ca-bar").innerHTML = `
      <button class="btn sm ghost" data-a="ca-today">今天</button>
      <span class="row" style="gap:0"><button class="xbtn" style="margin:0;width:32px;height:32px" data-a="ca-nav" data-n="-1" aria-label="上一页">${ic("back", 16)}</button><button class="xbtn" style="margin:0;width:32px;height:32px" data-a="ca-nav" data-n="1" aria-label="下一页">${ic("next", 16)}</button></span>
      <h1 class="ca-title" id="ca-title">${CA.q ? `搜索“${CA.q}”` : title}</h1>
      <div style="margin-left:auto;position:relative;width:220px"><span class="hm-sic" style="top:9px">${ic("search", 15)}</span><input class="inp" id="ca-q" style="height:34px;padding-left:34px" placeholder="搜索日程…" value="${CA.q}"></div>
      <div class="seg">${[["month", "月"], ["week", "周"], ["list", "日程列表"]].map((v) => `<button class="${CA.view === v[0] ? "on" : ""}" data-a="ca-view" data-k="${v[0]}">${v[1]}</button>`).join("")}</div>
      <button class="btn sm ghost" data-a="ca-ics">${ic("download", 14)}导出 ICS</button>`;
    const q = document.getElementById("ca-q");
    q.addEventListener("input", () => {
      CA.q = q.value.trim();
      if (CA.q && CA.view !== "list") { CA.prevView = CA.view; CA.view = "list"; }
      if (!CA.q && CA.prevView) { CA.view = CA.prevView; CA.prevView = null; }
      document.getElementById("ca-title").textContent = CA.q ? `搜索“${CA.q}”` : title;
      document.querySelectorAll("#ca-bar [data-a=ca-view]").forEach((x) => x.classList.toggle("on", x.dataset.k === CA.view));
      this.body(); this.side();
    });
  },

  chip(e) {
    const k = CA_KIND[e.k];
    return `<button class="ca-chip ${k.ro ? "ro" : ""}" style="--c:${k.c};--t:${k.t}" data-a="ca-ev" data-id="${e.id}" title="${e.t}">${e.allday ? "" : `<b>${e.s}</b>`}${k.ro ? ic("lock", 10, 2) : ""}<span>${e.t}</span></button>`;
  },

  body() {
    const box = document.getElementById("ca-body");
    if (CA.loading) { box.innerHTML = `<div class="ca-load"><span class="spin"></span><span class="muted">正在加载日程…</span></div>`; return; }
    if (CA.view === "month") {
      const cur = caD(CA.cur);
      const first = caS(new Date(cur.getFullYear(), cur.getMonth(), 1));
      const start = caMon(first);
      const dim = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
      const rows = Math.ceil(((caD(first).getDay() + 6) % 7 + dim) / 7);
      let html = `<div class="ca-month"><div class="ca-mh">${CA_WK.map((w) => `<span>周${w}</span>`).join("")}</div><div class="ca-mgrid" style="grid-template-rows:repeat(${rows},minmax(0,1fr))">`;
      for (let i = 0; i < rows * 7; i++) {
        const d = caAdd(start, i);
        const evs = caOn(d);
        const inm = caD(d).getMonth() === cur.getMonth();
        html += `<div class="ca-cell ${inm ? "" : "out"} ${d === CA_TODAY ? "today" : ""}" data-a="ca-cellnew" data-d="${d}"><div class="ca-dn">${caD(d).getDate() === 1 ? `${caD(d).getMonth() + 1} 月 ` : ""}<span>${caD(d).getDate()}</span></div>${evs.slice(0, 3).map((e) => this.chip(e)).join("")}${evs.length > 3 ? `<button class="ca-more" data-a="ca-dayview" data-d="${d}">还有 ${evs.length - 3} 项</button>` : ""}</div>`;
      }
      box.innerHTML = html + "</div></div>";
    } else if (CA.view === "week") {
      const m = caMon(CA.cur);
      const days = [...Array(7)].map((_, i) => caAdd(m, i));
      const H0 = 7, H1 = 23, PX = 44;
      const top = (t) => { const [h, mi] = t.split(":").map(Number); return ((h - H0) + mi / 60) * PX; };
      box.innerHTML = `<div class="ca-week">
        <div class="ca-wh"><span></span>${days.map((d) => `<div class="${d === CA_TODAY ? "today" : ""}"><span class="muted small">${caWd(d)}</span><b>${caD(d).getDate()}</b></div>`).join("")}</div>
        <div class="ca-wall"><span class="muted small">全天</span>${days.map((d) => `<div>${caOn(d).filter((e) => e.allday).map((e) => this.chip(e)).join("")}</div>`).join("")}</div>
        <div class="ca-wscroll" id="ca-wscroll"><div class="ca-wgrid" style="height:${(H1 - H0) * PX}px">
          <div class="ca-hours">${[...Array(H1 - H0)].map((_, i) => `<span style="top:${i * PX}px">${String(H0 + i).padStart(2, "0")}:00</span>`).join("")}</div>
          ${days.map((d) => `<div class="ca-wcol ${d === CA_TODAY ? "today" : ""}" data-a="ca-cellnew" data-d="${d}">${[...Array(H1 - H0)].map((_, i) => `<i style="top:${i * PX}px"></i>`).join("")}
            ${caOn(d).filter((e) => !e.allday).map((e) => { const k = CA_KIND[e.k]; const h = Math.max(top(e.e) - top(e.s), 22); return `<button class="ca-blk ${k.ro ? "ro" : ""} ${h > 40 ? "" : "short"}" style="top:${top(e.s)}px;height:${h - 2}px;--c:${k.c};--t:${k.t}" data-a="ca-ev" data-id="${e.id}"><b>${e.s}–${e.e}</b><span>${e.t}</span></button>`; }).join("")}
            ${d === CA_TODAY ? `<div class="ca-now" style="top:${top("16:20")}px"></div>` : ""}</div>`).join("")}
        </div></div></div>`;
      document.getElementById("ca-wscroll").scrollTop = 0;
    } else {
      const start = CA.q ? "2026-11-01" : CA.cur < CA_TODAY && caD(CA.cur).getMonth() === caD(CA_TODAY).getMonth() ? CA_TODAY : CA.cur;
      const groups = [];
      for (let i = 0; i < (CA.q ? 75 : 21); i++) { const d = caAdd(start, i); const evs = caOn(d); if (evs.length) groups.push([d, evs]); }
      box.innerHTML = `<div class="ca-list">${groups.length ? groups.map(([d, evs]) => `<div class="ca-lg"><div class="ca-ld ${d === CA_TODAY ? "today" : ""}"><b>${caD(d).getDate()}</b><span>${caD(d).getMonth() + 1} 月 · ${caWd(d)}${d === CA_TODAY ? " · 今天" : ""}</span></div>
        <div style="flex:1;min-width:0">${evs.map((e) => { const k = CA_KIND[e.k]; return `<button class="ca-li" data-a="ca-ev" data-id="${e.id}"><i style="background:${k.c}"></i><span class="ca-lt">${e.allday ? "全天" : `${e.s} – ${e.e}`}</span><span style="flex:1;min-width:0"><b style="font-weight:600">${CA.q ? e.t.replace(CA.q, `<mark>${CA.q}</mark>`) : e.t}</b>${e.note ? `<br><span class="muted small">${e.note}</span>` : ""}</span>${e.rep && e.rep !== "不重复" ? `<span class="tag line">${ic("repeat", 11)}${e.rep}</span>` : ""}${k.ro ? `<span class="tag">${ic("lock", 11)}只读 · ${k.n}</span>` : `<span class="tag ${e.k === "task" ? "" : "line"}">${k.n}</span>`}${e.ws ? `<span class="muted small" style="width:76px;text-align:right">${e.ws}</span>` : '<span style="width:76px"></span>'}</button>`; }).join("")}</div></div>`).join("")
        : `<div class="ca-empty">${ic("search", 26)}<div style="font-weight:600;font-size:16px">${CA.q ? `没有找到“${CA.q}”相关的日程` : "接下来三周没有日程"}</div><div class="muted">${CA.q ? "换个关键词，或者检查左边“显示”里是否关掉了某类日程。" : "点“新建日程”排一个吧。"}</div>${CA.q ? '<button class="btn sm ghost" data-a="ca-qclear">清空搜索</button>' : '<button class="btn sm" data-a="ca-new">新建日程</button>'}</div>`}</div>`;
    }
  },

  /* ---------- 任务看板 ---------- */
  board() {
    const ws = CA.bws || "全部学习空间";
    const list = CA.tasks.filter((t) => ws === "全部学习空间" || t.ws === ws);
    const doing = list.filter((t) => t.col === "doing").length;
    document.getElementById("ca-board").innerHTML = `
      <div class="ph"><div><div class="row" style="gap:14px"><h1>任务看板</h1>${this.modeSeg()}</div><div class="muted">让任务从想法逐步走向完成。任务都是你自己的，可以排进日历变成时间块。</div></div>
        <div class="row" style="margin-left:auto"><span class="ca-doing"><b>${doing}</b> 项进行中</span>
        <select class="inp" style="width:170px;height:38px" data-a="ca-bws" onchange="CA.bws=this.value;PAGES.calendar.board()">${["全部学习空间", "考研 2027", "高一下学期", "英语兴趣班"].map((o) => `<option ${o === ws ? "selected" : ""}>${o}</option>`).join("")}</select>
        <button class="btn" data-a="ca-tnew">${ic("plus", 15)}新任务</button></div></div>
      <!-- 已决定不做（2026-12-02）：课时开放安排条。平台课时不设开放时间（见 2026-11-05 规格），日历也没有“课时开放”层。 -->
      <div class="ca-cols">${CA_COLS.map(([k, n], ci) => {
        const items = list.filter((t) => t.col === k);
        return `<section class="ca-col ${k}"><div class="ca-ch"><b>${n}</b><span class="tag">${items.length}</span>${k === "idea" ? `<button class="ibtn" style="margin-left:auto" data-a="ca-tnew" data-col="idea">${ic("plus", 13)}</button>` : ""}</div>
          <div class="ca-cbody">${items.length ? items.map((t) => this.card(t, ci)).join("") : `<div class="ca-cempty">${{ idea: "还没有想法。点“新任务”随手记下来。", doing: "没有进行中的任务。", done: "完成的任务会出现在这里。", arch: "归档的任务不再显示在其他列，可随时移回。" }[k]}</div>`}</div></section>`;
      }).join("")}</div>`;
  },

  card(t, ci) {
    const blk = t.block && CA.ev.find((e) => e.id === t.block);
    const prev = CA_COLS[ci - 1], next = CA_COLS[ci + 1];
    return `<div class="ca-card ${t.col === "arch" ? "arch" : ""} ${t.fresh ? "rise" : ""}" id="ca-t-${t.id}">
      <button class="ca-ct" data-a="ca-tedit" data-id="${t.id}">${t.col === "done" ? `<span class="chk ok" style="width:16px;height:16px">${ic("check", 10, 2.6)}</span>` : ""}<span>${t.t}</span></button>
      ${t.note ? `<div class="muted small ca-cn">${t.note}</div>` : ""}
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><span class="tag line">${ic("folder", 11)}${t.ws}</span>${blk ? `<span class="tag" style="background:#ECE9F7;color:#463E7A">${ic("cal", 11)}${caMD(blk.d)} ${blk.s}</span>` : ""}</div>
      <div class="ca-mv">${prev ? `<button class="ibtn" data-a="ca-tmove" data-id="${t.id}" data-to="${prev[0]}">${ic("back", 13)}移回${prev[1]}</button>` : ""}${next ? `<button class="ibtn ${next[0] === "arch" ? "" : "pri"}" style="margin-left:auto" data-a="ca-tmove" data-id="${t.id}" data-to="${next[0]}">移至${next[1]}${ic("next", 13)}</button>` : `<button class="ibtn" style="margin-left:auto;color:var(--bad)" data-a="ca-tdel" data-id="${t.id}">${ic("trash", 13)}删除</button>`}</div>
    </div>`;
  },
};

function caRefresh() { if (CA.mode === "cal") { PAGES.calendar.side(); PAGES.calendar.bar(); PAGES.calendar.body(); } else PAGES.calendar.board(); }

/* 带“撤销”的提示（共用 toast 不支持按钮，这里自己挂一个） */
function caUndoToast(msg, onUndo) {
  const box = document.getElementById("toast");
  const t = document.createElement("div");
  t.className = "t";
  t.style.pointerEvents = "auto";
  t.innerHTML = `${ic("check", 16)}<span>${msg}</span><button class="ca-undo">${ic("undo", 14)}撤销</button>`;
  t.querySelector("button").addEventListener("click", () => { t.remove(); onUndo(); });
  box.appendChild(t);
  setTimeout(() => t.remove(), 5000);
}

function caEvForm(e) {
  const v = e || { t: "", d: CA.cur, s: "19:00", e: "20:00", rep: "不重复", rem: "提前 10 分钟", ws: "考研 2027", note: "", k: "mine" };
  const sel = (id, opts, cur) => `<select class="inp" id="${id}">${opts.map((o) => `<option ${o === cur ? "selected" : ""}>${o}</option>`).join("")}</select>`;
  openModal(`<h3>${e ? "编辑日程" : "新建日程"}</h3><p class="muted">${v.k === "task" ? "这是任务的时间块，改时间会同步到任务看板。" : "日程只属于你自己，可以按学习空间分开。"}</p>
    <div class="fld"><label>标题 <b>*</b></label><input class="inp" id="ca-f-t" value="${v.t}" placeholder="比如：高数 · 泰勒公式专题"></div>
    <div class="grid2" style="grid-template-columns:1.3fr 1fr 1fr"><div class="fld"><label>日期</label><input class="inp" type="date" id="ca-f-d" value="${v.d}"></div><div class="fld"><label>开始</label><input class="inp" type="time" id="ca-f-s" value="${v.s}"></div><div class="fld"><label>结束</label><input class="inp" type="time" id="ca-f-e" value="${v.e}"></div></div>
    <label class="ad-sw" style="margin:-4px 0 14px"><input type="checkbox" id="ca-f-all" ${v.allday ? "checked" : ""}><span>全天</span></label>
    <div class="grid2"><div class="fld"><label>${ic("repeat", 13)} 重复</label>${sel("ca-f-rep", ["不重复", "每天", "工作日", "每周", "每月"], v.rep)}</div><div class="fld"><label>${ic("bell", 13)} 提醒</label>${sel("ca-f-rem", ["不提醒", "开始时", "提前 10 分钟", "提前 30 分钟", "提前 1 天"], v.rem)}</div></div>
    <div class="fld"><label>所属学习空间</label>${sel("ca-f-ws", ["考研 2027", "高一下学期", "英语兴趣班"], v.ws)}</div>
    <div class="fld"><label>备注</label><textarea class="ta" rows="2" id="ca-f-note" placeholder="要带的资料、要做的题">${v.note || ""}</textarea></div>
    <div class="muted small">提醒会出现在网页通知里；接了微信的伙伴也可以替你转发 <span class="need-backend">需后端</span></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ca-save" data-id="${e ? e.id : ""}">${e ? "保存" : "创建"}</button></div>`);
}

function caTaskForm(t, col) {
  const v = t || { t: "", note: "", ws: "考研 2027", col: col || "idea" };
  const blk = t && t.block && CA.ev.find((e) => e.id === t.block);
  openModal(`<h3>${t ? "编辑任务" : "新任务"}</h3><p class="muted">先记成想法，想清楚了再移到“进行中”。</p>
    <div class="fld"><label>任务标题 <b>*</b></label><input class="inp" id="ca-t-t" value="${v.t}" placeholder="比如：把第 3 章例题重做一遍"></div>
    <div class="fld"><label>备注</label><textarea class="ta" rows="3" id="ca-t-n" placeholder="想到的步骤、要用的资料">${v.note}</textarea></div>
    <div class="grid2"><div class="fld"><label>学习空间</label><select class="inp" id="ca-t-ws">${["考研 2027", "高一下学期", "英语兴趣班"].map((o) => `<option ${o === v.ws ? "selected" : ""}>${o}</option>`).join("")}</select></div>
    <div class="fld"><label>放在</label><select class="inp" id="ca-t-col">${CA_COLS.map((c) => `<option value="${c[0]}" ${c[0] === v.col ? "selected" : ""}>${c[1]}</option>`).join("")}</select></div></div>
    <div class="ca-blkbox"><label class="ad-sw"><input type="checkbox" id="ca-t-blk" ${blk ? "checked" : ""} onchange="document.getElementById('ca-t-when').style.display=this.checked?'grid':'none'"><span>排进日历（任务时间块）</span></label>
      <div class="grid2" id="ca-t-when" style="grid-template-columns:1.3fr 1fr 1fr;margin-top:10px;display:${blk ? "grid" : "none"}"><input class="inp" type="date" id="ca-t-d" value="${blk ? blk.d : "2026-12-02"}"><input class="inp" type="time" id="ca-t-s" value="${blk ? blk.s : "21:00"}"><input class="inp" type="time" id="ca-t-e" value="${blk ? blk.e : "22:00"}"></div></div>
    <div class="mfoot">${t ? `<button class="btn ghost danger" style="margin-right:auto" data-a="ca-tdel" data-id="${t.id}">${ic("trash", 14)}删除</button>` : ""}<button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ca-tsave" data-id="${t ? t.id : ""}">${t ? "保存" : "添加"}</button></div>`);
}

Object.assign(HANDLERS, {
  "ca-mode": (b) => { CA.mode = b.dataset.k; closeDrawer(); PAGES.calendar.draw(); },
  "ca-view": (b) => { CA.view = b.dataset.k; CA.prevView = null; PAGES.calendar.bar(); PAGES.calendar.body(); },
  "ca-today": () => { CA.cur = CA_TODAY; caRefresh(); },
  "ca-nav": (b) => {
    const n = +b.dataset.n;
    if (CA.view === "week" && b.closest("#ca-bar")) CA.cur = caAdd(CA.cur, 7 * n);
    else { const d = caD(CA.cur); CA.cur = caS(new Date(d.getFullYear(), d.getMonth() + n, 1)); }
    CA.loading = true; caRefresh();
    setTimeout(() => { CA.loading = false; PAGES.calendar.body(); }, 350);
  },
  "ca-pick": (b) => { CA.cur = b.dataset.d; if (CA.view === "month") CA.view = "week"; caRefresh(); },
  "ca-dayview": (b, ev) => { ev.stopPropagation(); CA.cur = b.dataset.d; CA.view = "week"; caRefresh(); },
  "ca-show": (b) => { CA.show[b.dataset.k] = b.checked; caRefresh(); },
  "ca-qclear": () => { CA.q = ""; CA.view = CA.prevView || "month"; CA.prevView = null; caRefresh(); },
  "ca-new": () => caEvForm(null),
  "ca-cellnew": (b, ev) => {
    if (ev.target.closest(".ca-chip,.ca-blk,.ca-more")) return;
    CA.cur = b.dataset.d;
    let s = "19:00";
    if (b.classList.contains("ca-wcol")) { const y = ev.clientY - b.getBoundingClientRect().top; const h = Math.min(22, 7 + Math.floor(y / 44)); s = `${String(h).padStart(2, "0")}:00`; }
    caEvForm(null);
    document.getElementById("ca-f-s").value = s;
    document.getElementById("ca-f-e").value = `${String(Math.min(23, +s.slice(0, 2) + 1)).padStart(2, "0")}:00`;
  },
  "ca-save": (b) => {
    const t = document.getElementById("ca-f-t").value.trim();
    if (!t) { toast("标题不能为空", false); document.getElementById("ca-f-t").focus(); return; }
    const s = document.getElementById("ca-f-s").value, e = document.getElementById("ca-f-e").value;
    const all = document.getElementById("ca-f-all").checked;
    if (!all && e <= s) { toast("结束时间要晚于开始时间", false); return; }
    const data = { t, d: document.getElementById("ca-f-d").value, s: all ? "00:00" : s, e: all ? "00:30" : e, allday: all ? 1 : 0, rep: document.getElementById("ca-f-rep").value, rem: document.getElementById("ca-f-rem").value, ws: document.getElementById("ca-f-ws").value, note: document.getElementById("ca-f-note").value.trim() };
    if (b.dataset.id) Object.assign(CA.ev.find((x) => x.id === +b.dataset.id), data);
    else CA.ev.push({ id: ++CA.seq, k: "mine", ...data });
    closeModal(); closeDrawer(); CA.cur = data.d; caRefresh();
    toast(b.dataset.id ? "日程已保存" : `已添加：${caMD(data.d)} ${all ? "全天" : data.s}${data.rem !== "不提醒" ? " · " + data.rem + "提醒" : ""}`);
  },
  "ca-ev": (b, ev) => {
    if (ev) ev.stopPropagation();
    const e = CA.ev.find((x) => x.id === +b.dataset.id);
    const k = CA_KIND[e.k];
    const task = e.task && CA.tasks.find((t) => t.id === e.task);
    openDrawer(document.getElementById("ca-wrap"), `<div class="dh"><span class="ca-sw" style="background:${k.c}"></span><div style="min-width:0"><div class="serif" style="font-size:19px;line-height:1.3">${e.t}</div><div class="muted small">${k.n}${k.ro ? " · 只读" : ""}</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
      <div class="db">
        ${k.ro ? `<div class="banner info">${ic("lock", 16)}<span>${k.ro}，这里只能查看。${e.k === "review" ? "复习时间由遗忘曲线自动安排，做完就会消失。" : ""}</span></div>` : ""}
        <div class="dsec"><div class="ca-kv">${ic("clock", 15)}<span>${caMD(e.d)} ${caWd(e.d)} · ${e.allday ? "全天" : `${e.s} – ${e.e}`}</span></div>
          ${e.rep && e.rep !== "不重复" ? `<div class="ca-kv">${ic("repeat", 15)}<span>重复：${e.rep}</span></div>` : ""}
          ${k.ro ? `<div class="ca-kv">${ic("layers", 15)}<span>${e.from}</span></div>` : `<div class="ca-kv">${ic("bell", 15)}<span>提醒：${e.rem}</span></div><div class="ca-kv">${ic("folder", 15)}<span>学习空间：${e.ws}</span></div>`}
          ${e.note ? `<div class="ca-kv">${ic("text", 15)}<span>${e.note}</span></div>` : ""}</div>
        ${task ? `<div class="dsec"><h4>来自任务</h4><div class="row"><span style="flex:1">${task.t}</span><span class="tag">${CA_COLS.find((c) => c[0] === task.col)[1]}</span><button class="ibtn" data-a="ca-gotask">去看板</button></div></div>` : ""}
        <div class="row" style="gap:8px">${k.ro ? `<button class="btn" data-a="go" data-p="${e.go}">${e.k === "review" ? "去复习" : "打开课程"}</button>` : `<button class="btn" data-a="ca-edit" data-id="${e.id}">${ic("edit", 14)}编辑</button><button class="btn ghost danger" data-a="ca-del" data-id="${e.id}">${ic("trash", 14)}删除</button>`}</div>
      </div>`);
  },
  "ca-edit": (b) => caEvForm(CA.ev.find((x) => x.id === +b.dataset.id)),
  "ca-del": (b) => {
    const i = CA.ev.findIndex((x) => x.id === +b.dataset.id);
    const e = CA.ev[i];
    const doDel = () => {
      CA.ev.splice(i, 1);
      const task = e.task && CA.tasks.find((t) => t.id === e.task);
      if (task) task.block = null;
      closeDrawer(); caRefresh();
      caUndoToast("日程已删除", () => { CA.ev.splice(i, 0, e); if (task) task.block = e.id; caRefresh(); toast("已恢复"); });
    };
    if (e.rep && e.rep !== "不重复") confirmBox("删除重复日程？", `“${e.t}”是${e.rep}重复的日程，会删除所有重复。`, "全部删除", doDel);
    else doDel();
  },
  "ca-gotask": () => { CA.mode = "board"; closeDrawer(); PAGES.calendar.draw(); },
  "ca-ics": () => openModal(`<h3>导出 ICS</h3><p class="muted">导出成 .ics 文件，可以导入手机日历或其他日历软件。</p>
    <div class="fld"><label>范围</label><div class="hm-modes" style="margin-top:0">${[["本月", "2026 年 12 月"], ["接下来 3 个月", "12 月 1 日 – 2 月 28 日"], ["全部", "包括已过去的日程"]].map((r, i) => `<button class="radio ${i ? "" : "on"}" data-a="ca-rad"><span class="dot"></span><span><b style="font-weight:600">${r[0]}</b> <span class="muted small">${r[1]}</span></span></button>`).join("")}</div></div>
    <div class="fld"><label>包含</label>${Object.entries(CA_KIND).map(([k, v]) => `<label class="ad-sw"><input type="checkbox" checked><span>${v.n}${v.ro ? "（只读条目）" : ""}</span></label>`).join("")}</div>
    <div class="muted small">想让手机日历自动更新？订阅链接 <span class="need-backend">需后端</span></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ca-icsgo">${ic("download", 15)}导出</button></div>`),
  "ca-rad": (b) => b.parentElement.querySelectorAll(".radio").forEach((x) => x.classList.toggle("on", x === b)),
  "ca-icsgo": (b) => { b.innerHTML = '<span class="spin" style="border-color:var(--text);border-top-color:var(--card)"></span>正在生成…'; setTimeout(() => { closeModal(); toast("已下载 deeptutor-日历-2026-12.ics（17 个日程）"); }, 900); },

  /* 看板 */
  "ca-tnew": (b) => caTaskForm(null, b.dataset.col),
  "ca-tedit": (b) => caTaskForm(CA.tasks.find((t) => t.id === +b.dataset.id)),
  "ca-tsave": (b) => {
    const t = document.getElementById("ca-t-t").value.trim();
    if (!t) { toast("任务标题不能为空", false); document.getElementById("ca-t-t").focus(); return; }
    const data = { t, note: document.getElementById("ca-t-n").value.trim(), ws: document.getElementById("ca-t-ws").value, col: document.getElementById("ca-t-col").value };
    let task = b.dataset.id && CA.tasks.find((x) => x.id === +b.dataset.id);
    if (task) Object.assign(task, data);
    else { task = { id: ++CA.seq, fresh: 1, ...data }; CA.tasks.unshift(task); }
    const want = document.getElementById("ca-t-blk").checked;
    const blk = task.block && CA.ev.find((e) => e.id === task.block);
    if (want) {
      const w = { d: document.getElementById("ca-t-d").value, s: document.getElementById("ca-t-s").value, e: document.getElementById("ca-t-e").value };
      if (blk) Object.assign(blk, w, { t });
      else { const id = ++CA.seq; CA.ev.push({ id, k: "task", t, ...w, rep: "不重复", rem: "开始时", ws: data.ws, task: task.id }); task.block = id; }
    } else if (blk) { CA.ev.splice(CA.ev.indexOf(blk), 1); task.block = null; }
    closeModal(); PAGES.calendar.board(); task.fresh = 0;
    toast(b.dataset.id ? "任务已保存" : `已添加到“${CA_COLS.find((c) => c[0] === data.col)[1]}”${want ? "，并排进了日历" : ""}`);
  },
  "ca-tmove": (b) => {
    const t = CA.tasks.find((x) => x.id === +b.dataset.id);
    const from = t.col;
    t.col = b.dataset.to;
    PAGES.calendar.board();
    const el = document.getElementById("ca-t-" + t.id);
    if (el) el.classList.add("rise");
    const name = CA_COLS.find((c) => c[0] === t.col)[1];
    if (t.col === "arch") caUndoToast(`已归档“${t.t}”`, () => { t.col = from; PAGES.calendar.board(); });
    else toast(`已移至“${name}”`);
  },
  "ca-tdel": (b) => {
    const t = CA.tasks.find((x) => x.id === +b.dataset.id);
    confirmBox("删除这个任务？", `“${t.t}”会被永久删除${t.block ? "，它在日历里的时间块也会一起删除" : ""}。只想收起来可以用“归档”。`, "删除", () => {
      CA.tasks.splice(CA.tasks.indexOf(t), 1);
      if (t.block) CA.ev = CA.ev.filter((e) => e.id !== t.block);
      PAGES.calendar.board(); toast("任务已删除");
    });
  },
});

const CA_CSS = `
#pg-calendar .ca-side{width:268px;gap:8px;padding:16px 16px}
.ca-mode button{display:inline-flex;align-items:center;gap:5px}
.ca-mini{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 12px 10px;margin-top:6px}
.ca-mg{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
.ca-mg>span{font-size:12px;color:var(--sub);padding:2px 0 4px}
.ca-mc{position:relative;height:30px;border-radius:999px;font-size:13px}
.ca-mc:hover{background:var(--hover)}
.ca-mc.out{color:var(--sub)}
.ca-mc.today{color:var(--btn);font-weight:600;box-shadow:inset 0 0 0 1px var(--ring)}
.ca-mc.sel{background:var(--btn);color:var(--contrast);font-weight:600}
.ca-mc i{position:absolute;left:50%;bottom:3px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--ok)}
.ca-mc.today i{background:var(--card)}
.ca-flt{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;cursor:pointer;font-size:13.5px}
.ca-flt:hover{background:var(--hover)}
.ca-flt i{width:12px;height:12px;border-radius:5px;flex:none}
.ca-todaybox{margin-top:auto;border-top:1px solid var(--line);padding:12px 4px 0}
.ca-tl{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:5px 4px;border-radius:8px;font-size:13px}
.ca-tl:hover{background:var(--hover)}
.ca-tl i{width:8px;height:8px;border-radius:50%;flex:none}
.ca-bar{height:64px;flex:none;display:flex;align-items:center;gap:12px;padding:0 22px;border-bottom:1px solid var(--line)}
.ca-title{font-family:var(--serif);font-size:22px;margin:0 0 0 4px;white-space:nowrap}
.ca-body{flex:1;min-height:0;padding:14px 18px 16px;display:flex;flex-direction:column}
.ca-load{flex:1;display:flex;align-items:center;justify-content:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:18px}
.ca-month{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden}
.ca-mh{display:grid;grid-template-columns:repeat(7,1fr);border-bottom:1px solid var(--line2)}
.ca-mh span{padding:8px 10px;font-size:12.5px;color:var(--sub)}
.ca-mgrid{flex:1;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:repeat(5,minmax(0,1fr))}
.ca-cell{border-right:1px solid var(--line2);border-bottom:1px solid var(--line2);padding:6px 6px 4px;display:flex;flex-direction:column;gap:3px;min-width:0;overflow:hidden;cursor:pointer}
.ca-cell:nth-child(7n){border-right:0}
.ca-cell:hover{background:var(--soft)}
.ca-cell.out{background:var(--inset)}
.ca-cell.out .ca-dn{color:#A29D90}
.ca-dn{font-size:12.5px;color:var(--sub);padding:0 2px 2px}
.ca-cell.today .ca-dn span{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--btn);color:var(--contrast);font-weight:600}
.ca-chip{display:flex;align-items:center;gap:5px;width:100%;min-width:0;text-align:left;font-size:12px;line-height:1.3;padding:3px 7px;border-radius:8px;background:color-mix(in srgb,var(--c) 45%,var(--card));color:var(--t);border-left:3px solid var(--c)}
.ca-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ca-chip b{font-weight:600;flex:none}
.ca-chip.ro{background:var(--card);border:1px dashed var(--c);border-left:3px solid var(--c)}
.ca-chip:hover{filter:brightness(.97)}
.ca-more{font-size:12px;color:var(--sub);text-align:left;padding:0 7px}
.ca-more:hover{color:var(--ink);text-decoration:underline}
.ca-week{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden}
.ca-wh,.ca-wall{display:grid;grid-template-columns:56px repeat(7,minmax(0,1fr));border-bottom:1px solid var(--line2)}
.ca-wh>div{padding:8px 10px;display:flex;align-items:baseline;gap:6px}
.ca-wh b{font-size:18px;font-family:var(--serif)}
.ca-wh .today b{background:var(--btn);color:var(--contrast);border-radius:50%;width:30px;height:30px;display:inline-grid;place-items:center;font-size:15px}
.ca-wall>span{padding:6px 8px;align-self:center}
.ca-wall>div{padding:4px;display:flex;flex-direction:column;gap:3px;border-left:1px solid var(--line2);min-width:0}
.ca-wscroll{flex:1;overflow:auto}
.ca-wgrid{position:relative;box-sizing:content-box;padding:8px 0 4px;display:grid;grid-template-columns:56px repeat(7,minmax(0,1fr))}
.ca-hours{position:relative}
.ca-hours span{position:absolute;right:8px;font-size:12px;color:var(--sub);transform:translateY(-50%)}
.ca-wcol{position:relative;border-left:1px solid var(--line2);cursor:pointer}
.ca-wcol.today{background:var(--soft)}
.ca-wcol>i{position:absolute;left:0;right:0;border-top:1px solid var(--line2)}
.ca-blk{position:absolute;left:4px;right:4px;border-radius:8px;padding:3px 7px;text-align:left;font-size:12px;line-height:1.35;overflow:hidden;background:color-mix(in srgb,var(--c) 55%,var(--card));color:var(--t);border-left:3px solid var(--c);display:flex;flex-direction:column;z-index:1}
.ca-blk b{font-weight:600}
.ca-blk.short{flex-direction:row;gap:5px;white-space:nowrap;align-items:center}
.ca-blk.short span{overflow:hidden;text-overflow:ellipsis;min-width:0}
.ca-blk.ro{background:var(--card);border:1px dashed var(--c);border-left:3px solid var(--c)}
.ca-now{position:absolute;left:0;right:0;border-top:2px solid var(--bad);z-index:2}
.ca-now::before{content:"";position:absolute;left:-5px;top:-6px;width:10px;height:10px;border-radius:50%;background:var(--bad)}
.ca-list{flex:1;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:6px 20px}
.ca-lg{display:flex;gap:20px;padding:14px 0;border-bottom:1px solid var(--line2)}
.ca-lg:last-child{border-bottom:0}
.ca-ld{width:150px;flex:none;white-space:nowrap;display:flex;align-items:baseline;gap:8px}
.ca-ld b{font-family:var(--serif);font-size:26px;line-height:1}
.ca-ld span{font-size:12.5px;color:var(--sub)}
.ca-ld.today b{color:var(--bad)}
.ca-li{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:8px 10px;border-radius:10px}
.ca-li:hover{background:var(--soft)}
.ca-li>i{width:10px;height:10px;border-radius:50%;flex:none}
.ca-lt{width:110px;flex:none;color:var(--sub);font-size:13px}
.ca-li mark{background:var(--warnbg);border-radius:3px}
.ca-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:90px 0;color:var(--sub);text-align:center}
.ca-empty>div:first-of-type{color:var(--ink)}
.ca-undo{display:inline-flex;align-items:center;gap:4px;margin-left:10px;color:#F6D77A;font-weight:600}
.ca-sw{width:14px;height:40px;border-radius:5px;flex:none}
.ca-kv{display:flex;gap:10px;align-items:flex-start;padding:5px 0;font-size:14px}
.ca-kv svg{margin-top:3px;color:var(--sub)}
.ca-board{padding:24px 30px}
.ca-doing{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 14px;border-radius:999px;background:var(--warnbg);color:var(--warnt);font-size:13.5px}
.ca-doing b{font-family:var(--serif);font-size:18px}
.ca-lsn{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:999px;background:var(--hover);color:var(--text);font-size:13px;white-space:nowrap}
.ca-lsn b{font-weight:600}
.ca-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) minmax(0,.8fr);gap:14px;align-items:start}
.ca-col{background:var(--band);border-radius:18px;padding:10px;min-height:calc(100vh - 290px)}
.ca-col.arch{background:var(--inset);border:1px dashed var(--line)}
.ca-ch{display:flex;align-items:center;gap:8px;padding:4px 6px 10px;height:38px}
.ca-ch .ibtn{height:26px;padding:0 8px}
.ca-ch b{font-weight:600;font-size:15px}
.ca-cbody{display:flex;flex-direction:column;gap:8px}
.ca-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 12px 8px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.ca-card.arch{background:var(--inset)}
.ca-card.arch .ca-ct{color:var(--text)}
.ca-ct{display:flex;align-items:flex-start;gap:8px;text-align:left;font-weight:600;font-size:14px;line-height:1.45;width:100%}
.ca-ct .chk{margin-top:2px}
.ca-ct:hover span:last-child{text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--strong)}
.ca-cn{margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12.5px}
.ca-mv{display:flex;align-items:center;gap:4px;margin-top:8px;padding-top:6px;border-top:1px solid var(--line2)}
.ca-mv .ibtn{height:28px;font-size:12.5px}
.ca-cempty{padding:22px 12px;text-align:center;color:var(--sub);font-size:13px;border:1.5px dashed var(--line);border-radius:12px}
.ca-blkbox{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--inset)}
`;
