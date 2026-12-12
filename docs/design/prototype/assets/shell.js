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
const ADMIN_USER = { name: "周岚", short: "岚" };

/* 页面键 → 文件。所有跳转都走 go(键) */
const FILES = {
  index: "index.html", login: "login.html",
  home: "home.html", chat: "chat.html",
  learning: "learning.html", learn: "learn.html", flow: "mastery-new.html",
  read: "read.html", practice: "practice.html", "practice-sets": "practice-sets.html",
  market: "market.html", "market-detail": "market-detail.html",
  books: "books.html", "book-read": "book-read.html",
  notes: "notes.html", kb: "kb.html", space: "space.html",
  partners: "partners.html", calendar: "calendar.html", courses: "courses.html",
  settings: "settings.html", profile: "profile.html",
  admin: "admin.html", mobile: "mobile.html",
};

const NAVS = [
  { k: "home", t: "主页" },
  { k: "chat", t: "聊天" },
  { k: "learning", t: "学习" },
  { k: "read", t: "阅读" },
  { k: "practice", t: "练习" },
  { k: "market", t: "市场" },
];
/* 收在“更多”里的入口 */
const MORE = [
  ["partners", "users", "伙伴", "和伙伴单聊，或组个群一起讨论"],
  ["notes", "note", "笔记", "块式笔记本和收藏夹，内置 AI 助手"],
  ["kb", "book", "知识库", "上传资料，建索引供导师检索"],
  ["books", "cards", "书籍", "用你的资料写一本带随堂题的书"],
  ["courses", "list", "我的课程", "加入或创作的课程与课时"],
  ["practice-sets", "flag", "练习集", "成套的题，交卷看成绩"],
  ["calendar", "cal", "日历与任务", "日程、提醒和任务看板"],
  ["space", "layers", "学习空间", "聊天历史、技能、人格、记忆"],
];
const MORE_KEYS = MORE.map((m) => m[0]);

/* on：当前高亮的导航键；更多里的页面会高亮“更多” */
function topnav(on, opts = {}) {
  const admin = opts.admin;
  const me = admin ? ADMIN_USER : USER;
  const moreOn = MORE_KEYS.includes(on);
  const moreName = moreOn ? MORE.find((m) => m[0] === on)[2] : "更多";
  return `<header class="topnav">
    <button class="brand" data-a="go" data-p="home">${av("tutor", 30)}<span>DeepTutor</span></button>
    <nav class="navs">${NAVS.map((n) => `<button class="${n.k === on ? "on" : ""}" data-a="go" data-p="${n.k}">${n.t}</button>`).join("")}<button class="${moreOn ? "on" : ""}" data-a="more">${moreName}${ic("down", 13)}</button>${admin ? `<button class="${on === "admin" ? "on" : ""}" data-a="go" data-p="admin">管理</button>` : ""}</nav>
    <div class="nav-r">
      ${appearance.toggle()}
      <button class="wsbtn" data-a="ws">${ic("folder", 16)}<span>${USER.ws}</span>${ic("down", 14)}</button>
      ${admin ? "" : `<button class="credit" data-a="go" data-p="practice">${ic("clock", 16)}<b>3</b><span class="muted">项到期</span></button>`}
      <button class="me" data-a="me" data-admin="${admin ? 1 : ""}"><span>${me.name}</span><span class="face">${me.short}</span></button>
    </div>
  </header>`;
}

function toast(msg, ok = true) {
  const box = document.getElementById("toast");
  const t = document.createElement("div");
  t.className = "t";
  t.innerHTML = (ok ? ic("check", 16) : ic("warn", 16)) + `<span>${msg}</span>`;
  box.appendChild(t);
  box.setAttribute("role", "status");
  while (box.children.length > 3) box.firstElementChild.remove();
  let left = 2400, start, timer;
  function resume() {
    start = performance.now();
    timer = setTimeout(() => {
      t.classList.add("out");
      setTimeout(() => t.remove(), 160);
    }, left);
  }
  t.onmouseenter = () => { clearTimeout(timer); left -= performance.now() - start; };
  t.onmouseleave = resume;
  resume();
}

