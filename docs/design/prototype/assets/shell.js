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
  library:"library.html", lesson:"lesson.html", reports:"reports.html",
};

/* 导航与层级见 docs/design/spec/navigation-and-layout.md：主区三项、学习方式四项、我的资料两项，每个去处只出现一次。 */
const NAVS = [
  { k:"home", t:"学习桌", short:"学习桌", icon:"home", children:[] },
  { k:"learning", t:"我的学习", short:"在学", icon:"layers", children:["learn","lesson","flow","courses","reports"] },
  { k:"market", t:"学习市场", short:"市场", icon:"grid", children:["market-detail"] },
];
const MATERIALS = [
  { k:"notes", t:"笔记", icon:"edit", children:["library"] },
  { k:"kb", t:"知识库", icon:"book", children:[] },
];
const SURFACES = {
  home:"学习桌", learning:"我的学习", library:"资料与笔记", market:"学习市场",
  practice:"练习与错题", chat:"问导师", learn:"学习大纲", lesson:"随堂学习", flow:"制定学习计划",
  read:"精读资料", books:"我的书架", "book-read":"读书", notes:"笔记", kb:"知识库",
  partners:"学习伙伴", calendar:"学习日历", courses:"我的课程", reports:"学习报告", "practice-sets":"整套练习",
  "market-detail":"内容介绍", space:"学习记录与工具", settings:"设置", profile:"个人资料", admin:"平台管理",
};
const MASTERY="learning#plan";
const STUDY_WAYS=[
  {key:"books",icon:"cards",name:"书籍",hint:"读一本书",pages:["books","book-read"]},
  {key:MASTERY,icon:"target",name:"精通之路",hint:"按知识点闯关",pages:["flow","learn"]},
  {key:"practice",icon:"check",name:"练习",hint:"做题与订正",pages:["practice","practice-sets"]},
  {key:"read",icon:"book",name:"沉浸式阅读",hint:"精读资料",pages:["read"]},
];
function studyHref(key){
  const [page,hash]=key.split("#");
  return FILES[page]+(hash?"#"+hash:"");
}
Object.assign(SURFACES,{flow:"新建精通目标",read:"沉浸式阅读",books:"书籍"});
function studyWays(){
  return `<nav class="study-ways" aria-label="学习方式">${STUDY_WAYS.map(way=>
    `<a href="${studyHref(way.key)}" title="${way.name}" aria-label="${way.name}" data-way="${way.key}">
      ${ic(way.icon,19)}<span><b>${way.name}</b><small>${way.hint}</small></span>
    </a>`).join("")}</nav>`;
}
function syncNavigation(){
  const page=document.body.dataset.page;
  const way=STUDY_WAYS.find(item=>item.pages.includes(page)||item.key===page+location.hash);
  const parent=[...NAVS,...MATERIALS].find(n=>n.k===page) || [...NAVS,...MATERIALS].find(n=>n.children.includes(page));
  document.querySelectorAll(".rail a[data-section],a[data-way]").forEach(link=>{
    const active=way?link.dataset.way===way.key:parent&&link.dataset.section===parent.k;
    if(active) link.setAttribute("aria-current","page"); else link.removeAttribute("aria-current");
  });
  const title=document.querySelector(".trail strong");
  if(title)title.textContent=page==="learning"&&location.hash==="#plan"?"精通之路":SURFACES[page];
}
addEventListener("hashchange",syncNavigation);
const surfaceLink=(p,label=SURFACES[p])=>`<a href="${FILES[p]}">${label}</a>`;
const isIntroduction=()=>document.body.dataset.page==="home"&&new URLSearchParams(location.search).get("start")==="new";
function coverFor(key) {
  return ({eng:"language",linear:"matrix",calc:"calculus",viz:"matrix",research:"data",quiz:"calculus",partner:"data",mentor:"language",solve:"calculus"})[key]||"matrix";
}

