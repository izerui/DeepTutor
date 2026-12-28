/* DeepTutor 原型 · 外壳：左侧导航、顶部细栏、⌘K、通知和后台任务、账号菜单、导师抽屉、原型状态条。
   页面只写 <div class="page">…</div>。通用的动效、弹窗、分页等在 ui.js（window.DT）。
   <body data-page="today" data-crumb="学习|今天" data-ctx="导师抽屉里显示的「正在看」"
         data-state="ready" data-empty="还没有…|说明" data-err="……没加载出来|说明">
   打开页面先按真实版式出占位和顶部细进度条，约 0.3 秒后内容整块出现、读数滚上去；切换原型状态时同一套占位。 */
(function () {
  const D = window.DT, { I, $, $$, esc, el, nav, pop, store } = D;
  const body = document.body, page = body.dataset.page || "";
  if (["learning", "library", "mine", "admin"].includes(page)) {
    const tabs = $(".ph + .tabs");
    if (tabs) {
      const heading = tabs.previousElementSibling;
      const group = el('<div class="area-head"></div>');
      heading.before(group);
      group.append(heading, tabs);
    }
  }

  /* ───────── 未开通 AI 的账号：?ai=off 进入，本次浏览一直保持；?ai=on 恢复 ───────── */
  const aiq = new URLSearchParams(location.search).get("ai");
  try { if (aiq === "off") sessionStorage.setItem("dt.ai", "off"); if (aiq === "on") sessionStorage.removeItem("dt.ai"); } catch { /* 本地文件可能禁用存储 */ }
  const aiOff = (() => { try { return sessionStorage.getItem("dt.ai") === "off"; } catch { return aiq === "off"; } })();
  body.classList.toggle("ai-off", aiOff);
  const AI_NOTE = `<div class="ai-note">${I("lock")}<div><b>你的账号还没开通 AI</b><p>等管理员开通后，问导师、讲解、出题才能用。课程、资料和错题本照常能用，学习市场里的内容也能直接学。</p><a class="btn btn-outline btn-xs" href="market.html">去学习市场</a></div></div>`;

  /* ───────── 导航 ───────── */
  const NAV = [
    ["学习", [["today", "今天", "index.html"], ["learning", "我的学习", "learning.html"], ["book", "错题本", "mistakes.html", 6], ["ask", "问导师", "ask.html"], ["library", "资料库", "library.html"]]],
    ["发现", [["market", "学习市场", "market.html"]]],
    ["安排", [["calendar", "日历", "calendar.html"]]],
    ["作者", [["mine", "我做的", "mine.html"]]],
    ["管理", [["admin", "平台管理", "admin.html"]]],
  ];
  const DRAWN = ["login", "partners", "editor", "writing", "paper", "kb", "index", "learning", "study", "mistakes", "ask", "library", "market", "calendar", "mine", "settings", "admin"].map((x) => x + ".html");
  const cur = { mistakes: "book" }[page] || page;
  const crumb = (body.dataset.crumb || "").split("|").filter(Boolean);
  const crumbHtml = (list) => list.map((c, i) => { const [t, h] = c.split(">"); return i === list.length - 1 ? `<b aria-current="page">${t}</b>` : (h ? `<a href="${h}">${t}</a>` : `<span>${t}</span>`) + I("chev"); }).join("");

  const sb = `
  <aside class="sb" id="sb" aria-label="导航">
    <div class="sb-head"><a class="brand" href="index.html"><img src="../../../web/public/logo-ver2.png" alt=""><span>Deep<em>Tutor</em></span></a><button type="button" class="ib sb-close" aria-label="关闭导航">${I("close")}</button></div>
    <nav class="sb-nav" id="sbNav"><i class="sb-ink" aria-hidden="true"></i>${NAV.map(([g, items]) => `<div class="sb-gt ${g === "管理" ? "sect" : ""}"><span class="sb-label">${g}</span></div>` + items.map(([k, t, h, b]) =>
      `<a class="sb-item ${k === cur ? "on" : ""}" href="${h}" data-nav="${k}" data-tip="${t}" ${k === cur ? 'aria-current="page"' : ""}>${I(k)}<span class="sb-label">${t}</span>${b ? `<span class="badge" aria-label="${b} 道到期">${b}</span>` : ""}${k === "ask" && aiOff ? `<span class="lock">${I("lock")}</span>` : ""}</a>`).join("")).join("")}</nav>
    ${aiOff ? `<div class="sb-ai">${I("lock")}<span class="sb-label">AI 还没开通，<a href="ask.html">看说明</a></span></div>` : ""}
    <div class="sb-foot">
      <a class="sb-item ${page === "settings" ? "on" : ""}" href="settings.html" data-nav="settings" data-tip="设置">${I("settings")}<span class="sb-label">设置</span></a>
      <button type="button" class="sb-item collapse-btn">${I("fold")}<span class="sb-label">折叠导航</span></button>
      <button type="button" class="sb-user" id="meBtn" aria-haspopup="menu" aria-expanded="false" data-tip="林知远"><span class="avatar">林</span><span class="who sb-label"><b>林知远</b><span>学习者 · 管理员</span></span></button>
    </div>
  </aside><div class="sb-mask"></div>`;
  const top = `
  <header class="topbar">
    <button type="button" class="ib menu-btn" aria-label="打开导航">${I("menu")}</button>
    <nav class="crumb" aria-label="位置">${crumbHtml(crumb)}</nav>
    <button type="button" class="gsearch" id="gs" aria-label="搜索（⌘K）">${I("search")}<span>搜课程、知识点、设置，或跳到任何页</span><kbd>⌘K</kbd></button>
    <a class="pill use" href="settings.html#model" data-tip="今天的 AI 用量，明早 6 点恢复"><span class="l">今日用量</span><span class="mbar"><i style="width:62%"></i></span><b>62%</b></a>
    <button type="button" class="pill ask-pill" id="askBtn" data-tip="问导师，⌘J">${I("tutor")}<span class="lbl">问导师</span></button>
    <button type="button" class="ib theme-toggle" id="themeBtn"><span class="th system">${I("monitor")}</span><span class="th light">${I("sun")}</span><span class="th dark">${I("moon")}</span></button>
    <button type="button" class="ib" id="ntfBtn" aria-label="通知" aria-haspopup="dialog" aria-expanded="false">${I("bell")}<span class="dot"></span></button>
    <button type="button" class="avatar-btn" id="avBtn" aria-label="账号菜单" aria-haspopup="menu" aria-expanded="false"><span class="avatar">林</span></button>
  </header>`;
  const extra = `
  <div class="drawer-mask" id="dmask"></div>
  <aside class="drawer" id="drawer" role="dialog" aria-label="问导师"><div class="dh"><span class="avatar" style="width:28px;height:28px">${I("tutor")}</span><h3>问导师</h3><a class="btn btn-ghost btn-xs" href="ask.html">打开完整对话</a><button type="button" class="ib" id="dX" aria-label="关闭">${I("close")}</button></div>
    <div class="dctx">正在看：${body.dataset.ctx || "这一页"}，导师会带上它。</div><div class="thread" id="dThread"></div><div class="dfoot" id="dFoot"></div></aside>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>`;

  // 组装：把页面原有内容放进主栏
  body.classList.add("boot");
  const prog = body.appendChild(el('<div class="topprog" aria-hidden="true"><i></i></div>'));
  const pageEl = $(".page"), con = document.createElement("div");
  con.className = "console" + (store.get("sb", 0) === 1 ? " collapsed" : "");
  con.innerHTML = sb + `<div class="cmain">${top}</div>`;
  body.prepend(con); $(".cmain", con).appendChild(pageEl);
  const TABS = [["today", "今天", "index.html"], ["learning", "我的学习", "learning.html"], ["book", "错题本", "mistakes.html"], ["ask", "问导师", "ask.html"], ["library", "资料库", "library.html"]];
  $(".cmain", con).insertAdjacentHTML("beforeend", `<nav class="tabbar" aria-label="主入口">${TABS.map(([k, t, h]) => `<a href="${h}" class="${k === cur ? "on" : ""}" ${k === cur ? 'aria-current="page"' : ""}>${I(k)}<span>${t}</span>${k === "book" ? '<em aria-label="6 道到期">6</em>' : ""}</a>`).join("")}</nav>`);
  body.insertAdjacentHTML("beforeend", extra);

  /* ───────── 进场占位 ───────── */
  const progress = (on) => { if (on) { prog.className = "topprog"; void prog.offsetWidth; prog.className = "topprog run"; } else { prog.classList.add("done"); setTimeout(() => (prog.className = "topprog"), 500); } };
  const roll = () => $$(".pmain .readout .v, .pmain .lsum b, .side .dhero b, .side .big-n").forEach((n) => n.offsetParent && D.count(n));
  const arrive = () => { body.classList.remove("boot"); progress(false); roll(); };
  progress(true);
  addEventListener("DOMContentLoaded", () => setTimeout(() => body.dataset.state !== "loading" && arrive(), D.calm() ? 0 : 300));
  addEventListener("pageshow", (e) => { if (e.persisted) arrive(); });

  /* ───────── 侧栏：选中底块、折叠、滚动位置、手机抽屉 ───────── */
  const sbNav = $("#sbNav"), ink = $(".sb-ink", sbNav);
  const placeInk = () => { const a = $(".sb-item.on", sbNav); ink.hidden = !a; if (a) Object.assign(ink.style, { top: a.offsetTop + "px", left: a.offsetLeft + "px", width: a.offsetWidth + "px", height: a.offsetHeight + "px" }); };
  new ResizeObserver(placeInk).observe(sbNav); placeInk(); D.placeInk = placeInk;
  try { sbNav.scrollTop = +sessionStorage.getItem("dt.sbY") || 0; } catch { /* 无 */ }
  addEventListener("pagehide", () => { try { sessionStorage.setItem("dt.sbY", sbNav.scrollTop); } catch { /* 无 */ } });
  // 换页时浏览器把选中底块从上一项滑到新的一项；菜单项单独成块、画在底块上面，滑过时文字不被挡住（要用 http 打开，双击文件打开时浏览器不做转场）
  const nameSb = (vt) => { if (!vt) return; const box = sbNav.getBoundingClientRect(), named = []; const see = (n) => { const r = n.getBoundingClientRect(); return r.height && r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.left >= 0; }; $$(".sb-item, .sb-gt", sbNav).forEach((a, i) => { if (see(a)) { a.style.viewTransitionName = "dt-sbi-" + i; a.style.viewTransitionClass = "dt-sbi"; named.push(a); } }); if (!ink.hidden && see(ink)) { ink.style.viewTransitionName = "dt-sb-ink"; named.push(ink); } vt.finished.finally(() => named.forEach((n) => { n.style.viewTransitionName = ""; n.style.viewTransitionClass = ""; })); };
  addEventListener("pageswap", (e) => nameSb(e.viewTransition)); addEventListener("pagereveal", (e) => nameSb(e.viewTransition));
  const cb = $(".collapse-btn"), paintCb = () => { const c = con.classList.contains("collapsed"); cb.dataset.tip = c ? "展开导航" : ""; cb.setAttribute("aria-pressed", c); $(".sb-label", cb).textContent = c ? "展开导航" : "折叠导航"; };
  cb.addEventListener("click", () => { con.classList.toggle("collapsed"); store.set("sb", con.classList.contains("collapsed") ? 1 : 0); paintCb(); }); paintCb();

  /* 整页级的层（手机导航、底部详情、导师抽屉）：同一套开关，Esc 和浏览器后退都能关 */
  function panel(cls, focusSel) {
    let api = null;
    const open = () => { if (api) return; const back = document.activeElement; let ov; body.classList.add(cls); api = { close(fromBack) { if (!api) return; const a = api; api = null; body.classList.remove(cls); D.layers.splice(D.layers.indexOf(a), 1); if (!fromBack) nav.drop(ov); back?.focus?.({ preventScroll: true }); } }; D.layers.push(api); const me = api; ov = nav.over(() => me.close(true)); setTimeout(() => { const f = $(focusSel); if (f && !(matchMedia("(pointer: coarse)").matches && /TEXTAREA|INPUT/.test(f.tagName))) f.focus({ preventScroll: true }); }, 60); };
    // 页面脚本里直接去掉类名的（旧写法），这里跟着收掉
    new MutationObserver(() => { if (api && !body.classList.contains(cls)) api.close(); else if (!api && body.classList.contains(cls)) { body.classList.remove(cls); open(); } }).observe(body, { attributes: true, attributeFilter: ["class"] });
    return { open, close: () => api?.close(), toggle: () => (api ? api.close() : open()) };
  }
  const menuP = panel("sb-open", ".sb-close"), sheetP = panel("sheet-on", ".side.detail .dclose"), tutorP = panel("drawer-open", "#dFoot textarea");
  $(".menu-btn").addEventListener("click", menuP.open); $(".sb-close").addEventListener("click", menuP.close); $(".sb-mask").addEventListener("click", menuP.close);
  $("#askBtn").addEventListener("click", tutorP.open); $("#dX").addEventListener("click", tutorP.close);
  $("#dmask").addEventListener("click", () => { tutorP.close(); sheetP.close(); });
  D.trap($("#drawer"));
  // 点当前所在的菜单：不重新加载
  sbNav.addEventListener("click", (e) => { const a = e.target.closest("a.sb-item.on"); if (a && !e.metaKey && !e.ctrlKey && a.pathname === location.pathname && !location.search) { e.preventDefault(); menuP.close(); } });

  /* ───────── 主题按钮：跟随系统 → 浅色 → 深色，图标旋转互换，新主题从按钮处扩散 ───────── */
  const tb = $("#themeBtn"), paintTb = () => { const m = DTTheme.mode(); tb.dataset.m = m; tb.setAttribute("aria-label", `主题：${DTTheme.label(m)}，点一下换成${DTTheme.label(DTTheme.next())}`); };
  tb.addEventListener("click", () => DTTheme.cycle(tb)); DTTheme.onChange(paintTb); paintTb();

  /* ───────── 账号菜单 ───────── */
  const me = (up) => (e) => D.menu(e.currentTarget, [{ label: "个人资料", icon: "user", href: "settings.html#profile" }, { label: "设置", icon: "settings", href: "settings.html", hint: "外观、语言" }, { label: "导师记得的事", icon: "tutor", href: "settings.html#memory" }, { sep: 1 }, { label: "退出登录", icon: "logout", href: "login.html" }], { header: '<div class="mh"><b>林知远</b><span>考研数学一 · lin@example.com</span></div>', align: up ? "start" : "end", up }).setAttribute("id", "meMenu");
  $("#meBtn").addEventListener("click", me(true)); $("#avBtn").addEventListener("click", me(false));

  /* ───────── 通知：正在进行的事 + 消息；点开逐条落下，可以全部标成已读 ───────── */
  const N = [["mistakes.html", "6 道错题今天到期", "做对的往后推，做错的明天再来 · 07:00"], ["mine.html", "「特征值十讲」还在审核", "通常一天内有结果 · 昨天"], ["learning.html", "导师排好了「线性代数」学习路线", "12 月 20 日"]];
  let read = new Set(store.get("read", [2])), nPop = null; const nb = $("#ntfBtn");
  const syncBell = () => { const l = D.tasks.list(), run = l.filter((x) => !x.end).length, un = N.filter((_, i) => !read.has(i)).length + l.filter((x) => x.unread).length; $(".dot", nb).hidden = !un && !run; nb.classList.toggle("running", !!run); nb.setAttribute("aria-label", `通知${un ? `，${un} 条未读` : ""}${run ? `，${run} 件事正在进行` : ""}`); };
  function paintN(n) {
    const l = D.tasks.list(), run = l.filter((x) => !x.end), end = l.filter((x) => x.end);
    n.innerHTML = `<div class="ntf-h"><b>通知</b><button type="button" class="alink" data-all>全部标成已读</button></div>${run.length ? `<div class="ntf-g">正在进行</div>${run.map((x) => { const p = Math.min(99, Math.round(((Date.now() - x.t0) / x.dur) * 100)); return `<div class="ntf-run"><b>${esc(x.name)}</b><span class="bar"><i style="width:${p}%"></i></span><small>${p}%</small></div>`; }).join("")}` : ""}<div class="ntf-list">${end.map((x) => `<a class="ntf-it ${x.unread ? "unread" : ""}" href="${x.href || "#"}" data-tk="${x.id}"><i></i><b>${esc(x.done)}</b><small>刚刚</small></a>`).join("")}${N.map(([h, b, s], i) => `<a class="ntf-it ${read.has(i) ? "" : "unread"}" href="${h}" data-n="${i}"><i></i><b>${b}</b><small>${s}</small></a>`).join("")}</div>`;
  }
  const markT = (f) => { const l = D.tasks.list(); l.forEach((x) => f(x) && (x.unread = 0)); D.tasks.save(l); };
  nb.addEventListener("click", () => {
    if (nPop) return pop.close(nPop);
    nPop = el('<div class="ntf-pop" id="ntfMenu" role="dialog" aria-label="通知"></div>'); paintN(nPop); const n = nPop;
    const tm = setInterval(() => $(".ntf-run", n) && $$(".ntf-run", n).forEach((r, i) => { const x = D.tasks.list().filter((y) => !y.end)[i]; if (!x) return; const p = Math.min(99, Math.round(((Date.now() - x.t0) / x.dur) * 100)); $("i", r).style.width = p + "%"; $("small", r).textContent = p + "%"; }), 300);
    pop.open(nb, n, { align: "end", onClose: () => { clearInterval(tm); nPop = null; setTimeout(() => n.remove(), 160); } });
    n.addEventListener("click", (e) => {
      if (e.target.closest("[data-all]")) { read = new Set(N.keys()); store.set("read", [...read]); markT(() => 1); $$(".ntf-it", n).forEach((x) => x.classList.remove("unread")); syncBell(); return; }
      const a = e.target.closest(".ntf-it"); if (!a) return; if (a.dataset.n) { read.add(+a.dataset.n); store.set("read", [...read]); } else markT((x) => String(x.id) === a.dataset.tk); syncBell(); if (a.getAttribute("href") === "#") { e.preventDefault(); pop.close(n); }
    });
  });
  document.addEventListener("dt:tasks", syncBell); document.addEventListener("dt:taskdone", () => { syncBell(); if (nPop) paintN(nPop); }); syncBell();

  /* ───────── ⌘K：边打字边筛、关键字标出来、↑↓ 选、回车去；能直接跳到某一项设置 ───────── */
  const ALL = [
    ["常用", [["接着学：两个重要极限", "study.html", "route", "学习路线 · 第 3 关"], ["复习 6 道到期错题", "mistakes.html", "book", "错题本"], ["开始新的学习", "learning.html#new", "plus", "让导师排一条学习路线"], ["导入资料", "library.html#import", "upload", "资料库"], ["问导师", "ask.html", "tutor", "新对话"]]],
    ["内容", [
      ["两个重要极限", "study.html", "route", "知识点 · 高等数学", "极限"],
      ["导数入门十分钟", "learning.html#course", "learning", "课程 · 在学", "求导"],
      ["高等数学-函数与极限.md", "study.html#doc", "file", "资料"],
      ["极限的直观理解", "study.html#video", "play", "视频"],
      ["特征值与特征向量", "study.html#book", "book", "书 · 线性代数"],
      ["极限计算专项", "market.html", "market", "学习市场 · 210 人在学"],
      ["sin 3x / x 为什么是 3", "ask.html", "ask", "对话 · 今天"],
      ["考研数学一", "kb.html", "db", "知识库"],
      ["用自己的话讲一遍：什么是极限", "writing.html", "pen", "写作"],
      ["笔记本", "library.html#notes", "note", "资料库"],
    ]],
    ["页面", [["今天", "index.html", "today", "学习"], ["我的学习", "learning.html", "learning", "学习"], ["错题本", "mistakes.html", "book", "学习"], ["问导师", "ask.html", "ask", "学习"], ["学习伙伴", "partners.html", "users", "问导师", "助教 定制"], ["资料库", "library.html", "library", "学习"], ["学习市场", "market.html", "market", "发现"], ["日历", "calendar.html", "calendar", "安排"], ["我做的", "mine.html", "mine", "作者"], ["设置", "settings.html", "settings", ""], ["平台管理", "admin.html", "admin", "管理"]]],
    ["设置项", [["主题", "settings.html#set-theme", "settings", "外观和语言", "深色 浅色 夜间 颜色"], ["界面语言", "settings.html#set-lang", "settings", "外观和语言", "英文 日文 language"], ["减少动画", "settings.html#set-calm", "settings", "外观和语言", "动效 晃眼"], ["每天大约学多久", "settings.html#set-daily", "settings", "学习习惯", "时长 计划"], ["错题复习节奏", "settings.html#set-rhythm", "settings", "学习习惯", "间隔 到期"], ["每天提醒", "settings.html#set-remind", "settings", "学习习惯", "通知 时间"], ["平常用的模型", "settings.html#set-model", "settings", "模型和用量", "推理"], ["改密码", "settings.html#set-pw", "settings", "个人资料", "安全"], ["导师记得的事", "settings.html#memory", "tutor", "设置", "记忆"]]],
  ];
  function openK() {
    if ($("#cmdk")) return; const back = document.activeElement; let act = 0, items = [], closed = false;
    const w = body.appendChild(el(`<div class="cmdk-mask" id="cmdk"><div class="cmdk" role="dialog" aria-modal="true" aria-label="搜索"><div class="ck-in">${I("search")}<input id="cmdkIn" role="combobox" aria-expanded="true" aria-controls="ckl" placeholder="搜课程、知识点、设置，或输入想做的事" autocomplete="off" spellcheck="false"><kbd>Esc</kbd><button type="button" class="ck-x">取消</button></div><div class="lst" id="ckl" role="listbox"></div><div class="ck-f"><span><kbd>↑</kbd> <kbd>↓</kbd> 选</span><span><kbd>↵</kbd> 打开</span><span><kbd>⌘J</kbd> 直接问导师</span></div></div></div>`)), inp = $("#cmdkIn", w), l = $(".lst", w);
    const api = { close(fromBack) { if (closed) return; closed = true; D.layers.splice(D.layers.indexOf(api), 1); if (!fromBack) nav.drop(ov); w.classList.remove("on"); w.removeAttribute("id"); setTimeout(() => w.remove(), 150); back?.focus?.({ preventScroll: true }); } };
    function paint() {
      const q = inp.value.trim(), ql = q.toLowerCase(); items = []; let h = "";
      ALL.forEach(([g, a]) => { const r = a.filter((x) => !q || (x[0] + (x[3] || "") + (x[4] || "")).toLowerCase().includes(ql)).slice(0, q ? 6 : 9); if (!r.length || (!q && g === "设置项")) return; h += `<div class="gl">${g}</div>` + r.map((x) => { const i = items.push(x) - 1; return `<a class="${i === act ? "act" : ""}" role="option" aria-selected="${i === act}" data-i="${i}" href="${x[1]}">${I(x[2])}<span>${D.hl(x[0], q)}</span><small>${x[3] || ""}</small>${I("enter", "ic ent")}</a>`; }).join(""); });
      if (q && !aiOff) { const i = items.push(["", "ask.html", "", ""]) - 1; h += `<div class="gl">导师</div><a class="${i === act ? "act" : ""}" role="option" data-i="${i}" href="ask.html">${I("tutor")}<span>问导师「${esc(q)}」</span><small></small>${I("enter", "ic ent")}</a>`; }
      l.innerHTML = h || `<div class="none">没找到「${esc(q)}」<br>可以搜页面名、知识点，或某一项设置，比如「复习节奏」。</div>`; $(".act", l)?.scrollIntoView({ block: "nearest" });
    }
    const go = (i) => { const x = items[i]; if (!x) return; const [f, h] = x[1].split("#"); if (location.pathname.endsWith("/" + f) && h) { api.close(); setTimeout(() => { if (location.hash === "#" + h) dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = h; }, 30); } else location.href = x[1]; };
    inp.addEventListener("input", () => { act = 0; paint(); });
    inp.addEventListener("keydown", (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (d && items.length) { e.preventDefault(); act = (act + d + items.length) % items.length; paint(); }
      if (e.key === "Enter") { e.preventDefault(); go(act); }
    });
    w.addEventListener("mousedown", (e) => { if (e.target === w) api.close(); });
    w.addEventListener("click", (e) => { if (e.target.closest(".ck-x")) return api.close(); const a = e.target.closest("a[data-i]"); if (a && !e.metaKey) { e.preventDefault(); go(+a.dataset.i); } });
    w.addEventListener("mousemove", (e) => { const a = e.target.closest("a[data-i]"); if (a && +a.dataset.i !== act) { act = +a.dataset.i; $$("a[data-i]", l).forEach((x) => x.classList.toggle("act", x === a)); } });
    D.layers.push(api); const ov = nav.over(() => api.close(true)); paint(); requestAnimationFrame(() => { w.classList.add("on"); inp.focus(); });
  }
  $("#gs").addEventListener("click", openK);
  document.addEventListener("keydown", (e) => { const k = e.key.toLowerCase(); if ((e.metaKey || e.ctrlKey) && k === "k") { e.preventDefault(); const o = D.layers.find((x) => $("#cmdk") && D.layers[D.layers.length - 1] === x); o ? o.close() : openK(); } if ((e.metaKey || e.ctrlKey) && k === "j") { e.preventDefault(); if ($("#cmdk")) D.layers[D.layers.length - 1].close(); tutorP.toggle(); } });

  /* ───────── 右侧栏：开关记住；窄屏改从底部弹出；换一条记录时内容淡入 ───────── */
  const narrow = () => matchMedia("(max-width: 1080px)").matches, sKey = "dt.side." + page;
  if (localStorage.getItem(sKey) === "0") body.classList.add("side-off");
  const stg = $$(".side-toggle"), paintS = () => stg.forEach((b) => { const off = body.classList.contains("side-off"); b.setAttribute("aria-pressed", off); b.dataset.tip = off ? "展开右侧栏" : "收起右侧栏"; });
  stg.forEach((b) => { if (!b.innerHTML.trim()) b.innerHTML = I("panel"); b.addEventListener("click", () => { if (narrow()) return sheetP.toggle(); body.classList.toggle("side-off"); localStorage.setItem(sKey, body.classList.contains("side-off") ? "0" : "1"); paintS(); }); }); paintS();
  document.addEventListener("click", (e) => { if (e.target.closest(".dclose")) sheetP.close(); });
  const openSheet = () => { if (narrow()) sheetP.open(); };
  const det = $("#det"); let lastH = null;
  if (det) new MutationObserver(() => { const h = $("h2, .qbig", det)?.textContent.trim() || ""; if (h && lastH && h !== lastH && !body.classList.contains("boot")) D.replay(det, "dp-in", 400); if (h && h !== lastH) det.scrollTop = 0; lastH = h || lastH; }).observe(det, { childList: true });

  // 只写了 # 的链接、没画的页：别让用户点了没反应
  document.addEventListener("click", (e) => { const a = e.target.closest("a[href]"); if (!a || e.defaultPrevented) return; const h = a.getAttribute("href"), f = h.split(/[#?]/)[0]; if ((f.endsWith(".html") && !DRAWN.includes(f)) || (h === "#" && !a.dataset.silent)) { e.preventDefault(); D.note("这一页还没画"); } });
  // 地址带 #set-xxx：滚到那一项闪一下
  D.jump = (id) => { const n = document.getElementById(id); if (n) { n.scrollIntoView({ block: "center" }); D.replay(n, "hit-flash", 1700); } };

  /* ───────── 对话：DT.chat(容器, 脚, { msgs:[["t"|"m", 文字, 引用?]], quick, ref, ask, reply, placeholder }) ─────────
     导师的回答逐字写出来，能随时停下；往上翻时不抢滚动，右下出「回到最新」。 */
  function chat(th, ft, o) {
    if (aiOff) { th.innerHTML = AI_NOTE; ft.innerHTML = ""; return; }
    const who = `<span class="who">${I("tutor")}</span>`, row = (m) => (m[0] === "t" ? `<div class="msg">${who}<div class="bd">${m[1]}</div></div>` : `<div class="msg mine"><div class="bd">${m[2] ? `<span class="quote">${m[2]}</span>` : ""}${m[1]}</div></div>`);
    th.innerHTML = o.msgs.map(row).join("") + (o.quick ? `<div class="quick">${o.quick.map((q) => `<button type="button" class="btn btn-outline btn-xs">${q}</button>`).join("")}</div>` : "");
    ft.innerHTML = `<div class="composer">${o.ref ? `<span class="ref">引用：${o.ref}<button type="button" aria-label="去掉引用">${I("x")}</button></span>` : ""}<textarea placeholder="${o.placeholder || "问导师，会带上你正在看的内容"}" aria-label="问导师"></textarea>
      <div class="cr"><span class="tag">通用模型</span><span class="mfg kbh" style="font-size:12px;margin-left:auto">Enter 发送</span><button type="button" class="btn btn-primary btn-xs send">发送</button></div></div>`;
    const ta = $("textarea", ft), sb = $(".send", ft); let stop = null, stick = true;
    th.addEventListener("scroll", () => (stick = th.scrollHeight - th.scrollTop - th.clientHeight < 40), { passive: true });
    const end = () => stick && (th.scrollTop = th.scrollHeight), mode = (on) => { sb.innerHTML = on ? I("stop") + "停下" : "发送"; sb.classList.toggle("btn-outline", on); sb.classList.toggle("btn-primary", !on); };
    const send = (txt) => {
      if (stop) return stop(true); const t = txt || ta.value.trim() || o.ask || "能再举一个例子吗？"; $(".quick", th)?.remove(); stick = true;
      th.insertAdjacentHTML("beforeend", row(["m", esc(t)]) + `<div class="msg wait">${who}<span class="typing" aria-label="导师正在想"><i></i><i></i><i></i></span></div>`); D.replay($$(".msg.mine", th).pop(), "msg-in", 260); ta.value = ""; th.scrollTop = th.scrollHeight; mode(true);
      let tm = setTimeout(() => { const n = el(row(["t", o.reply || "好。换一个：lim(x→0) tan x / x 也是 1，因为 tan x = sin x / cos x，而 cos x 趋于 1。"])); $(".wait", th).replaceWith(n); const iv = setInterval(end, 60); stop = D.type($(".bd", n), () => { clearInterval(iv); stop = null; mode(false); end(); }); }, D.calm() ? 0 : 700);
      stop = () => { clearTimeout(tm); $(".wait", th)?.remove(); stop = null; mode(false); };
    };
    sb.addEventListener("click", () => send()); ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!stop) send(); } });
    $$(".quick button", th).forEach((b) => b.addEventListener("click", () => send(b.textContent))); $(".ref button", ft)?.addEventListener("click", (e) => e.currentTarget.parentElement.remove());
    return { send };
  }
  chat($("#dThread"), $("#dFoot"), { msgs: [["t", body.dataset.hello || "在看什么卡住了？直接问，我知道你学到哪、错在哪。"]], quick: body.dataset.quick ? body.dataset.quick.split("|") : ["这一页该先做什么", "帮我定今天的计划"] });

  /* ───────── 原型状态：正常 / 加载中 / 空 / 出错。页面写了 data-state 就都有；空和出错页面没自己画的，这里按统一结构补 ───────── */
  if (body.dataset.state) {
    const box = (st, icon, t, p, act) => `<div class="tblwrap" data-st="${st}"><div class="empty"><div class="ei ${st === "error" ? "err" : ""}">${I(icon)}</div><b>${t}</b><p>${p}</p><div class="acts">${act}</div></div></div>`;
    const at = $(".pmain [data-st~='ready']"), [et, ep] = (body.dataset.err || "没加载出来|网络断了一下，你的学习记录不受影响。重试一次通常就好。").split("|");
    if (at && !$("[data-st~='error']")) at.insertAdjacentHTML("beforebegin", box("error", "wifioff", et, ep, `<button type="button" class="btn btn-outline btn-sm" data-retry>${I("refresh")}重试</button>`));
    if (at && !$("[data-st~='empty']") && body.dataset.empty) { const [a, b] = body.dataset.empty.split("|"); at.insertAdjacentHTML("beforebegin", box("empty", "inbox", a, b, "")); }
    let bar = $(".proto"); if (!bar) { bar = body.appendChild(el('<div class="proto" role="group" aria-label="原型状态"><span>原型状态</span><button type="button" class="on" data-s="ready">正常</button></div>')); }
    [["loading", "加载中"], ["empty", "空"], ["error", "出错"]].forEach(([k, t]) => { if (!$(`[data-s="${k}"]`, bar) && (k === "loading" || $(`[data-st~="${k}"]`))) bar.insertAdjacentHTML("beforeend", `<button type="button" data-s="${k}">${t}</button>`); });
  }
  const setState = (s) => { body.dataset.state = s; body.classList.toggle("boot", s === "loading"); if (s === "loading") progress(true); else if (s === "ready") roll(); if (s !== "loading") progress(false); if (det) det.dataset.blank = s === "empty" ? "有内容后，点一行在这里看详情" : s === "error" ? "列表加载出来后，这里显示详情" : ""; $$(".proto button").forEach((x) => x.classList.toggle("on", x.dataset.s === s)); };
  $$(".proto button").forEach((b) => b.addEventListener("click", () => setState(b.dataset.s)));
  // 重试：先回到占位，再出内容
  document.addEventListener("click", (e) => { if (e.target.closest("[data-retry]")) { setState("loading"); setTimeout(() => setState("ready"), 700); } });
  // 分段控件：没有自己处理的，点了切换选中
  document.addEventListener("click", (e) => { const b = e.target.closest(".seg:not([data-own]) > button"); if (b && !b.disabled) $$(":scope > button", b.parentElement).forEach((x) => x.classList.toggle("on", x === b)); }, true);
  // 图标占位：<i data-i="file"></i>
  $$("[data-i]").forEach((e) => { if (e.tagName === "I" && !e.children.length) e.outerHTML = I(e.dataset.i); });

  Object.assign(D, { aiOff, AI_NOTE, setTheme: DTTheme.set, chat, openSheet, openDrawer: tutorP.open, closeSheet: sheetP.close, narrow, crumbHtml, setState, roll });
})();