let modalTrigger;
function openModal(html, wide) {
  const m = document.getElementById("modal");
  if (!m.classList.contains("on")) modalTrigger = document.activeElement;
  m.innerHTML = `<div class="box${wide ? " wide" : ""}">${html}</div>`;
  m.setAttribute("role", "dialog");
  m.setAttribute("aria-modal", "true");
  m.setAttribute("aria-label", m.querySelector("h3")?.textContent || "对话框");
  m.tabIndex = -1;
  m.classList.add("on");
  m.focus({preventScroll:true});
}
function closeModal() {
  const m = document.getElementById("modal");
  if (!m.classList.contains("on")) return;
  m.classList.remove("on");
  modalTrigger?.focus({preventScroll:true});
  modalTrigger = null;
}
/* 危险操作确认：onOk 为确认后执行的函数 */
let CONFIRM_FN = null;
function confirmBox(title, body, okText, onOk, danger = true) {
  CONFIRM_FN = onOk;
  openModal(`<h3>${title}</h3><p class="muted">${body}</p><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn ${danger ? "danger" : ""}" data-a="confirm-ok">${okText}</button></div>`);
}

/* 抽屉：挂在 host 上（需要 position:relative 的容器，默认整页） */
function openDrawer(host, html) {
  closeDrawer();
  const d = document.createElement("aside");
  d.className = "drawer";
  d.innerHTML = html;
  (host || document.querySelector(".page")).appendChild(d);
}
function closeDrawer() {
  document.querySelectorAll(".drawer").forEach((d) => d.remove());
}

/* 页面注册与挂载 */
const PAGES = {};
function go(p) {
  const cur = document.body.dataset.page;
  if (p === cur) return;
  if (FILES[p]) location.href = FILES[p];
  else toast("原型里没有这一页", false);
}