function topnav(on, opts = {}) {
  const page=document.body.dataset.page;
  const group=[...NAVS,...MATERIALS].find(n=>n.k===page) || [...NAVS,...MATERIALS].find(n=>n.children.includes(page));
  const admin = opts.admin;
  const me = admin ? ADMIN_USER : USER;
  return `<header class="topnav">
    <aside class="rail">
      <a class="brand" href="home.html" aria-label="DeepTutor 学习桌">${av("tutor",34)}<span>DeepTutor</span></a>
      <button class="wsbtn" data-a="ws" title="切换学习空间">${ic("folder",17)}<span>${USER.ws}</span>${ic("down",14)}</button>
      <nav class="navs" aria-label="主导航">${NAVS.map(n=>`<a href="${FILES[n.k]}" title="${n.t}" data-section="${n.k}">${ic(n.icon,19)}<span>${n.t}</span><small>${n.short}</small></a>`).join("").replace('<a href="market.html"',`<a class="tab-only" href="chat.html#new" data-section="chat">${ic("chat",19)}<span>问导师</span><small>问导师</small></a><a href="market.html"`)}<button class="tab-only" data-a="menu" aria-label="打开菜单">${ic("list",19)}<small>菜单</small></button></nav>
      <div class="rail-ways"><h3>学习方式</h3>${studyWays()}</div>
      <div class="rail-ways rail-materials"><h3>我的资料</h3><nav class="navs" aria-label="我的资料">${MATERIALS.map(n=>`<a href="${FILES[n.k]}" title="${n.t}" data-section="${n.k}">${ic(n.icon,19)}<span>${n.t}</span></a>`).join("")}</nav></div>
      <div class="rail-foot">${admin?surfaceLink("admin",ic("shield")+"平台管理"):""}
        ${surfaceLink("calendar",ic("cal")+"学习日历")}
        ${surfaceLink("settings",ic("cpu")+"设置")}
      </div>
    </aside>
    <div class="trail">${group&&group.k!==page?surfaceLink(group.k)+ic("chev",14):!group?surfaceLink("home","学习桌")+ic("chev",14):""}<strong>${SURFACES[page]}</strong></div>
    <div class="nav-r">
      <button class="ibtn launch" data-a="more" aria-label="搜索学习内容" title="搜索学习内容">${ic("search",18)}</button>
      ${appearance.toggle()}
      ${page==="chat"?"":`<a class="mentor-link" href="chat.html#new">${ic("chat",16)}问导师</a>`}
      <button class="me" data-a="me" ${admin ? 'data-admin="1"' : ""} aria-label="${me.name}的账号"><span class="face">${me.short}</span></button>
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
  if (p === cur && !location.hash) return;
  if (p && FILES[p.split("#")[0]]) location.href = studyHref(p);
  else toast("原型里没有这一页", false);
}

const HANDLERS = {
  go: (b) => go(b.dataset.p),
  toast: (b) => toast(b.dataset.m),
  close: () => closeModal(),
  "confirm-ok": () => { closeModal(); if (CONFIRM_FN) CONFIRM_FN(); CONFIRM_FN = null; },
  xdrawer: () => closeDrawer(),
  more: () => {
    const items = [
      ["lesson","隐函数与参数方程求导","高等数学 · 短课"],
      ["book-read","线性代数：从几何看矩阵","书籍 · 第 3 章"],
      ["read","植物会“感知”吗？","英语阅读 · Unit 3"],
      ["notes","第 2 章 导数","笔记 · 高等数学"],
      ["practice#wrong","订正做错的题","错题与解析"],
      ["library","读自己的文件","教材 PDF 文章 导入资料"],
      ["market","找现成的课","学习市场"],
      [MASTERY,"精通之路","知识点地图与学习计划"],
      ["flow","新建精通目标","安排学习计划"],
      ...Object.entries(SURFACES).filter(([key])=>key!=="admin"||document.querySelector(".me[data-admin]")).map(([k,t])=>[k,t,"前往"+t])
    ];
    openModal(`<h3>搜索学习内容</h3><input class="inp" type="search" id="jump-q" placeholder="搜课名、笔记、知识点或想做的事" aria-label="搜索学习内容">
      <div class="search-hits"></div><div class="mfoot"><button class="btn ghost" data-a="close">关闭</button></div>`);
    const input = document.getElementById("jump-q");
    const list=document.querySelector(".search-hits");
    const search=()=>{
      const q=input.value.trim().toLowerCase();
      const matches=items.filter(item=>item.join(" ").toLowerCase().includes(q)).slice(0,q?6:4);
      list.innerHTML=matches.map(([key,title,description])=>{
        return `<a href="${studyHref(key)}">${title}<small>${description}</small></a>`;
      }).join("");
      if(q) list.insertAdjacentHTML("beforeend",`<a href="market.html?q=${encodeURIComponent(q)}">去学习市场搜索${ic("chev",15)}</a>`);
    };
    input.addEventListener("input",search);
    list.addEventListener("click",closeModal);
    search();
    input.addEventListener("keydown", e => {
      if (!e.isComposing && e.key === "Enter") list.querySelector("a")?.click();
    });
    input.focus();
  },
  menu: () => openModal(`<h3>菜单</h3><div class="search-hits">${[
      ...STUDY_WAYS.map(way=>[studyHref(way.key),way.name,way.hint]),
      ...MATERIALS.map(n=>[FILES[n.k],n.t,"我的资料"]),
      [FILES.calendar,"学习日历","什么时候到期"],[FILES.settings,"设置","模型、工具和偏好"],
    ].map(([href,title,hint])=>`<a href="${href}">${title}<small>${hint}</small></a>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">关闭</button></div>`),
  me: (b) => openModal(`<div class="row" style="gap:12px;margin-bottom:14px"><span class="face me-face">${b.dataset.admin ? ADMIN_USER.short : USER.short}</span><div><div style="font-weight:600;font-size:16px">${b.dataset.admin ? ADMIN_USER.name : USER.name}</div><div class="muted small">${b.dataset.admin ? "管理员 · zhoulan@xinghe.edu" : "学习者 · chenyinuo@xinghe.edu"}</div></div></div>
    <div class="more-grid" style="grid-template-columns:1fr">${[["profile", "user", "个人资料", "头像、密码、学习进度和用量"], ["space", "layers", "学习空间", "学习记录、记忆和工具"], ["settings", "cpu", "设置", "常规、外观、模型与工具"]].map((x) => `<button class="more-it" data-a="go" data-p="${x[0]}">${ic(x[1], 18)}<span><b>${x[2]}</b><br><span class="muted small">${x[3]}</span></span></button>`).join("")}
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
  if (!modal && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && document.querySelector(".topnav") &&
      !e.target.isContentEditable && !e.target.matches("input,textarea")) {
    e.preventDefault();
    HANDLERS.more();
  }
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

/* 账号还没开通 AI 时（?ai=off 打开，?ai=on 关闭，本次浏览内记住）：带锁入口照旧显示，
   左栏一条统一说明；进到要用 AI 的页面时显示「等管理员开通」。见 spec/decisions.md 2026-12-22。 */
const AI_LOCKED_PAGES=["learning","learn","lesson","flow","books","book-read","practice","practice-sets","read","chat","partners"];
function aiOff(){
  const q=new URLSearchParams(location.search).get("ai");
  if(q==="off")sessionStorage.setItem("proto-ai-off","1");
  if(q==="on")sessionStorage.removeItem("proto-ai-off");
  return sessionStorage.getItem("proto-ai-off")==="1";
}
function applyAiOff(el,p){
  if(!aiOff())return;
  el.querySelectorAll('.rail a[data-section="learning"],.rail .study-ways a').forEach(a=>{
    a.classList.add("locked");a.removeAttribute("href");a.setAttribute("aria-disabled","true");
    a.title="要等管理员开通 AI";a.insertAdjacentHTML("beforeend",`<i class="lock">${ic("lock",12)}</i>`);
  });
  el.querySelector(".rail-materials")?.insertAdjacentHTML("afterend",`<div class="rail-lock-note" role="note"><b>${ic("lock",12)}AI 功能还没开通</b>带锁的入口要用到 AI，管理员给你的账号开通后就能用。学习市场和笔记现在就能用。</div>`);
  if(!AI_LOCKED_PAGES.includes(p))return;
  [...el.children].forEach(c=>{ if(!c.matches("header.topnav")) c.hidden=true; });
  el.insertAdjacentHTML("beforeend",`<div class="pbody ai-locked"><div class="card ai-locked-card">
    <span class="ai-locked-ic">${ic("lock",20)}</span><h2>等管理员开通</h2>
    <p class="muted">这部分要用到 AI，你的账号还没开通。请联系管理员开通，开通后这里就能直接使用。</p>
    <a class="btn ghost" href="market.html">先去逛逛学习市场</a></div></div>`);
}

/* 「我的学习」下面的页面在左栏展开成子项（2026-12-22 用户选定方案 C）：顶栏只写现在在哪，
   不再并排列兄弟页。只在进入这一区域时展开；第一项「概览」就是区域首页。
   原型没有单独的「我的科目」页（科目卡片在「我的学习」里），这一项只作占位。 */
const RAIL_CHILDREN={learning:["learning","courses","subjects","reports"]};
const CHILD_LABEL={learning:"概览",courses:"我的课程",subjects:"我的科目",reports:"学习报告"};
const childHref=k=>FILES[k]||({subjects:"learning.html"})[k];
/* 父项带锁（账号没开通 AI）时子项一直列出、去掉「概览」，因为课程和报告不用 AI。 */
function applyRailChildren(el){
  const p=document.body.dataset.page;
  Object.entries(RAIL_CHILDREN).forEach(([area,kids])=>{
    const parent=el.querySelector(`.rail .navs a[data-section="${area}"]:not(.tab-only)`);
    if(!parent)return;
    const locked=parent.classList.contains("locked");
    if(!locked&&!kids.includes(p))return;
    parent.removeAttribute("aria-current");
    parent.insertAdjacentHTML("afterend",`<div class="rail-children" role="group" aria-label="${SURFACES[area]}">${kids.filter(k=>!(locked&&k===area)).map(k=>`<a href="${childHref(k)}" ${k===p?'aria-current="page"':""}>${CHILD_LABEL[k]}</a>`).join("")}</div>`);
  });
}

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
  syncNavigation();
  if (el) applyAiOff(el, p);
  if (el) applyRailChildren(el, p);
  if (el) setupCompactPanels(el,p);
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

// Keep the original panels mounted so reading position and drafts survive a switch.
function setupCompactPanels(page,key) {
  const labels = {
    chat:["对话列表","对话","资料与小老师"], read:["目录","正文","阅读伙伴"],
    "book-read":["章节","正文","本页导师"], notes:["页面","笔记","Dito"],
    courses:["课程列表","当前课程"], learn:["科目","学习"], partners:["伙伴列表","会话"],
    "practice-sets":["练习集分类","练习集"], space:["分类","学习空间"],
    calendar:["日程","日历"], settings:["设置分类","设置"], admin:["管理菜单","管理"],
  }[key];
  const wrap=page.querySelector(":scope > :is(.bwrap,.cwrap)");
  if (!labels || !wrap) return;
  const bar=document.createElement("nav");
  bar.className="panel-nav";
  bar.setAttribute("aria-label","切换区域");
  wrap.before(bar);
  const show = index => {
    wrap.dataset.panel=index;
    [...bar.children].forEach((button,i)=>button.setAttribute("aria-pressed",String(index===i)));
  };
  labels.forEach((label,i)=>{
    const button=document.createElement("button");
    button.textContent=label;
    button.onclick=()=>show(i);
    bar.append(button);
  });
  show(1);
  wrap.addEventListener("click",event=>{
    if (!bar.offsetWidth) return;
    const item=event.target.closest("[data-a]");
    if (!item) return;
    if (item.matches("[data-a=ch-page],[data-a=ch-mentor]")) show(2);
    else if(item.matches(".sit,.bl-it,.nt-node,.br-pg,.ch-hit,.side button[data-k],[data-a=ch-new]")) show(1);
  },true);
}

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
