"use strict";
/* ---------- 共用外壳：导航、toast、弹窗、抽屉、页面切换 ---------- */

/* 导师与伙伴身份：色块＋两只眼睛（沿用 dir-2 的头像语言） */
const AV = {
  tutor: { c: "#1F1E1C", e: "white" },      // 默认导师
  guide: { c: "#C8C2E8", e: "round" },      // 引导我
  solve: { c: "#F2B49B", e: "pill" },       // 深度解题
  quiz: { c: "#CADBCF", e: "pill" },        // 出题
  research: { c: "#B9D0E8", e: "dot" },     // 深度研究
  viz: { c: "#E7D2AA", e: "side" },         // 可视化
  reader: { c: "#F4B3C3", e: "round" },     // 阅读导师
  calc: { c: "#F2B49B", e: "pill" },        // 高等数学
  eng: { c: "#B8DCD6", e: "dot" },          // 考研英语
  linear: { c: "#C9DDBD", e: "side" },      // 线性代数
  bio: { c: "#E3C59D", e: "dot" },          // 高一生物
  partner: { c: "#DAD3C4", e: "round" },    // 学习伙伴
  mentor: { c: "#C8C2E8", e: "side" },
};

const USER = { name: "陈一诺", short: "诺", role: "学习者", ws: "考研 2027" };

const NAVS = [
  { k: "home", t: "主页" },
  { k: "chat", t: "聊天" },
  { k: "learn", t: "学习" },
  { k: "read", t: "阅读" },
  { k: "practice", t: "练习" },
  { k: "market", t: "市场" },
];

function topnav(on, opts = {}) {
  const admin = opts.admin;
  return `<header class="topnav">
    <div class="brand">${av("tutor", 30)}<span>DeepTutor</span></div>
    <nav class="navs">${NAVS.map((n) => `<button class="${n.k === on ? "on" : ""}" data-a="nav" data-k="${n.k}">${n.t}</button>`).join("")}<button data-a="more">更多${ic("down", 13)}</button>${admin ? `<button class="on">管理</button>` : ""}</nav>
    <div class="nav-r">
      <button class="wsbtn" data-a="ws">${ic("folder", 16)}<span>${USER.ws}</span>${ic("down", 14)}</button>
      <button class="credit" data-a="toast" data-m="今天还有 3 项复习到期">${ic("clock", 16)}<b>3</b><span class="muted">项到期</span></button>
      <div class="me"><span>${admin ? "周岚" : USER.name}</span><span class="face">${admin ? "岚" : USER.short}</span></div>
    </div>
  </header>`;
}

/* 导航跳到对应原型页 */
const NAV_TO = { home: "home", chat: "chat", learn: "learn", read: "read", practice: "practice", market: "home" };

function toast(msg, ok = true) {
  const box = document.getElementById("toast");
  const t = document.createElement("div");
  t.className = "t";
  t.innerHTML = (ok ? ic("check", 16) : ic("warn", 16)) + `<span>${msg}</span>`;
  box.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

function openModal(html) {
  const m = document.getElementById("modal");
  m.innerHTML = `<div class="box">${html}</div>`;
  m.classList.add("on");
}
function closeModal() {
  document.getElementById("modal").classList.remove("on");
}

function openDrawer(pageEl, html) {
  closeDrawer(pageEl);
  const d = document.createElement("aside");
  d.className = "drawer";
  d.innerHTML = html;
  pageEl.appendChild(d);
}
function closeDrawer(pageEl) {
  (pageEl || document).querySelectorAll(".drawer").forEach((d) => d.remove());
}

const PAGES = {};
let CUR = null;
function go(p) {
  if (!PAGES[p]) return;
  document.querySelectorAll("#proto button[data-p]").forEach((b) => b.classList.toggle("on", b.dataset.p === p));
  document.querySelectorAll(".page").forEach((s) => s.classList.toggle("on", s.id === "pg-" + p));
  const el = document.getElementById("pg-" + p);
  if (!el.dataset.ready) {
    PAGES[p].render(el);
    el.dataset.ready = "1";
  }
  CUR = p;
  try { localStorage.setItem("dt-proto-page", p); } catch (e) { /* 本地文件可能禁用存储 */ }
}

/* 事件委托：每个页面注册自己的 data-a 处理 */
const HANDLERS = {
  go: (b) => go(b.dataset.p),
  nav: (b) => {
    go(NAV_TO[b.dataset.k] || "home");
    if (b.dataset.k === "market") {
      const sec = document.querySelector("#pg-home .sec2");
      document.getElementById("home-body").scrollTo({ top: sec.offsetTop - 10, behavior: "smooth" });
    }
  },
  toast: (b) => toast(b.dataset.m),
  close: () => closeModal(),
  xdrawer: (b) => closeDrawer(b.closest(".page")),
  more: () => openModal(`<h3>更多</h3><p class="muted">不常用的入口收在这里，可以拖回顶部导航。</p>
    <div class="more-grid">${[["users", "伙伴", "和伙伴单聊，或组个群一起讨论"], ["note", "笔记", "块式笔记本，内置 AI 助手"], ["book", "知识库", "上传资料，建索引供导师检索"], ["cards", "书籍", "用你的资料写一本带随堂题的书"], ["list", "我的课程", "加入或创作的课程与课时"], ["flag", "练习集", "成套的题，交卷看成绩"], ["cal", "日历", "日程、提醒与任务时间块"], ["grid", "任务看板", "让任务从想法走到完成"], ["layers", "学习空间", "聊天历史、技能、人格、记忆"]].map((x) => `<button class="more-it" data-a="close">${ic(x[0], 18)}<span><b>${x[1]}</b><br><span class="muted small">${x[2]}</span></span></button>`).join("")}</div>`),
  ws: () => openModal(`<h3>切换学习空间</h3><p class="muted">每个空间有自己的科目、资料和对话，互不混用。</p>
    <div class="lst">${[["考研 2027", "3 门科目，当前"], ["高一下学期", "2 门科目"], ["英语兴趣班", "老师邀请加入"]].map((w, i) => `<div class="li">${ic("folder", 16)}<b style="font-weight:600">${w[0]}</b><span class="muted small">${w[1]}</span>${i === 0 ? '<span class="tag ok" style="margin-left:auto">当前</span>' : '<button class="btn sm ghost" style="margin-left:auto" data-a="close">切换</button>'}</div>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">关闭</button><button class="btn" data-a="close">新建空间</button></div>`),
};

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (b && HANDLERS[b.dataset.a]) {
    HANDLERS[b.dataset.a](b, e);
    return;
  }
  if (e.target.id === "modal") closeModal();
});

window.addEventListener("DOMContentLoaded", () => {
  let p = "home";
  try { p = localStorage.getItem("dt-proto-page") || "home"; } catch (e) { /* ignore */ }
  const hash = location.hash.slice(1);
  if (PAGES[hash]) p = hash;
  go(PAGES[p] ? p : "home");
});
