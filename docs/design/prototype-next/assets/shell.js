/* DeepTutor 新原型 · 外壳（第四版：对齐 PawMaaS 控制台）
   页面只写 <div class="page">…</div>；左侧导航、顶部细栏、⌘K、通知、账号菜单、导师抽屉、toast 都由这里生成。
   <body data-page="today" data-crumb="学习|今天" data-ctx="导师抽屉里显示的「正在看」">
   页面里的 .side-toggle 按钮收起/展开右侧栏，状态按页面存 localStorage（dt.side.<page>）。 */
(function () {
  // 主题：默认跟随系统（base.css 的媒体查询负责）；设置里选了浅色/深色时存 dt.theme，写到 <html data-theme>
  // 主题由 <head> 里的 theme.js 负责（DTTheme），这里只接顶栏按钮
  const setTheme = (t) => window.DTTheme.set(t);
  const P = {
    today: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-5h4v5"/>',
    learning: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    book: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    ask: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 21 12z"/>',
    library: '<path d="M5 4h4v16H5zM10 4h4v16h-4z"/><path d="m15.5 5 3.8-.9 3 15.5-3.8.9z"/>',
    market: '<path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z"/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    mine: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    admin: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
    moon: '<path d="M21 12.5A9 9 0 1 1 11.5 3a7 7 0 0 0 9.5 9.5z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    fold: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 10l-2 2 2 2"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M7 7l10 10M17 7 7 17"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    note: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    tutor: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 13c1 1.5 2.2 2.2 3.5 2.2s2.5-.7 3.5-2.2"/><path d="M9.5 9.5h.01M14.5 9.5h.01"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
    megaphone: '<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.2 3.4-5 6.5-5s5.5 1.8 6.5 5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.3 3.5 5"/>',
    eye: '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  };
  const I = (k, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ""}</svg>`;
  const body = document.body, page = body.dataset.page || "";
  // 未开通 AI 的账号：地址加 ?ai=off 进入，本次浏览一直保持；?ai=on 恢复
  const aiq = new URLSearchParams(location.search).get("ai");
  try { if (aiq === "off") sessionStorage.setItem("dt.ai", "off"); if (aiq === "on") sessionStorage.removeItem("dt.ai"); } catch { /* 本地文件可能禁用存储 */ }
  const aiOff = (() => { try { return sessionStorage.getItem("dt.ai") === "off"; } catch { return aiq === "off"; } })();
  body.classList.toggle("ai-off", aiOff);
  const AI_NOTE = `<div class="ai-note">${'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}<div><b>你的账号还没开通 AI</b><p>等管理员开通后，问导师、讲解、出题才能用。课程、资料和错题本照常能用，学习市场里的内容也能直接学。</p><a class="btn btn-outline btn-xs" href="market.html">去学习市场</a></div></div>`;

  const NAV = [
    ["学习", [["today", "今天", "index.html"], ["learning", "我的学习", "learning.html"], ["book", "错题本", "mistakes.html", 6], ["ask", "问导师", "ask.html"], ["library", "资料库", "library.html"]]],
    ["发现", [["market", "学习市场", "market.html"]]],
    ["安排", [["calendar", "日历", "calendar.html"]]],
    ["作者", [["mine", "我做的", "mine.html"]]],
    ["管理", [["admin", "平台管理", "admin.html"]]],
  ];
  const DRAWN = ["login.html", "partners.html", "editor.html", "writing.html", "paper.html", "kb.html", "index.html", "learning.html", "study.html", "mistakes.html", "ask.html", "library.html", "market.html", "calendar.html", "mine.html", "settings.html", "admin.html"];

  const crumb = (body.dataset.crumb || "").split("|").filter(Boolean);
  const crumbHtml = crumb.map((c, i) => {
    const [t, h] = c.split(">");
    if (i === crumb.length - 1) return `<b>${t}</b>`;
    return (h ? `<a href="${h}">${t}</a>` : `<span>${t}</span>`) + I("chev");
  }).join("");

  const sb = `
  <aside class="sb" aria-label="导航">
    <div class="sb-head"><a class="brand" href="index.html"><img src="../../../web/public/logo-ver2.png" alt=""><span>Deep<em>Tutor</em></span></a></div>
    <nav class="sb-nav">${NAV.map(([g, items]) => `<div class="sb-gt"><span class="sb-label">${g}</span></div>` + items.map(([k, t, h, b]) =>
      `<a class="sb-item ${k === page ? "on" : ""}" href="${h}" data-tip="${t}" ${k === page ? 'aria-current="page"' : ""}>${I(k)}<span class="sb-label">${t}</span>${b ? `<span class="badge" aria-label="${b} 道到期">${b}</span>` : ""}${k === "ask" && aiOff ? `<span class="lock" title="还没开通">${I("lock")}</span>` : ""}</a>`).join("")).join("")}</nav>
    ${aiOff ? `<div class="sb-ai">${I("lock")}<span class="sb-label">AI 还没开通，<a href="ask.html">看说明</a></span></div>` : ""}
    <div class="sb-foot">
      <a class="sb-item ${page === "settings" ? "on" : ""}" href="settings.html" data-tip="设置">${I("settings")}<span class="sb-label">设置</span></a>
      <button class="sb-item collapse-btn" data-tip="展开导航">${I("fold")}<span class="sb-label">折叠导航</span></button>
      <button class="sb-user" id="meBtn" aria-haspopup="menu"><span class="avatar">林</span><span class="who"><b>林知远</b><span>学习者 · 管理员</span></span></button>
    </div>
  </aside><div class="sb-mask"></div>`;

  const top = `
  <header class="topbar">
    <button class="ib menu-btn" aria-label="打开导航">${I("menu")}</button>
    <nav class="crumb" aria-label="位置">${crumbHtml}</nav>
    <button class="gsearch" id="gs">${I("search")}<span>搜课程、知识点、笔记，或跳到任何页</span><kbd>⌘K</kbd></button>
    <a class="pill use" href="settings.html#model" title="今天的 AI 用量，明早 6 点恢复"><span class="l">今日用量</span><span class="mbar"><i style="width:62%"></i></span><b>62%</b></a>
    <button class="pill ask-pill" id="askBtn" title="问导师（⌘J）">${I("tutor")}<span class="lbl">问导师</span></button>
    <button class="ib theme-toggle" id="themeBtn"></button>
    <button class="ib" id="ntfBtn" aria-label="通知，2 条未读">${I("bell")}<span class="dot"></span></button>
  </header>`;

  const ACTIONS = [["接着学：两个重要极限", "study.html", "route", "学习路线 · 第 3 关"], ["复习 6 道到期错题", "mistakes.html", "book", "错题本"], ["开始新的学习", "learning.html#new", "plus", "让导师排一条学习路线"], ["导入资料", "library.html#import", "upload", "资料库"], ["问导师", "ask.html", "tutor", "新对话"]];
  const GO = [["今天", "index.html", "today"], ["我的学习", "learning.html", "learning"], ["错题本", "mistakes.html", "book"], ["问导师", "ask.html", "ask"], ["学习伙伴", "partners.html", "users"], ["资料库", "library.html", "library"], ["学习市场", "market.html", "market"], ["日历", "calendar.html", "calendar"], ["我做的", "mine.html", "mine"], ["设置", "settings.html", "settings"], ["导师记得的事", "settings.html#memory", "settings"], ["平台管理", "admin.html", "admin"]];
  const FIND = [["两个重要极限", "study.html", "route", "知识点 · 高等数学"], ["导数入门十分钟", "learning.html#course", "learning", "课程 · 在学"], ["高等数学-函数与极限.md", "library.html", "file", "资料"], ["极限计算专项", "market.html", "market", "学习市场 · 210 人在学"]];
  const extra = `
  <div class="cmdk-mask" id="cmdk" role="dialog" aria-label="搜索"><div class="cmdk"><input id="cmdkIn" placeholder="搜课程、知识点、笔记，或输入想做的事">
    <div class="lst"><div class="gl">常用</div>${ACTIONS.map((a) => `<a href="${a[1]}">${I(a[2])}${a[0]}<small>${a[3]}</small></a>`).join("")}
    <div class="gl">内容</div>${FIND.map((a) => `<a href="${a[1]}">${I(a[2])}${a[0]}<small>${a[3]}</small></a>`).join("")}
    <div class="gl">页面</div>${GO.map((a) => `<a href="${a[1]}">${I(a[2])}${a[0]}</a>`).join("")}</div></div></div>
  <div class="menu" id="meMenu" role="menu"><div class="mh"><b>林知远</b><span>考研数学一 · lin@example.com</span></div>
    <a href="settings.html#profile" role="menuitem">${I("user")}个人资料</a><a href="settings.html" role="menuitem">${I("settings")}设置<small>外观、语言</small></a><a href="settings.html#memory" role="menuitem">${I("tutor")}导师记得的事</a><hr><a href="login.html" role="menuitem">${I("logout")}退出登录</a></div>
  <div class="menu" id="ntfMenu" role="menu" style="width:320px"><div class="mh"><b>通知</b><span>2 条未读</span></div>
    <a class="ntf" href="mistakes.html"><b>6 道错题今天到期</b><small>做对的往后推，做错的明天再来 · 07:00</small></a>
    <a class="ntf" href="mine.html"><b>「特征值十讲」还在审核</b><small>通常一天内有结果 · 昨天</small></a>
    <a class="ntf" href="learning.html"><b>导师排好了「线性代数」学习路线</b><small>12 月 20 日</small></a></div>
  <div class="drawer-mask" id="dmask"></div>
  <aside class="drawer" id="drawer" aria-label="问导师"><div class="dh"><span class="avatar" style="width:28px;height:28px">${I("tutor")}</span><h3>问导师</h3><a class="btn btn-ghost btn-xs" href="ask.html">打开完整对话</a><button class="ib" id="dX" aria-label="关闭">${I("close")}</button></div>
    <div class="dctx">正在看：${body.dataset.ctx || "这一页"}，导师会带上它。</div><div class="thread" id="dThread"></div><div class="dfoot" id="dFoot"></div></aside>
  <div class="toast" id="toast" role="status"></div>`;

  // 组装：把页面原有内容放进主栏
  const pageEl = document.querySelector(".page");
  const con = document.createElement("div"); con.className = "console" + (localStorage.getItem("dt.sb") === "1" ? " collapsed" : "");
  con.innerHTML = sb + `<div class="cmain">${top}</div>`;
  body.prepend(con);
  con.querySelector(".cmain").appendChild(pageEl);
  // 手机底栏：五个主入口（学习市场从今天、我的学习进，或用搜索）
  const TABS = [["today", "今天", "index.html"], ["learning", "我的学习", "learning.html"], ["book", "错题本", "mistakes.html"], ["ask", "问导师", "ask.html"], ["library", "资料库", "library.html"]];
  con.querySelector(".cmain").insertAdjacentHTML("beforeend", `<nav class="tabbar" aria-label="主入口">${TABS.map(([k, t, h]) => `<a href="${h}" class="${k === page ? "on" : ""}" ${k === page ? 'aria-current="page"' : ""}>${I(k)}<span>${t}</span>${k === "book" ? '<em aria-label="6 道到期">6</em>' : ""}</a>`).join("")}</nav>`);
  body.insertAdjacentHTML("beforeend", extra);

  const $ = (s) => document.querySelector(s);
  function toast(m) { const t = $("#toast"); t.innerHTML = I("check") + m; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2400); }

  // 导航折叠 / 抽屉
  con.querySelector(".collapse-btn").addEventListener("click", () => { con.classList.toggle("collapsed"); localStorage.setItem("dt.sb", con.classList.contains("collapsed") ? "1" : "0"); });
  con.querySelector(".menu-btn").addEventListener("click", () => body.classList.add("sb-open"));
  con.querySelector(".sb-mask").addEventListener("click", () => body.classList.remove("sb-open"));

  // 菜单
  function popMenu(btn, m, below) {
    const open = !m.classList.contains("on");
    document.querySelectorAll(".menu").forEach((x) => x.classList.remove("on"));
    if (!open) return;
    m.classList.add("on");
    const r = btn.getBoundingClientRect();
    if (below) { m.style.top = r.bottom + 6 + "px"; m.style.left = Math.max(8, r.right - m.offsetWidth) + "px"; m.style.bottom = "auto"; }
    else { m.style.left = Math.min(r.left, innerWidth - m.offsetWidth - 8) + "px"; m.style.bottom = innerHeight - r.top + 6 + "px"; m.style.top = "auto"; }
  }
  $("#meBtn").addEventListener("click", (e) => { e.stopPropagation(); popMenu(e.currentTarget, $("#meMenu")); });
  // 顶栏主题按钮：深色时显示太阳（点了变浅色），浅色时显示月亮
  const tb = $("#themeBtn");
  const paintTb = () => { const dark = document.documentElement.dataset.theme === "dark"; tb.innerHTML = I(dark ? "sun" : "moon"); tb.title = dark ? "切换到浅色" : "切换到深色"; tb.setAttribute("aria-label", tb.title); };
  tb.addEventListener("click", () => window.DTTheme.toggle());
  window.DTTheme.onChange(paintTb); paintTb();
  $("#ntfBtn").addEventListener("click", (e) => { e.stopPropagation(); popMenu(e.currentTarget, $("#ntfMenu"), true); e.currentTarget.querySelector(".dot")?.remove(); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".menu")) document.querySelectorAll(".menu").forEach((x) => x.classList.remove("on")); });

  // ⌘K
  const ck = $("#cmdk"), ci = $("#cmdkIn");
  const openK = () => { ck.classList.add("on"); ci.value = ""; ci.dispatchEvent(new Event("input")); setTimeout(() => ci.focus(), 0); };
  $("#gs").addEventListener("click", openK);
  ck.addEventListener("click", (e) => { if (e.target === ck) ck.classList.remove("on"); });
  ci.addEventListener("input", () => { const q = ci.value.trim(); ck.querySelectorAll(".lst a").forEach((a) => (a.style.display = !q || a.textContent.includes(q) ? "" : "none")); });

  // 导师抽屉
  const openD = () => { body.classList.add("drawer-open"); setTimeout(() => $("#dFoot textarea")?.focus(), 50); };
  const closeAll = () => { body.classList.remove("drawer-open", "sheet-on", "sb-open"); ck.classList.remove("on"); document.querySelectorAll(".menu,.modal-mask").forEach((x) => x.classList.remove("on")); };
  $("#askBtn").addEventListener("click", openD);
  $("#dX").addEventListener("click", () => body.classList.remove("drawer-open"));
  $("#dmask").addEventListener("click", closeAll);
  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === "k") { e.preventDefault(); openK(); }
    if ((e.metaKey || e.ctrlKey) && k === "j") { e.preventDefault(); openD(); }
    if (e.key === "Escape") closeAll();
  });

  // 右侧栏开关（窄屏时改为从底部弹出）
  const narrow = () => matchMedia("(max-width: 1080px)").matches;
  const sKey = "dt.side." + page;
  if (localStorage.getItem(sKey) === "0") body.classList.add("side-off");
  document.querySelectorAll(".side-toggle").forEach((b) => {
    if (!b.innerHTML.trim()) b.innerHTML = I("panel");
    b.setAttribute("aria-pressed", !body.classList.contains("side-off"));
    b.addEventListener("click", () => {
      if (narrow()) { body.classList.toggle("sheet-on"); return; }
      body.classList.toggle("side-off");
      localStorage.setItem(sKey, body.classList.contains("side-off") ? "0" : "1");
      document.querySelectorAll(".side-toggle").forEach((x) => x.setAttribute("aria-pressed", !body.classList.contains("side-off")));
    });
  });
  document.querySelectorAll(".dclose").forEach((b) => b.addEventListener("click", () => body.classList.remove("sheet-on")));
  const openSheet = () => { if (narrow()) body.classList.add("sheet-on"); };

  // 还没画的页
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]"); if (!a) return;
    const f = a.getAttribute("href").split("#")[0];
    if (f && f.endsWith(".html") && !DRAWN.includes(f)) { e.preventDefault(); toast("这一页还没画"); }
    // 只写了 # 的链接是还没画的去处（编辑内容、退出登录等），别让用户点了没反应
    if (a.getAttribute("href") === "#") { e.preventDefault(); if (!a.dataset.silent) toast("这一页还没画"); }
  });

  // 对话：DT.chat(容器, { msgs:[["t"|"m", 文字, 引用?]], quick:[...], ref, ask, reply, placeholder })
  function chat(threadEl, footEl, o) {
    if (aiOff) { threadEl.innerHTML = AI_NOTE; footEl.innerHTML = ""; return; }
    const who = `<span class="who">${I("tutor")}</span>`;
    const row = (m) => m[0] === "t" ? `<div class="msg">${who}<div class="bd">${m[1]}</div></div>` : `<div class="msg mine"><div class="bd">${m[2] ? `<span class="quote">${m[2]}</span>` : ""}${m[1]}</div></div>`;
    threadEl.innerHTML = o.msgs.map(row).join("") + (o.quick ? `<div class="quick">${o.quick.map((q) => `<button class="btn btn-outline btn-xs">${q}</button>`).join("")}</div>` : "");
    footEl.innerHTML = `<div class="composer">${o.ref ? `<span class="ref">引用：${o.ref}</span>` : ""}<textarea placeholder="${o.placeholder || "问导师，会带上你正在看的内容"}" aria-label="问导师"></textarea>
      <div class="cr"><span class="tag">通用模型</span><span class="mfg" style="font-size:12px;margin-left:auto">Enter 发送</span><button class="btn btn-primary btn-xs send">发送</button></div></div>`;
    const ta = footEl.querySelector("textarea");
    const send = (txt) => {
      const t = txt || ta.value.trim() || o.ask || "能再举一个例子吗？";
      threadEl.querySelector(".quick")?.remove();
      threadEl.insertAdjacentHTML("beforeend", row(["m", t]) + `<div class="msg wait">${who}<span class="typing" aria-label="导师正在想"><i></i><i></i><i></i></span></div>`);
      ta.value = ""; threadEl.scrollTop = threadEl.scrollHeight;
      setTimeout(() => { threadEl.querySelector(".wait").outerHTML = row(["t", o.reply || "好。换一个：lim(x→0) tan x / x 也是 1，因为 tan x = sin x / cos x，而 cos x 趋于 1。"]); threadEl.scrollTop = threadEl.scrollHeight; }, 1100);
    };
    footEl.querySelector(".send").addEventListener("click", () => send());
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    threadEl.querySelectorAll(".quick button").forEach((b) => b.addEventListener("click", () => send(b.textContent)));
  }
  chat($("#dThread"), $("#dFoot"), { msgs: [["t", body.dataset.hello || "在看什么卡住了？直接问，我知道你学到哪、错在哪。"]], quick: body.dataset.quick ? body.dataset.quick.split("|") : ["这一页该先做什么", "帮我定今天的计划"] });

  // 原型状态切换
  document.querySelectorAll(".proto button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".proto button").forEach((x) => x.classList.toggle("on", x === b));
    body.dataset.state = b.dataset.s;
  }));
  // 分段控件
  document.querySelectorAll(".seg:not([data-own])").forEach((g) => g.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => g.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)))));
  // 图标占位：<i data-i="file"></i>
  document.querySelectorAll("[data-i]").forEach((e) => (e.outerHTML = I(e.dataset.i)));

  window.DT = { aiOff, AI_NOTE, setTheme, I, toast, chat, openSheet, openDrawer: openD, narrow };
})();