const HANDLERS = {
  go: (b) => go(b.dataset.p),
  toast: (b) => toast(b.dataset.m),
  close: () => closeModal(),
  "confirm-ok": () => { closeModal(); if (CONFIRM_FN) CONFIRM_FN(); CONFIRM_FN = null; },
  xdrawer: () => closeDrawer(),
  more: () => openModal(`<h3>更多</h3><p class="muted">不常用的入口收在这里，可以拖回顶部导航。</p>
    <div class="more-grid">${MORE.map((x) => `<button class="more-it" data-a="go" data-p="${x[0]}">${ic(x[1], 18)}<span><b>${x[2]}</b><br><span class="muted small">${x[3]}</span></span></button>`).join("")}</div>`),
  me: (b) => openModal(`<div class="row" style="gap:12px;margin-bottom:14px"><span class="face me-face">${b.dataset.admin ? ADMIN_USER.short : USER.short}</span><div><div style="font-weight:600;font-size:16px">${b.dataset.admin ? ADMIN_USER.name : USER.name}</div><div class="muted small">${b.dataset.admin ? "管理员 · zhoulan@xinghe.edu" : "学习者 · chenyinuo@xinghe.edu"}</div></div></div>
    <div class="more-grid" style="grid-template-columns:1fr">${[["profile", "user", "个人资料", "头像、密码、学习进度和用量"], ["settings", "cpu", "设置", "常规、外观、模型与工具"], ...(b.dataset.admin ? [["admin", "shield", "管理", "用户管理、上架审核、分类和标签"]] : [])].map((x) => `<button class="more-it" data-a="go" data-p="${x[0]}">${ic(x[1], 18)}<span><b>${x[2]}</b><br><span class="muted small">${x[3]}</span></span></button>`).join("")}
    <button class="more-it" data-a="go" data-p="login">${ic("back", 18)}<span><b>退出登录</b></span></button></div>
    <div class="row" style="margin-top:14px;justify-content:space-between">界面主题${appearance.options()}</div>
    <div class="row muted small" style="margin-top:14px;justify-content:space-between"><span>DeepTutor v1.7.3</span><span>已是最新版本</span></div>`),
  ws: () => openModal(`<h3>切换学习空间</h3><p class="muted">每个空间有自己的科目、资料和对话，互不混用。</p>
    <div class="lst">${[["考研 2027", "3 门科目，当前"], ["高一下学期", "2 门科目"], ["英语兴趣班", "从课程加入"]].map((w, i) => `<div class="li">${ic("folder", 16)}<b style="font-weight:600">${w[0]}</b><span class="muted small">${w[1]}</span>${i === 0 ? '<span class="tag ok" style="margin-left:auto">当前</span>' : '<button class="btn sm ghost" style="margin-left:auto" data-a="close">切换</button>'}</div>`).join("")}</div>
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
document.addEventListener("keydown", (e) => {
  const modal = document.querySelector("#modal.on");
  if (e.key === "Escape") {
    if (modal) closeModal(); else closeDrawer();
  }
  if (!modal || e.key !== "Tab") return;
  const focusable = [...modal.querySelectorAll("button,input,textarea,select,a[href],[tabindex]")]
    .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length);
  const index = focusable.indexOf(document.activeElement);
  if (index < 0 || index === (e.shiftKey ? 0 : focusable.length - 1)) {
    e.preventDefault();
    (focusable.at(e.shiftKey ? -1 : 0) || modal).focus();
  }
});

window.addEventListener("DOMContentLoaded", () => {
  // 动态生成的表单也要同步禁用状态，不覆盖控件原有的 disabled。
  const syncDisabled = el => {
    if (el.matches("button.dis:not(:disabled)")) {
      el.dataset.disabledByClass = "true";
      el.disabled = true;
    } else if (el.matches("button[data-disabled-by-class]:not(.dis)")) {
      el.disabled = false;
      delete el.dataset.disabledByClass;
    }
  };
  new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === "attributes") syncDisabled(change.target);
      for (const node of change.addedNodes) {
        if (node.nodeType !== 1) continue;
        syncDisabled(node);
        node.querySelectorAll("button.dis").forEach(syncDisabled);
      }
    }
  }).observe(document.body, {subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
  const p = document.body.dataset.page;
  const el = document.getElementById("pg-" + p);
  if (PAGES[p] && el) PAGES[p].render(el);
  if (!document.querySelector(".theme-toggle")) {
    document.body.insertAdjacentHTML("beforeend", appearance.toggle("standalone"));
  }
  appearance.paint();
  if (el) initMotion(el);
  if (p !== "index") {
    const a = document.createElement("a");
    a.href = "index.html";
    a.className = "proto-dir";
    a.innerHTML = `${ic("grid", 15)}原型目录`;
    document.body.appendChild(a);
  }
});

/* 只在首次挂载时启动。页内筛选、重试、切换会话不会重播。 */
function initMotion(page) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const skip = new URLSearchParams(location.search).has("nofl");
  const bar = document.createElement("div");
  bar.className = "dt-prog";
  bar.setAttribute("aria-hidden", "true");
  bar.innerHTML = "<i></i>";
  document.body.append(bar);
  let busy = false, reset, raf;
  function sync() {
    raf = 0;
    const next = !!document.querySelector('.dt-boot,.lg-skel,.br-skel,[aria-busy="true"]');
    if (busy !== next) {
      busy = next;
      clearTimeout(reset);
      if (busy) {
        bar.className = "dt-prog";
        void bar.offsetWidth;
        bar.classList.add("run");
      } else {
        bar.classList.add("done");
        reset = setTimeout(() => bar.className = "dt-prog", 600);
      }
    }
    document.querySelectorAll(".seg,.tabs").forEach(track);
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(sync); };
  /* 分段可能整块重画，用最近的有 id 容器记住旧滑块位置。 */
  const memo = new Map();
  function track(group) {
    const on = group.querySelector(":scope > button.on");
    if (!on || !on.offsetWidth) {
      if (group.classList.contains("tracked")) group.classList.remove("tracked","sliding");
      return;
    }
    const host = group.closest("[id]") || page;
    const tabs = group.matches(".tabs");
    const key = `${host.id}:${tabs}:${[...host.querySelectorAll(".seg,.tabs")].indexOf(group)}:${on.dataset.a || "mode"}`;
    const pos = tabs ? [on.offsetLeft+8,group.clientHeight-1,on.offsetWidth-16,2] :
      [on.offsetLeft,on.offsetTop,on.offsetWidth,on.offsetHeight];
    const place = values => ["x","y","w","h"].forEach((k,i) => group.style.setProperty("--"+k,values[i]+"px"));
    if (!group.classList.contains("tracked")) {
      place(memo.get(key) || pos);
      group.classList.add("tracked");
      void group.offsetWidth;
      group.classList.add("sliding");
    }
    place(pos);
    memo.set(key,pos);
  }
  new MutationObserver(schedule).observe(document.getElementById("board"), {
    subtree:true,childList:true,attributes:true,attributeFilter:["class","aria-busy"]
  });
  addEventListener("resize",schedule);
  document.fonts.ready.then(schedule);
  if (!skip && !reduced.matches) {
    const slots = page.querySelectorAll(".witem,.sit,.stat,.mcard,.bk-card,.lg-td,.lg-sub,.lg-map,.ps-card,.pr-card,table.tb tbody td,.co-ls,.ln-kc,.kb-card");
    if (slots.length) {
      slots.forEach(slot => slot.classList.add("dt-slot"));
      page.classList.add("dt-boot");
      setTimeout(() => {
        page.classList.remove("dt-boot");
        slots.forEach(slot => slot.classList.remove("dt-slot"));
      },300);
    }
    const title = page.querySelector(".hero h1,.md-hero h1,#lg-h");
    if (title && !title.children.length) {
      title.setAttribute("aria-label",title.textContent);
      title.replaceChildren(...Array.from(title.textContent,(char,i) => {
        const part = document.createElement("span");
        part.className = "dt-letter";
        part.textContent = char;
        part.setAttribute("aria-hidden","true");
        part.style.animationDelay = `${i*45}ms`;
        return part;
      }));
    }
    setTimeout(() => page.querySelectorAll(".hm-sum b,.stat .n").forEach(count),300);
  }
  function count(el) {
    const text = el.textContent;
    if (el.children.length || !/^\d+%?$/.test(text)) return;
    const start = performance.now();
    function tick(now) {
      if (!el.isConnected) return;
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0,(now-start)/700));
      el.textContent = Math.round(parseInt(text,10)*(1-(1-t)**3)) + (text.endsWith("%") ? "%" : "");
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  sync();
  const ask = page.querySelector("#home-ask");
  if (ask && !skip) {
    const original = ask.placeholder;
    const words = [...page.querySelectorAll(".chips .chip")].map(el => el.textContent);
    let w = 0, i = 0, back = false, timer;
    function type() {
      if (!ask.isConnected || !words.length || reduced.matches || document.hidden || ask.value || ask.matches(":focus")) {
        ask.placeholder = original;
        return;
      }
      i += back ? -1 : 1;
      ask.placeholder = "比如：" + words[w].slice(0,i) + (i < words[w].length ? "▍" : "");
      let wait = back ? 28 : 70;
      if (i === words[w].length) { back = true; wait = 2200; }
      if (!i) { back = false; w = (w+1)%words.length; wait = 400; }
      timer = setTimeout(type,wait);
    }
    function restart() { clearTimeout(timer); ask.placeholder = original; timer = setTimeout(type,1200); }
    ask.addEventListener("focus",restart);
    ask.addEventListener("blur",restart);
    document.addEventListener("visibilitychange",restart);
    reduced.addEventListener("change",restart);
    restart();
  }
  document.addEventListener("pointerdown",e => {
    const b = e.target.closest(".btn,.sendbtn,.chip,.opt");
    if (!b || b.matches(":disabled,.dis") || reduced.matches || e.button !== 0) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width,r.height)*2.2;
    const wave = document.createElement("i");
    wave.className = "dt-ripple";
    wave.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
    b.append(wave);
    setTimeout(() => wave.remove(),600);
  });
  let frame;
  page.addEventListener("pointermove",e => {
    if (reduced.matches || e.pointerType !== "mouse") return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const cards = [...page.querySelectorAll(".mcard,.hm-sum > div,.stat")].map(el => [el,el.getBoundingClientRect()]);
      for (const [el,r] of cards) {
        const x = e.clientX-r.left, y = e.clientY-r.top;
        const dist = Math.hypot(Math.max(-x,0,x-r.width),Math.max(-y,0,y-r.height));
        if (dist < 160) {
          el.style.setProperty("--gx",x+"px");
          el.style.setProperty("--gy",y+"px");
        }
        el.style.setProperty("--go",Math.max(0,1-dist/160));
      }
    });
  });
}
