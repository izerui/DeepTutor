/* DeepTutor 原型 · 公共交互层（2026-12-27，对齐 PawMaaS 控制台的动效和反馈）
   所有页面共用：图标、提示、撤销、确认、弹窗、抽屉、菜单、浮层、复制、后台任务、分页、排序、勾选和批量、筛选条、
   可输可选下拉、时间范围、堆叠图、数字滚动、彩纸、涟漪、追光、页签滑线、分段滑块、占位进场、浏览器后退。
   加载顺序：theme.js（head）→ ui.js → shell.js → 页面脚本。登录页没有外壳，只用 theme.js 和 ui.js。
   动效只在这些时机出现：打开页面、切换、换记录、改动落地、操作成功。细则见 README「动效和反馈」。 */
(function () {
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
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>',
    alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.3-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4L20 15"/><path d="M20 20v-5h-5"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    wifioff: '<path d="M3 3l18 18"/><path d="M8.5 15.5a5 5 0 0 1 6 -.6"/><path d="M5 12a10 10 0 0 1 4-2.4M19 12a10 10 0 0 0-5-2.7"/><path d="M12 19h.01"/>',
    enter: '<path d="M20 6v6a2 2 0 0 1-2 2H5"/><path d="m9 10-4 4 4 4"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h9M17 18h3"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>',
    updown: '<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>',
    chevl: '<path d="m15 6-6 6 6 6"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="1.5"/>',
    more: '<circle cx="5" cy="12" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="19" cy="12" r=".9"/>',
    inbox: '<path d="M4 13 6.5 5h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4 13h5l1 2h4l1-2h5"/>',
    arrowdown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    undo: '<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 6 6v1"/>',
    flag: '<path d="M5 21V4h11l-1.5 4L16 12H5"/>',
    pause: '<path d="M9 6v12M15 6v12"/>',
    playfill: '<path d="M8 5.5v13l11-6.5z"/>',
  };
  const I = (k, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ""}</svg>`;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const fmt = (n, d = 0) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.calm === "1";
  const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
  const replay = (n, cls, ms) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); clearTimeout(n["_" + cls]); n["_" + cls] = setTimeout(() => n.classList.remove(cls), ms); };
  const store = {
    get(k, d) { try { const v = localStorage.getItem("dt." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("dt." + k, JSON.stringify(v)); } catch { /* 存不了就只在本页生效 */ } },
  };
  // 设置里「减少动画」：和系统的减少动态效果同一套处理
  if (store.get("calm", false)) document.documentElement.dataset.calm = "1";

  /* ───────── 浏览器后退 ─────────
     弹窗、抽屉、搜索、底部面板打开时垫一条历史；后退先关最上面那一层，不离开这一页。用按钮或 Esc 关掉时把垫的那条收回。 */
  const overs = [], waiting = []; let skipPop = 0, ovSeq = 0;
  // 收回历史（history.back）是异步的：没退完之前要写的新地址先排队，不然会被这一次后退顺手退掉
  const queue = (f) => (skipPop ? waiting.push(f) : f());
  const write = (how, state, url) => { try { history[how](state, "", url); } catch { /* 某些浏览器的本地文件不给写历史 */ } };
  const nav = {
    over(close) { const id = ++ovSeq; overs.push({ id, close }); queue(() => overs.some((o) => o.id === id) && write("pushState", { ov: id }, location.href)); return id; },
    drop(id) { const i = overs.findIndex((o) => o.id === id); if (i < 0) return; overs.splice(i, 1); if (history.state?.ov === id && !skipPop) { skipPop++; history.back(); } },
    set(params, push) {
      queue(() => {
        const u = new URLSearchParams(location.search);
        Object.entries(params).forEach(([k, v]) => (v === "" || v == null ? u.delete(k) : u.set(k, v)));
        const q = u.toString(), url = location.pathname + (q ? "?" + q : "") + location.hash;
        if (url !== location.pathname + location.search + location.hash) write(push ? "pushState" : "replaceState", {}, url);
      });
    },
    get: (k, d = "") => new URLSearchParams(location.search).get(k) ?? d,
    hash(h, push) { queue(() => { if ((h ? "#" + h : "") !== location.hash) write(push ? "pushState" : "replaceState", {}, location.pathname + location.search + (h ? "#" + h : "")); }); },
    onBack: [],
  };
  addEventListener("popstate", () => {
    if (skipPop) { skipPop--; if (!skipPop) waiting.splice(0).forEach((f) => f()); return; }
    if (overs.length) { overs.pop().close(true); return; }
    nav.onBack.forEach((f) => f());
  });

  /* ───────── 浮层（菜单、下拉、日历、通知） ───────── */
  const pops = [];
  const pop = {
    place(p) {
      const r = p.anchor.getBoundingClientRect(), n = p.node, o = p.o;
      if (o.matchWidth) n.style.minWidth = r.width + "px";
      const w = n.offsetWidth, h = n.offsetHeight;
      let left = o.align === "end" ? r.right - w : r.left, top = r.bottom + 6;
      if (o.up || (top + h > innerHeight - 8 && r.top - h - 6 > 8)) top = r.top - h - 6;
      n.style.left = Math.max(8, Math.min(left, innerWidth - w - 8)) + "px";
      n.style.top = Math.max(8, Math.min(top, innerHeight - h - 8)) + "px";
    },
    open(anchor, node, o = {}) {
      pops.slice().forEach((p) => { if (!p.node.contains(anchor)) pop.close(p.node); });
      node.classList.add("pop2"); if (!node.isConnected) document.body.appendChild(node);
      node.classList.add("on"); const p = { anchor, node, o }; pops.push(p); anchor.setAttribute("aria-expanded", "true"); pop.place(p);
    },
    close(node) { const i = pops.findIndex((p) => p.node === node); if (i < 0) return; const [p] = pops.splice(i, 1); node.classList.remove("on"); p.anchor.setAttribute("aria-expanded", "false"); p.o.onClose?.(); },
    isOpen: (node) => pops.some((p) => p.node === node),
  };
  document.addEventListener("mousedown", (e) => pops.slice().reverse().forEach((p) => { if (!p.node.contains(e.target) && !p.anchor.contains(e.target)) pop.close(p.node); }), true);
  const reflow = () => pops.forEach(pop.place);
  addEventListener("resize", reflow); addEventListener("scroll", reflow, true);

  /* ───────── 叠层：Esc 一次只关最上面一层；焦点关在层里，关掉后回到打开它的按钮 ───────── */
  const layers = [];
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (pops.length) { const p = pops[pops.length - 1]; pop.close(p.node); p.anchor.focus?.(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (layers.length) { const t = layers[layers.length - 1]; (t.dismiss || t.close)(); e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  const focusables = (n) => $$('button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', n).filter((x) => x.offsetParent !== null);
  const trap = (node) => node.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return; const f = focusables(node); if (!f.length) return; const a = f[0], b = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
  });
  // 触屏上不把焦点直接放进输入框，免得一打开就弹软键盘
  const firstFocus = (n) => { const f = focusables(n), t = f.find((x) => /^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName)); const go = t && !matchMedia("(pointer: coarse)").matches ? t : $("[data-close], .mf .btn-primary, .mf .btn-danger", n) || f[0]; go?.focus({ preventScroll: true }); };

  /* 弹窗：openModal(页面里写好的 .modal-mask)。关闭动画走完再隐藏 */
  function openModal(m, o = {}) {
    if (m.classList.contains("on")) return m._api;
    const back = document.activeElement; let ov = null, closed = false;
    m.classList.add("on"); replay(m, "opening", 420); if (!m._trap) { m._trap = 1; trap(m); }
    const api = m._api = {
      close(fromBack) { if (closed) return; closed = true; m.classList.remove("on"); layers.splice(layers.indexOf(api), 1); if (!fromBack && ov) nav.drop(ov); back?.focus?.({ preventScroll: true }); o.onClose?.(); m.dispatchEvent(new CustomEvent("dt:close")); },
    };
    layers.push(api); ov = nav.over(() => api.close(true));
    if (!m._bound) { m._bound = 1; m.addEventListener("mousedown", (e) => { if (e.target === m) m._api.close(); }); m.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) m._api.close(); }); }
    setTimeout(() => !closed && firstFocus(m), 40);
    return api;
  }
  const closeModal = (m) => m.classList.contains("on") && m._api.close();

  /* 代码生成的弹窗。actions: [{label, kind: primary|danger|"", onClick(api) → false 不关}] */
  function dialog({ title, body = "", icon = "", actions = [], width = 440, onClose }) {
    const m = document.body.appendChild(el(`<div class="modal-mask" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal" style="width:${width}px"><div class="dlg-h">${icon ? `<span class="di ${icon === "alert" ? "" : "n"}">${I(icon)}</span>` : ""}<h3>${esc(title)}</h3></div><div class="dlg-b"></div><div class="mf">${actions.map((a, i) => `<button type="button" class="btn btn-sm ${a.kind === "primary" ? "btn-primary" : a.kind === "danger" ? "btn-danger" : "btn-outline"}" data-i="${i}" ${a.disabled ? "disabled" : ""}>${esc(a.label)}</button>`).join("")}</div></div></div>`));
    const b = $(".dlg-b", m); typeof body === "string" ? (b.innerHTML = body) : b.appendChild(body);
    let val; const api = openModal(m, { onClose: () => { setTimeout(() => m.remove(), 240); onClose?.(val); } });
    $(".mf", m).addEventListener("click", (e) => { const t = e.target.closest("[data-i]"); if (!t) return; const a = actions[+t.dataset.i]; const r = a.onClick?.(api); if (r !== false) { val = a.value ?? !!a.kind; api.close(); } });
    setTimeout(() => $(".mf .btn-danger, .mf .btn-primary", m)?.focus({ preventScroll: true }), 60);
    return { el: m, body: b, close: api.close, button: (i) => $(`[data-i="${i}"]`, m) };
  }
  /* 确认：只用在不能撤销的操作上，写清后果。返回 Promise<true|false> */
  function confirm({ title, body = "", consequences = [], ok = "继续", cancel = "取消", danger = true, requireText = "" }) {
    return new Promise((res) => {
      let yes = false;
      const d = dialog({ title, icon: danger ? "alert" : "info", body: `<p>${body}</p>${consequences.length ? `<ul class="${danger ? "" : "n"}">${consequences.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}${requireText ? `<div style="margin-top:14px"><label class="flabel" for="cfin">输入「${esc(requireText)}」才能继续</label><input class="field" id="cfin" autocomplete="off"></div>` : ""}`,
        actions: [{ label: cancel }, { label: ok, kind: danger ? "danger" : "primary", disabled: !!requireText, onClick: () => { yes = true; } }], onClose: () => res(yes) });
      if (requireText) { const i = $("#cfin", d.el); i.addEventListener("input", () => (d.button(1).disabled = i.value.trim() !== requireText)); i.addEventListener("keydown", (e) => { if (e.key === "Enter" && !d.button(1).disabled) d.button(1).click(); }); }
    });
  }
  /* 右侧表单抽屉。改了没存就关，会先问一声 */
  function sheet({ title, sub = "", width = 520, body = "", foot = "", onOpen, guard = true }) {
    const back = document.activeElement, scrim = document.body.appendChild(el('<div class="scrim2"></div>'));
    const n = document.body.appendChild(el(`<aside class="fdrawer" style="width:${width}px" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="fd-h"><div><h3>${esc(title)}</h3>${sub ? `<p>${sub}</p>` : ""}</div><button type="button" class="ib" data-close aria-label="关闭">${I("close")}</button></div><div class="fd-b">${body}</div>${foot ? `<div class="fd-f">${foot}</div>` : ""}</aside>`));
    let closed = false, ov, base, asking = false;
    const snap = () => JSON.stringify([...$$("input,textarea,select", n).map((x) => (/checkbox|radio/.test(x.type) ? x.checked : x.value)), ...$$("[aria-checked]", n).map((x) => x.getAttribute("aria-checked"))]);
    const arm = () => (ov = nav.over(() => { ov = null; api.dismiss(true); }));
    const api = { el: n, body: $(".fd-b", n), foot: $(".fd-f", n),
      close() { if (closed) return; closed = true; layers.splice(layers.indexOf(api), 1); if (ov) nav.drop(ov); n.classList.remove("on"); scrim.classList.remove("on"); setTimeout(() => { n.remove(); scrim.remove(); }, 240); back?.focus?.({ preventScroll: true }); },
      async dismiss(fromBack) { if (closed || asking) return; if (!guard || snap() === base) return api.close(); asking = true; const y = await confirm({ title: "有修改还没保存", body: "关闭后这次的修改会丢失。", cancel: "继续编辑", ok: "放弃修改" }); asking = false; if (y) api.close(); else if (fromBack) arm(); } };
    layers.push(api); arm(); trap(n);
    requestAnimationFrame(() => { scrim.classList.add("on"); n.classList.add("on"); replay(n, "opening", 460); });
    scrim.addEventListener("click", () => api.dismiss()); n.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) api.dismiss(); });
    onOpen?.(api); base = snap(); setTimeout(() => !closed && firstFocus(api.body), 60);
    return api;
  }
  /* 菜单：items = [{label, icon, href, onClick, danger, hint} | {sep: 1}] */
  function menu(anchor, items, { header = "", align = "end", up } = {}) {
    if (anchor._menu && pop.isOpen(anchor._menu)) return pop.close(anchor._menu);
    const n = el(`<div class="menu2" role="menu">${header}${items.map((x, i) => x.sep ? "<hr>" : `<${x.href ? `a href="${x.href}"` : 'button type="button"'} role="menuitem" data-i="${i}" class="${x.danger ? "danger" : ""}">${x.icon ? I(x.icon) : ""}<span>${esc(x.label)}</span>${x.hint ? `<small>${esc(x.hint)}</small>` : ""}</${x.href ? "a" : "button"}>`).join("")}</div>`);
    anchor._menu = n; pop.open(anchor, n, { align, up, onClose: () => setTimeout(() => n.remove(), 160) });
    const list = () => $$('[role="menuitem"]', n);
    n.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (!b) return; const x = items[+b.dataset.i]; pop.close(n); if (x.onClick) { e.preventDefault(); x.onClick(); } });
    n.addEventListener("keydown", (e) => { const l = list(), i = l.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); l[(i + d + l.length) % l.length].focus(); } });
    setTimeout(() => list()[0]?.focus({ preventScroll: true }), 20);
    return n;
  }

  /* ───────── 提示 ───────── */
  let tT; const toastEl = () => $("#toast") || document.body.appendChild(el('<div class="toast" id="toast" role="status" aria-live="polite"></div>'));
  function say(m, icon, o = {}) {
    const t = toastEl(); t.classList.toggle("bad", icon === "alert"); t.classList.toggle("has-act", !!o.act);
    t.innerHTML = I(icon) + `<span>${esc(m)}</span>` + (o.act ? `<button type="button" class="t-act">${esc(o.act)}</button>` : "");
    t.classList.add("on"); clearTimeout(tT); const off = () => t.classList.remove("on", "has-act"); tT = setTimeout(off, o.ms || 2400);
    if (o.act) $(".t-act", t).onclick = () => { off(); clearTimeout(tT); o.onAct?.(); };
  }
  const toast = (m) => say(m, "check"), warn = (m) => say(m, "alert"), note = (m) => say(m, "info");
  /* 能撤销的操作直接做，给 6 秒撤销，不弹确认 */
  const undo = (m, onUndo) => say(m, "check", { act: "撤销", ms: 6000, onAct: onUndo });
  const action = (m, act, onAct) => say(m, "check", { act, ms: 6000, onAct });

  async function copy(text, b) {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { const ta = el('<textarea readonly style="position:fixed;opacity:0"></textarea>'); ta.value = text; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand("copy"); } catch { ok = false; } ta.remove(); }
    if (!ok) return warn("没复制成功，请手动选中复制");
    if (!b) return toast("复制好了");
    if (b._old == null) b._old = b.innerHTML; b.classList.add("done"); b.innerHTML = I("check") + (b.textContent.trim() ? "已复制" : "");
    clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("done"); b.innerHTML = b._old; b._old = null; }, 1600);
  }
  document.addEventListener("click", (e) => { const c = e.target.closest("[data-copy]"); if (c) { e.preventDefault(); copy(c.dataset.copy, c); } });

  /* 图标按钮的说明：data-tip；没写时用 aria-label。浮在最上层，放不下翻到上方；手机点按不提示 */
  const tipEl = el('<div class="tipb" aria-hidden="true"></div>'); let tipFor = null;
  const tipText = (a) => a.dataset.tip || (a.matches(".ib") && a.getAttribute("aria-label")) || "";
  const tipHide = () => { tipEl.remove(); tipFor = null; };
  function tipShow(a) {
    const lab = $(".sb-label", a); if (!tipText(a) || (lab && lab.offsetParent) || a.getAttribute("aria-expanded") === "true") return tipHide();
    tipEl.textContent = tipText(a); document.body.appendChild(tipEl); tipFor = a;
    const r = a.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight, side = !!a.closest(".sb");
    let x = side ? r.right + 10 : r.left + r.width / 2 - w / 2, y = side ? r.top + r.height / 2 - h / 2 : r.bottom + 6; if (!side && y + h > innerHeight - 8) y = r.top - h - 6;
    tipEl.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + "px"; tipEl.style.top = Math.max(8, y) + "px";
  }
  document.addEventListener("pointerover", (e) => { if (e.pointerType !== "mouse") return; const a = e.target.closest?.("[data-tip], .ib[aria-label]"); if (a === tipFor) return; a ? tipShow(a) : tipHide(); });
  document.addEventListener("focusin", (e) => { const a = e.target.closest?.("[data-tip], .ib[aria-label]"); if (a?.matches(":focus-visible")) tipShow(a); });
  ["focusout", "pointerdown"].forEach((t) => document.addEventListener(t, tipHide, true)); addEventListener("scroll", tipHide, true);

  /* ───────── 后台任务：导师出题、整理资料、导出这类要等的事。通知面板里看进度，换页不丢 ───────── */
  const tasks = { list: () => { try { return JSON.parse(sessionStorage.getItem("dt.tasks") || "[]"); } catch { return []; } }, save: (l) => { try { sessionStorage.setItem("dt.tasks", JSON.stringify(l)); } catch { /* 无 */ } document.dispatchEvent(new CustomEvent("dt:tasks")); } };
  function task(name, { dur = 6000, done, href, act = "去看", quiet } = {}) {
    const l = tasks.list(); l.unshift({ id: Date.now() + Math.random(), name, t0: Date.now(), dur, done: done || name + "，好了", href, act }); tasks.save(l.slice(0, 8));
    if (!quiet) note(`${name}，好了会告诉你`); tick();
  }
  let tk = 0;
  function tick() {
    clearTimeout(tk); const l = tasks.list(); let live = false;
    l.forEach((x) => { if (x.end) return; if (Date.now() - x.t0 >= x.dur) { x.end = 1; x.unread = 1; tasks.save(l); x.href ? action(x.done, x.act, () => (location.href = x.href)) : toast(x.done); document.dispatchEvent(new CustomEvent("dt:taskdone", { detail: x })); } else live = true; });
    if (live) tk = setTimeout(tick, 250);
  }
  setTimeout(tick, 600);

  /* ───────── 数字滚动 ───────── */
  function count(n, { from = 0, dur = 700 } = {}) {
    if (!n || n._cnt || calm()) return;
    const node = [...n.childNodes].find((x) => x.nodeType === 3 && /\d/.test(x.nodeValue)); if (!node) return;
    const txt = node.nodeValue, m = txt.match(/^(\D*?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\D*)$/); if (!m) return;
    const d = m[3] ? m[3].length - 1 : 0, to = parseFloat(m[2].replace(/,/g, "") + (m[3] || "")); if (!isFinite(from) || to === from) return;
    n._cnt = 1; n._to = to; const t0 = performance.now(), f = (v) => m[1] + (m[2].includes(",") ? fmt(v, d) : v.toFixed(d)) + m[4];
    const step = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / dur)); if (!node.isConnected) return; node.nodeValue = k === 1 ? txt : f(from + (to - from) * (1 - 2 ** (-10 * k))); k < 1 ? requestAnimationFrame(step) : (n._cnt = 0); };
    node.nodeValue = f(from); requestAnimationFrame(step);
  }
  const numOf = (s) => { const m = String(s).replace(/,/g, "").match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : NaN; };
  /* 换一组读数：数字从旧值滚到新值，看起来是「数变了」 */
  function swap(host, html, sel = "b, .v") { const old = $$(sel, host).map((x) => x.textContent); host.innerHTML = html; $$(sel, host).forEach((x, i) => { if (old[i] != null && old[i] !== x.textContent) count(x, { from: numOf(old[i]) }); }); }
  // 改一个读数。目标值记在元素上：滚动途中屏幕上的数是过渡值，不能拿来判断「变了没有」
  function setNum(n, v) { const was = n._to ?? numOf(n.textContent); if (was === +v) return; const from = numOf(n.textContent); n._to = +v; n._cnt = 0; n.textContent = v; count(n, { from, dur: 400 }); }

  /* ───────── 庆祝：过关、满分、练会才用 ───────── */
  function confetti() {
    if (calm()) return;
    const cv = document.body.appendChild(el('<canvas style="position:fixed;inset:0;pointer-events:none;z-index:140"></canvas>')), c = cv.getContext("2d"); cv.width = innerWidth; cv.height = innerHeight;
    const cs = getComputedStyle(document.documentElement), C = ["--primary", "--brand", "--s-prob", "--accent-line", "--ok", "--s-eng"].map((v) => cs.getPropertyValue(v).trim()), ps = [];
    for (const s of [0, 1]) for (let k = 0; k < 90; k++) { const a = (s ? -116 : -64) * Math.PI / 180 + (Math.random() - .5) * .7, v = 6 + Math.random() * 9; ps.push({ x: s ? innerWidth + 8 : -8, y: innerHeight * .82, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * .3, t: Math.random() * 6, vt: .08 + Math.random() * .2, s: 5 + Math.random() * 6, c: C[Math.random() * C.length | 0], l: 1, o: Math.random() < .25 }); }
    (function loop() { c.clearRect(0, 0, cv.width, cv.height); const live = ps.filter((p) => { p.vx *= .985; p.vy = p.vy * .985 + .22; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.t += p.vt; if (p.vy > 0) p.l -= .004; return p.l > 0 && p.y < innerHeight + 30; });
      live.forEach((p) => { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.cos(p.t)); c.globalAlpha = Math.min(1, p.l * 1.5); c.fillStyle = p.c; if (p.o) { c.beginPath(); c.arc(0, 0, p.s * .45, 0, 7); c.fill(); } else c.fillRect(-p.s / 2, -p.s * .3, p.s, p.s * .6); c.restore(); }); live.length ? requestAnimationFrame(loop) : cv.remove(); })();
  }
  /* 标题逐字浮现（登录页） */
  function blurText(n, delay = 0) { if (calm()) return; n.setAttribute("aria-label", n.textContent); let i = 0; const walk = (x) => [...x.childNodes].forEach((c) => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); [...c.textContent].forEach((ch) => { const s = document.createElement("span"); s.className = "bt-c"; s.ariaHidden = "true"; s.style.setProperty("--i", i++); s.style.setProperty("--bt-d", delay + "ms"); s.textContent = ch; f.appendChild(s); }); c.replaceWith(f); } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c); }); walk(n); }
  /* 主按钮涟漪 */
  document.addEventListener("pointerdown", (e) => { const b = e.target.closest?.(".btn-primary, .btn-danger"); if (!b || b.disabled || calm()) return; const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 1.1, s = el('<span class="ripple"></span>'); s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; b.appendChild(s); s.addEventListener("animationend", () => s.remove()); }, true);
  /* 读数带追光：一排格子共用一个鼠标光源 */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let x = -1e4, y = -1e4, raf = 0;
    const paint = () => { raf = 0; if (calm()) return; $$(".readout").forEach((g) => { if (!g.offsetParent) return; const r = g.getBoundingClientRect(), near = x > r.left - 120 && x < r.right + 120 && y > r.top - 120 && y < r.bottom + 120; if (!near && !g._lit) return; g._lit = near; g.classList.add("glow"); [...g.children].forEach((c) => { const q = near && c.getBoundingClientRect(); if (near) { c.style.setProperty("--gx", x - q.left + "px"); c.style.setProperty("--gy", y - q.top + "px"); } c.style.setProperty("--go", near ? "1" : "0"); }); }); };
    const ask = () => (raf ||= requestAnimationFrame(paint));
    addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; ask(); }, { passive: true }); addEventListener("scroll", ask, { passive: true, capture: true }); document.addEventListener("pointerleave", () => { x = y = -1e4; ask(); });
  }

  /* ───────── 页签：下划线滑过去；换出来的内容整块淡入；← → 切换；记进历史 ───────── */
  const keyOf = (b) => b.dataset.t ?? b.dataset.s ?? b.dataset.k ?? b.dataset.r ?? "";
  function inkTabs(h) {
    let k = $(":scope > .tabs-ink", h); if (!k) { k = el('<i class="tabs-ink" aria-hidden="true"></i>'); h.appendChild(k); }
    const b = $("button.on, a.on", h); if (!b || !b.offsetWidth) { k.style.opacity = 0; return; }
    k.style.cssText = `opacity:1;transform:translateX(${b.offsetLeft + 8}px);width:${b.offsetWidth - 16}px`;
    // 手机上页签放不下：选中的那个滚到中间，别被边上的渐隐盖住
    if (h.scrollWidth > h.clientWidth + 1 && h._seen !== keyOf(b)) h.scrollTo({ left: b.offsetLeft - (h.clientWidth - b.offsetWidth) / 2, behavior: h._seen == null || calm() ? "auto" : "smooth" });
    h._seen = keyOf(b);
    $$("button", h).forEach((x) => { const on = x === b; if (x.getAttribute("aria-selected") !== String(on)) { x.setAttribute("role", "tab"); x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; } });
  }
  function reveal(h) { let n = h.nextElementSibling; if (!n) n = h.closest(".area-head, .dhead, .tutor-h, .chead")?.nextElementSibling; for (; n; n = n.nextElementSibling) if (n.offsetParent !== null && !n.matches(".proto")) replay(n, "tab-in", 420); }
  let backing = false;
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.(".tabs > button"); if (!b) return; const h = b.parentElement, k = keyOf(b); h.classList.add("ink-on");
    if (h._cur === k) return; h._cur = k; reveal(h); if (backing) return; const v = b === h.querySelector("button") ? "" : k; if (h.dataset.hash != null) nav.hash(v, true); if (h.dataset.q) nav.set({ [h.dataset.q]: v }, true);
  });
  document.addEventListener("keydown", (e) => { const b = e.target.closest?.(".tabs > button"); const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!b || !d) return; const l = $$(":scope > button", b.parentElement), n = l[(l.indexOf(b) + d + l.length) % l.length]; e.preventDefault(); n.click(); n.focus(); });
  // 后退、前进：按地址把页签切回去。data-hash 记在 # 后面，data-q="名字" 记在 ? 后面
  nav.onBack.push(() => $$(".tabs:is([data-hash], [data-q])").forEach((h) => { const k = h.dataset.q ? nav.get(h.dataset.q) : location.hash.slice(1), b = $$(":scope > button", h).find((x) => keyOf(x) === k) || (!k && $(":scope > button", h)); if (b && !b.classList.contains("on")) { backing = true; b.click(); backing = false; } }));

  /* ───────── 分段控件：白底滑到新选项 ───────── */
  function thumb(g) {
    const b = $(":scope > button.on", g); let t = $(":scope > .seg-thumb", g);
    if (!b || !b.offsetWidth) { if (t) t.style.opacity = 0; return; }
    if (!t) { t = el('<i class="seg-thumb" aria-hidden="true"></i>'); g.prepend(t); if (g._last) { t.style.transition = "none"; t.style.cssText += g._last; void t.offsetWidth; t.style.transition = ""; } }
    const css = `opacity:1;transform:translate(${b.offsetLeft}px,${b.offsetTop}px);width:${b.offsetWidth}px;height:${b.offsetHeight}px`; t.style.cssText = css; g._last = ";" + css; if (!g.classList.contains("has-thumb")) g.classList.add("has-thumb");
    $$(":scope > button", g).forEach((x) => { const p = String(x === b); if (x.getAttribute("aria-pressed") !== p) x.setAttribute("aria-pressed", p); });
  }
  const ro = new ResizeObserver((es) => es.forEach((e) => (e.target.matches(".tabs") ? inkTabs(e.target) : thumb(e.target))));

  /* 页面随时会重画：新出现的页签、分段、表格行、筛选下拉统一补上行为 */
  function dress(root) {
    const all = (s) => [...(root.matches?.(s) ? [root] : []), ...$$(s, root)];
    all(".tabs").forEach((h) => { if (!h._ro) { h._ro = 1; ro.observe(h); h.setAttribute("role", "tablist"); h._cur = keyOf($("button.on", h) || h); } inkTabs(h); });
    all(".seg").forEach((g) => { if (!g._ro) { g._ro = 1; ro.observe(g); if (!g.getAttribute("role")) g.setAttribute("role", "group"); } thumb(g); });
    all("tr.click").forEach((r) => { if (!r.hasAttribute("tabindex")) r.tabIndex = 0; });
    all("[title]").forEach((n) => { if (n.matches("button, a, .tag, .lock, th") && !n.dataset.tip) { n.dataset.tip = n.title; n.removeAttribute("title"); } });
    all("select[data-combo]").forEach(combo);
  }
  new MutationObserver((ms) => {
    const tabs = new Set(), segs = new Set();
    ms.forEach((m) => { const t = m.target; if (t.matches?.(".tabs-ink, .seg-thumb")) return; if (m.type === "childList") m.addedNodes.forEach((n) => n.nodeType === 1 && !n.matches(".tabs-ink,.seg-thumb,.ripple") && dress(n)); const a = t.closest?.(".tabs"), b = t.closest?.(".seg"); if (a) tabs.add(a); if (b) segs.add(b); });
    tabs.forEach((h) => h.isConnected && inkTabs(h)); segs.forEach((g) => g.isConnected && thumb(g));
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  document.fonts?.ready.then(() => { $$(".tabs").forEach(inkTabs); $$(".seg").forEach(thumb); });

  /* ───────── 列表 ───────── */
  // ↑ ↓ 换选中行，回车打开；所有列表页同一套
  document.addEventListener("keydown", (e) => {
    if (!["ArrowDown", "ArrowUp"].includes(e.key) || e.defaultPrevented || pops.length || layers.length || e.target.closest("input, select, textarea, .tabs, [contenteditable=true], [role=radiogroup]")) return;
    const cur = $$(".tbl tr.click.sel").find((r) => r.offsetParent); if (!cur) return;
    const rows = $$("tr.click", cur.closest("tbody")), n = rows[rows.indexOf(cur) + (e.key === "ArrowDown" ? 1 : -1)]; e.preventDefault(); if (!n) return;
    const i = rows.indexOf(n), id = n.dataset.id ?? n.dataset.i; n.dataset.kb = 1; n.click(); const now = $$("tr.click", cur.isConnected ? cur.closest("tbody") : n.closest("tbody") || document).find((r) => (r.dataset.id ?? r.dataset.i) === id) || $$(".tbl tr.click.sel")[0] || rows[i]; now?.focus({ preventScroll: true }); now?.scrollIntoView({ block: "nearest" });
  });
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("tr.click")) { e.preventDefault(); e.target.click(); } });
  /* 改动落在哪一行：那一行底色闪一下 */
  const flash = (n) => n && replay(n, "fresh", 1700);
  /* 换条件重新取数：旧内容留着、调淡，到了直接换上 */
  function reload(fn, ...hosts) { const hs = (hosts.length ? hosts : $$(".tblwrap tbody, .lsum, .side.detail")).filter((h) => h && h.offsetParent !== null); hs.forEach((h) => h.classList.add("busy")); clearTimeout(reload.t); reload.t = setTimeout(() => { hs.forEach((h) => h.classList.remove("busy")); $$(".busy").forEach((h) => h.classList.remove("busy")); fn(); }, calm() ? 0 : 260); }

  /* 分页：7 页以内全列；更多时首末页常驻、中间省略；每页条数记住。pager(表格脚, {key, unit, note, onPage}) → {slice(全部)} */
  function pager(foot, { key = "list", unit = "条", note: nt = "", size = 20, sizes = [10, 20, 50], onPage, keys = true }) {
    let page = 1, ps = store.get("ps." + key, size), total = 0; if (!sizes.includes(ps)) ps = size;
    foot.classList.add("lfoot");
    foot.innerHTML = `<span class="t-c"></span>${keys ? '<span class="kbh">按 <kbd>↑</kbd> <kbd>↓</kbd> 切换</span>' : ""}${nt ? `<span class="fnote">${nt}</span>` : ""}<span class="pg-r"><label class="ps">每页<select class="fsel sm" aria-label="每页条数">${sizes.map((n) => `<option ${n === ps ? "selected" : ""}>${n}</option>`).join("")}</select>${unit}</label><nav class="pager" aria-label="分页"></nav><label class="jump" hidden>跳至<input class="field" inputmode="numeric" aria-label="跳到第几页">页</label></span>`;
    const pn = $(".pager", foot), jp = $(".jump", foot);
    const nums = (c, n) => (n <= 7 ? Array.from({ length: n }, (_, i) => i + 1) : c <= 4 ? [1, 2, 3, 4, 5, 0, n] : c >= n - 3 ? [1, 0, n - 4, n - 3, n - 2, n - 1, n] : [1, 0, c - 1, c, c + 1, 0, n]);
    const pages = () => Math.max(1, Math.ceil(total / ps));
    function paint() { const n = pages(); page = Math.min(page, n); $(".t-c", foot).innerHTML = `共 <b>${fmt(total)}</b> ${unit}`; pn.innerHTML = `<button type="button" data-d="-1" aria-label="上一页" ${page <= 1 ? "disabled" : ""}>${I("chevl")}</button><span class="nums">${nums(page, n).map((x) => (x ? `<button type="button" data-p="${x}" class="${x === page ? "on" : ""}" ${x === page ? 'aria-current="page"' : ""}>${x}</button>` : '<i>…</i>')).join("")}</span><span class="tp">${page} / ${n}</span><button type="button" data-d="1" aria-label="下一页" ${page >= n ? "disabled" : ""}>${I("chev")}</button>`; jp.hidden = n <= 7; }
    const go = (p) => { p = Math.max(1, Math.min(pages(), p)); if (p === page) return; page = p; reload(() => { onPage(); foot.closest(".tblwrap, .panel")?.scrollIntoView({ block: "start" }); }); };
    pn.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(b.dataset.p ? +b.dataset.p : page + +b.dataset.d); });
    $("select", foot).addEventListener("change", (e) => { ps = +e.target.value; store.set("ps." + key, ps); page = 1; reload(onPage); });
    const jump = (i) => { const v = parseInt(i.value, 10); i.value = ""; if (v) go(v); }; $("input", jp).addEventListener("keydown", (e) => e.key === "Enter" && jump(e.target)); $("input", jp).addEventListener("change", (e) => jump(e.target));
    return { slice(list) { total = list.length; paint(); return list.slice((page - 1) * ps, page * ps); }, reset() { page = 1; }, goTo(i) { page = Math.floor(i / ps) + 1; }, get page() { return page; } };
  }
  /* 表头排序：<th data-sort="键">。点一次降序、再点升序、再点恢复。返回 sorted(列表) */
  function sorter(thead, get, onSort) {
    let k = "", dir = "";
    const paint = () => $$("th[data-sort]", thead).forEach((th) => { const on = th.dataset.sort === k; on ? th.setAttribute("aria-sort", dir === "asc" ? "ascending" : "descending") : th.removeAttribute("aria-sort"); th.tabIndex = 0; let s = $(".so", th); if (!s) { s = el('<span class="so"></span>'); th.classList.contains("r") ? th.prepend(s) : th.append(s); } s.innerHTML = I(on && dir === "asc" ? "up" : "down"); });
    thead.addEventListener("click", (e) => { const th = e.target.closest("th[data-sort]"); if (!th) return; const n = th.dataset.sort; if (k !== n) { k = n; dir = "desc"; } else if (dir === "desc") dir = "asc"; else { k = ""; dir = ""; } paint(); reload(onSort); });
    thead.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("th[data-sort]")) { e.preventDefault(); e.target.click(); } });
    paint();
    const f = (list) => { if (!k) return list; return list.slice().sort((a, b) => { const x = get(a, k), y = get(b, k); return (x > y ? 1 : x < y ? -1 : 0) * (dir === "asc" ? 1 : -1); }); };
    f.active = () => !!k; f.paint = paint; return f;
  }
  /* 勾选和批量操作。wrap 是表格外框；actions: [{label, icon, danger, run(ids, clear)}] */
  function bulk(wrap, { unit = "项", actions }) {
    // 同一个表格换页签时会重新装一次：先把上一次的操作条和监听撤掉，不然一次点击会执行两遍
    wrap._bulk?.abort(); $(":scope > .bulkbar", wrap)?.remove(); wrap._bulk = new AbortController();
    const ck = new Set(), bar = el('<div class="bulkbar" hidden></div>'); wrap.prepend(bar);
    const ids = () => $$("[data-chk]", wrap).map((x) => x.dataset.chk);
    function sync() {
      bar.hidden = !ck.size; bar.innerHTML = `<b>已选 ${ck.size} ${unit}</b><span class="mfg">翻页清空</span>${actions.map((a, i) => `<button type="button" class="btn btn-outline btn-xs ${a.danger ? "danger" : ""}" data-i="${i}">${a.icon ? I(a.icon) : ""}${a.label}</button>`).join("")}<button type="button" class="btn btn-ghost btn-xs" data-clear style="margin-left:auto">取消选择</button>`;
      const l = ids(); $$("[data-chk]", wrap).forEach((x) => { x.checked = ck.has(x.dataset.chk); x.closest("tr")?.classList.toggle("ck", x.checked); }); const all = $("[data-all]", wrap); if (all) { all.checked = l.length > 0 && l.every((i) => ck.has(i)); all.indeterminate = !all.checked && l.some((i) => ck.has(i)); }
    }
    const clear = () => { ck.clear(); sync(); };
    wrap.addEventListener("click", (e) => {
      if (e.target.closest(".chk")) e.stopPropagation();
      const a = e.target.closest("[data-all]"), c = e.target.closest("[data-chk]"), b = e.target.closest(".bulkbar [data-i]");
      if (a) { ids().forEach((i) => (a.checked ? ck.add(i) : ck.delete(i))); sync(); } else if (c) { c.checked ? ck.add(c.dataset.chk) : ck.delete(c.dataset.chk); sync(); } else if (b) actions[+b.dataset.i].run([...ck], clear); else if (e.target.closest("[data-clear]")) clear();
    }, { capture: true, signal: wrap._bulk.signal });
    return { head: '<th class="chk"><input type="checkbox" data-all aria-label="选中本页全部"></th>', cell: (id, name) => `<td class="chk"><input type="checkbox" data-chk="${esc(id)}" aria-label="选中${esc(name || "")}"></td>`, sync, clear, get size() { return ck.size; } };
  }
  /* 批量逐个做：对话框里显示第几个、进度条、每个的结果；可以停下，已做完的保留；失败的排最前 */
  function runBatch(items, { title, name = (x) => x, each = () => "", unit = "项", onDone, ms = 260 }) {
    const body = el('<div><div class="run-h"><span data-n role="status"></span><span data-s></span></div><div class="pbar2"><i></i></div><ul class="feed"></ul></div>'); let i = 0, stop = false, rows = [], tm;
    const d = dialog({ title, body, width: 520, actions: [{ label: "停下", onClick: () => { if (i >= items.length || stop) return true; stop = true; return false; } }], onClose: () => { stop = true; clearTimeout(tm); onDone?.(rows.filter((r) => !r.bad).map((r) => r.x)); } });
    const paint = (end) => { const bad = rows.filter((r) => r.bad); $("[data-n]", body).innerHTML = end ? (i < items.length ? `停下了，做完 <b>${i}</b> / ${items.length} ${unit}` : `<b>${items.length}</b> ${unit}都处理完了`) : `已完成 <b>${i}</b> / ${items.length} ${unit}`; $("[data-s]", body).textContent = `成功 ${rows.length - bad.length}，没成 ${bad.length}`; $(".pbar2", body).classList.toggle("end", !!end); $(".pbar2 i", body).style.width = (i / items.length) * 100 + "%"; $(".feed", body).innerHTML = (end ? [...bad, ...rows.filter((r) => !r.bad)] : rows.slice().reverse()).map((r) => `<li><span>${esc(name(r.x))}</span><span class="${r.bad ? "bad" : "okc"}">${I(r.bad ? "x" : "check")}${esc(r.t)}</span></li>`).join(""); if (end) d.button(0).textContent = "关闭"; };
    (function next() { if (stop || i >= items.length) return paint(true); tm = setTimeout(() => { const r = each(items[i], i) || "好了"; rows.push({ x: items[i], t: r.bad || r, bad: !!r.bad }); i++; paint(); next(); }, ms); })(); paint();
  }

  /* ───────── 可输可选的下拉：<select data-combo>。页面照旧读写 select，外面换成能打字筛的框 ───────── */
  const hl = (t, q) => { const i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1; return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length)); };
  function combo(sel) {
    if (sel._cb) return; const box = sel._cb = el(`<span class="cbx ${sel.matches(".field") ? "block" : ""}"><input type="text" role="combobox" aria-expanded="false" autocomplete="off" spellcheck="false" aria-label="${esc(sel.getAttribute("aria-label") || sel.closest("div")?.querySelector("label")?.textContent || "选择")}"><button type="button" class="cbx-x" tabindex="-1" aria-label="清除">${I("x")}</button>${I("updown", "ic car")}</span>`);
    sel.after(box); sel.hidden = true; const inp = $("input", box), list = el('<div class="cbx-l" role="listbox"></div>'); let q = "", act = 0, items = [];
    const proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value"), cur = () => sel.options[sel.selectedIndex];
    const paint = () => { const on = !!proto.get.call(sel); box.classList.toggle("set", on && !sel.matches(".field") && !sel.options[0]?.value); if (document.activeElement !== inp) inp.value = on || sel.matches(".field") || sel.options[0]?.value ? cur()?.textContent || "" : ""; inp.placeholder = sel.options[0]?.textContent || ""; };
    Object.defineProperty(sel, "value", { get() { return proto.get.call(this); }, set(v) { proto.set.call(this, v); paint(); }, configurable: true });
    const paintList = () => { items = [...sel.options].filter((o) => !q || o.textContent.toLowerCase().includes(q.toLowerCase())); act = Math.min(act, Math.max(0, items.length - 1)); list.innerHTML = items.length ? items.map((o, i) => `<div class="opt2 ${i === act ? "act" : ""}" role="option" data-i="${i}" aria-selected="${o === cur()}"><span>${hl(o.textContent, q)}</span>${I("check")}</div>`).join("") : `<div class="msg2">没有「${esc(q)}」，换个词试试</div>`; $(".act", list)?.scrollIntoView({ block: "nearest" }); };
    const open = () => { if (pop.isOpen(list)) return; act = Math.max(0, sel.selectedIndex); pop.open(box, list, { matchWidth: true, onClose: () => { q = ""; inp.setAttribute("aria-expanded", "false"); setTimeout(paint, 0); } }); inp.setAttribute("aria-expanded", "true"); paintList(); };
    const choose = (o) => { if (!o) return; sel.selectedIndex = o.index; q = ""; pop.close(list); inp.blur(); paint(); sel.dispatchEvent(new Event("change", { bubbles: true })); };
    box.addEventListener("mousedown", (e) => { if (e.target.closest(".cbx-x")) { e.preventDefault(); choose(sel.options[0]); } else if (e.target !== inp) { e.preventDefault(); inp.focus(); open(); } });
    inp.addEventListener("focus", () => { box.classList.add("focus"); inp.select(); }); inp.addEventListener("click", open); inp.addEventListener("blur", () => { box.classList.remove("focus"); setTimeout(() => { pop.close(list); paint(); }, 0); });
    inp.addEventListener("input", () => { q = inp.value.trim(); act = 0; open(); paintList(); });
    inp.addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); if (!pop.isOpen(list)) return open(); act = (act + d + items.length) % items.length; paintList(); } else if (e.key === "Enter") { e.preventDefault(); pop.isOpen(list) ? choose(items[act]) : open(); } });
    list.addEventListener("mousedown", (e) => { e.preventDefault(); const o = e.target.closest(".opt2"); if (o) choose(items[+o.dataset.i]); });
    list.addEventListener("mousemove", (e) => { const o = e.target.closest(".opt2"); if (o && +o.dataset.i !== act) { act = +o.dataset.i; $$(".opt2", list).forEach((x) => x.classList.toggle("act", x === o)); } });
    paint();
  }

  /* ───────── 筛选条：标了 data-f="名字" 的下拉和搜索框归它管。已选条件列成可删的小标签，写进地址，后退能退回去 ─────────
     <div class="toolbar"> 里放常用的；更多的放紧跟着的 <div class="fmore" hidden>，自动出「更多筛选」按钮。 */
  function filters(bar, onChange) {
    const more = bar.nextElementSibling?.matches(".fmore") ? bar.nextElementSibling : null, chips = el('<div class="chips" aria-live="polite"></div>'); (more || bar).after(chips);
    const fs = [...$$("[data-f]", bar), ...(more ? $$("[data-f]", more) : [])], isSearch = (n) => n.tagName === "INPUT", key = (n) => n.dataset.u || n.id || n.dataset.f; let btn;
    if (more) { btn = el(`<button type="button" class="btn btn-outline btn-sm more-btn" aria-expanded="false">${I("sliders")}更多筛选<span class="cnt" hidden></span></button>`); bar.appendChild(btn); btn.addEventListener("click", () => { more.hidden = !more.hidden; btn.setAttribute("aria-expanded", String(!more.hidden)); if (!more.hidden) replay(more, "drop", 200); }); }
    const paint = () => { const on = fs.filter((n) => !isSearch(n) && n.value); fs.forEach((n) => !isSearch(n) && n.classList.toggle("set", !!n.value)); const sig = on.map((n) => key(n) + n.value).join("|"); if (chips._sig !== sig) { chips._sig = sig; chips.innerHTML = on.length ? `<span class="lab">已筛选</span>${on.map((n) => `<span class="fchip"><span class="k">${n.dataset.f}</span>${esc(n.options[n.selectedIndex].textContent)}<button type="button" data-x="${key(n)}" aria-label="去掉${n.dataset.f}">${I("x")}</button></span>`).join("")}<button type="button" class="clear" data-clear>清除全部</button>` : ""; } if (btn) { const c = more ? $$("[data-f]", more).filter((n) => n.value).length : 0, k = $(".cnt", btn); k.hidden = !c; k.textContent = c; } };
    const save = (push) => nav.set(Object.fromEntries(fs.map((n) => [key(n), n.value.trim()])), push), run = () => { paint(); reload(onChange); };
    const read = () => { fs.forEach((n) => (n.value = nav.get(key(n)))); fs.forEach((n) => { if (n.tagName === "SELECT" && n.selectedIndex < 0) n.value = ""; }); paint(); };
    let typing = false; const typed = debounce(() => { save(!typing); typing = true; run(); }, 260);
    fs.forEach((n) => { if (isSearch(n)) { n.addEventListener("input", typed); n.addEventListener("blur", () => (typing = false)); } else n.addEventListener("change", () => { save(true); run(); }); });
    const api = { clear() { fs.forEach((n) => (n.value = "")); save(true); run(); }, get on() { return fs.some((n) => n.value.trim()); }, paint };
    chips.addEventListener("click", (e) => { const x = e.target.closest("[data-x]"); if (x) { fs.find((n) => key(n) === x.dataset.x).value = ""; save(true); run(); } else if (e.target.closest("[data-clear]")) api.clear(); });
    nav.onBack.push(() => { const was = JSON.stringify(fs.map((n) => n.value)); read(); if (JSON.stringify(fs.map((n) => n.value)) !== was) reload(onChange); });
    read(); return api;
  }

  /* ───────── 日历和时间范围 ───────── */
  const NOW = new Date(2026, 11, 22), day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()), add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), md = (d) => `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  function month(y, m, a, b, max) {
    const f = new Date(y, m, 1), lead = (f.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(); let h = "一二三四五六日".split("").map((w) => `<span class="wd">${w}</span>`).join("") + "<i></i>".repeat(lead);
    for (let i = 1; i <= n; i++) { const d = new Date(y, m, i), t = +d; h += `<button type="button" data-d="${t}" ${max && d > max ? "disabled" : ""} class="${t === +day(NOW) ? "today" : ""} ${a && t === +a ? "a" : ""} ${(b || a) && t === +(b || a) ? "b" : ""} ${a && b && t > a && t < b ? "in" : ""}">${i}</button>`; }
    return `<div class="cal">${h}</div>`;
  }
  /* 选一天：datePick(按钮, {value, onChange}) */
  function datePick(btn, { value = NOW, onChange } = {}) {
    let v = day(value), y = v.getFullYear(), m = v.getMonth(); const n = el('<div class="dp"></div>');
    const paint = () => { n.innerHTML = `<div class="cal-h"><button type="button" class="ib" data-m="-1" aria-label="上个月">${I("chevl")}</button><b>${y} 年 ${m + 1} 月</b><button type="button" class="ib" data-m="1" aria-label="下个月">${I("chev")}</button></div>` + month(y, m, v); };
    const label = () => { btn.innerHTML = I("calendar") + `<span>${md(v)}，周${"日一二三四五六"[v.getDay()]}</span>`; };
    btn.addEventListener("click", () => { if (pop.isOpen(n)) return pop.close(n); paint(); pop.open(btn, n, { align: "start" }); });
    n.addEventListener("click", (e) => { const a = e.target.closest("[data-m]"), d = e.target.closest("[data-d]"); if (a) { m += +a.dataset.m; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } paint(); } if (d) { v = new Date(+d.dataset.d); label(); pop.close(n); onChange?.(v); } });
    label(); return { get value() { return v; } };
  }
  /* 时间范围：常用几项一键选，最右的日历按钮里能选任意起止日。timeRange(容器, {value, onChange({key,a,b,label,days})}) */
  const PRE = { today: ["今天", 0, 0], "7d": ["近 7 天", 6, 0], "30d": ["近 30 天", 29, 0], month: ["这个月", NOW.getDate() - 1, 0], lastmonth: ["上个月", null, 0] };
  function timeRange(host, { quick = ["today", "7d", "30d"], value = "7d", onChange, urlKey = "range" }) {
    const T = day(NOW); let key, a, b, y = T.getFullYear(), m = T.getMonth(); host.classList.add("seg", "trange"); host.dataset.own = "";
    const res = (k) => { if (k === "lastmonth") return [new Date(2026, 10, 1), new Date(2026, 10, 30)]; if (PRE[k]) return [add(T, -PRE[k][1]), T]; const x = k.split("~").map((s) => day(new Date(s + "T00:00"))); return x.length === 2 && x.every((d) => !isNaN(d)) ? x : null; };
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const out = () => ({ key, a, b, days: Math.round((b - a) / 864e5) + 1, label: PRE[key]?.[0] || `${md(a)} 至 ${md(b)}` });
    function paint() { const cus = !quick.includes(key); host.innerHTML = quick.map((k) => `<button type="button" class="${k === key ? "on" : ""}" data-k="${k}">${PRE[k][0]}</button>`).join("") + `<button type="button" class="cal-b ${cus ? "on" : ""}" aria-label="选起止日期" data-tip="选起止日期">${I("calendar")}${cus ? `<span>${out().label}</span>` : ""}</button>`; }
    function set(k, fire = true, push = true) { const r = res(k); if (!r) return; key = k; [a, b] = r; paint(); if (fire) { nav.set({ [urlKey]: k === value ? "" : k }, push); onChange(out()); } }
    const n = el('<div class="tr-pop"></div>'); let s, t;
    const paintP = () => { const pm = m ? m - 1 : 11, py = m ? y : y - 1; n.innerHTML = `<div class="trp-l">${Object.entries(PRE).map(([k, v]) => `<button type="button" data-k="${k}" class="${k === key ? "on" : ""}">${v[0]}</button>`).join("")}</div><div class="trp-r"><div class="cal-h"><button type="button" class="ib" data-m="-1" aria-label="往前一个月">${I("chevl")}</button><b>${py} 年 ${pm + 1} 月</b><b class="c2">${y} 年 ${m + 1} 月</b><button type="button" class="ib" data-m="1" aria-label="往后一个月">${I("chev")}</button></div><div class="cals">${month(py, pm, s, t, T)}<div class="c2">${month(y, m, s, t, T)}</div></div><div class="tr-f"><span>${s ? (t ? `${md(s)} 至 ${md(t)}` : `${md(s)} 开始，再点结束那天`) : "点开始那天"}</span><button type="button" class="btn btn-primary btn-xs" data-ok ${s && t ? "" : "disabled"}>看这段时间</button></div></div>`; };
    host.addEventListener("click", (e) => { const c = e.target.closest(".cal-b"), k = e.target.closest("[data-k]"); if (c) { if (pop.isOpen(n)) return pop.close(n); s = a; t = b; paintP(); pop.open(host, n, { align: "end" }); } else if (k && k.dataset.k !== key) set(k.dataset.k); });
    n.addEventListener("click", (e) => { const k = e.target.closest("[data-k]"), mv = e.target.closest("[data-m]"), d = e.target.closest("[data-d]"); if (k) { pop.close(n); set(k.dataset.k); } if (mv) { m += +mv.dataset.m; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } paintP(); } if (d) { const v = new Date(+d.dataset.d); if (!s || t) { s = v; t = null; } else if (v < s) { t = s; s = v; } else t = v; paintP(); } if (e.target.closest("[data-ok]")) { pop.close(n); set(`${iso(s)}~${iso(t)}`); } });
    set(nav.get(urlKey, value), false); nav.onBack.push(() => { const k = nav.get(urlKey, value); if (k !== key) { set(k, false); onChange(out()); } });
    return { get value() { return out(); } };
  }

  /* ───────── 堆叠柱图：图例点一下隐藏、Shift+点只看它；悬停出当天明细；← → 换一天 ───────── */
  function stack(host, o) {
    host.classList.add("schart"); host.innerHTML = '<div class="legend2"></div><div class="cbox"><svg role="img"></svg><div class="ctip"></div></div>'; const lg = $(".legend2", host), box = $(".cbox", host), svg = $("svg", host), tip = $(".ctip", host), hid = new Set(); let D, first = true, lastW = 0;
    const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 2, 5, 10].map((x) => x * p).find((x) => x >= v) || p; };
    function draw(grow) {
      const W = box.clientWidth, H = box.clientHeight; if (!W) return; lastW = W; const L = 48, R = 4, T = 10, B = 26, iw = W - L - R, ih = H - T - B, tot = D.rows.map((r) => r.v.reduce((s, v, k) => s + (hid.has(k) ? 0 : v), 0)), peak = Math.max(...tot, 1), st = Math.max(1, nice(peak / 4)), tk = Math.max(2, Math.ceil(peak / st)), mx = st * tk, n = D.rows.length, sl = iw / n, bw = Math.min(44, sl * (n > 20 ? .62 : .54));
      let h = ""; for (let t = 0; t <= tk; t++) { const y = T + ih - (ih * t) / tk; h += `<line class="${t ? "g" : "b"}" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text x="${L - 8}" y="${y + 4}" text-anchor="end">${st * t}</text>`; }
      const ev = n > 20 ? Math.ceil(n / (W < 520 ? 5 : 8)) : n > 10 && W < 520 ? 3 : n > 14 ? 2 : 1;
      D.rows.forEach((r, i) => { const x = L + sl * i + (sl - bw) / 2; let y = T + ih; h += `<rect class="hov" data-i="${i}" tabindex="${i ? -1 : 0}" role="button" aria-label="${r.full || r.label}，共 ${tot[i]} ${D.unit}" x="${L + sl * i}" y="${T}" width="${sl}" height="${ih}"/><g class="${grow ? "grow" : ""}" style="transform-origin:0 ${T + ih}px;animation-delay:${Math.min(i, 8) * 18}ms">`; r.v.forEach((v, k) => { if (hid.has(k) || !v) return; const q = (v / mx) * ih; y -= q; h += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, q - 1.5).toFixed(1)}" rx="2" style="fill:${D.series[k].c}" pointer-events="none"/>`; }); h += "</g>"; if (i % ev === (n - 1) % ev) h += `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" class="${r.now ? "now" : ""}">${r.label}</text>`; });
      if (hid.size === D.series.length) h += `<text x="${L + iw / 2}" y="${T + ih / 2}" text-anchor="middle">都隐藏了，点上面的图例恢复</text>`;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = h;
    }
    const legend = () => (lg.innerHTML = D.series.map((s, k) => `<button type="button" aria-pressed="${!hid.has(k)}" data-k="${k}" data-tip="点一下${hid.has(k) ? "显示" : "隐藏"}，按住 Shift 点只看它"><i class="sdot" style="background:${s.c}"></i>${s.n}</button>`).join(""));
    lg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const k = +b.dataset.k; if (e.shiftKey) { const solo = hid.size === D.series.length - 1 && !hid.has(k); hid.clear(); if (!solo) D.series.forEach((_, i) => i !== k && hid.add(i)); } else hid.has(k) ? hid.delete(k) : hid.add(k); legend(); draw(); $(`[data-k="${k}"]`, lg).focus(); });
    const show = (t, cx) => { const i = +t.dataset.i, r = D.rows[i]; $$(".hov.on", svg).forEach((x) => x.classList.remove("on")); t.classList.add("on"); let s = 0; const rows = D.series.map((x, k) => (hid.has(k) ? "" : ((s += r.v[k]), `<div><i class="sdot" style="background:${x.c}"></i><span>${x.n}</span><b>${r.v[k]} ${D.unit}</b></div>`))).reverse().join(""); tip.innerHTML = `<div class="tt"><span>${r.full || r.label}</span><b>${s} ${D.unit}</b></div>${rows}`; const q = box.getBoundingClientRect(), w = tip.offsetWidth; let x = cx - q.left + 16; if (x + w > q.width) x = cx - q.left - w - 16; tip.style.left = Math.max(4, x) + "px"; tip.style.top = "8px"; tip.classList.add("on"); }, off = () => { tip.classList.remove("on"); $$(".hov.on", svg).forEach((x) => x.classList.remove("on")); };
    svg.addEventListener("mousemove", (e) => { const t = e.target.closest(".hov"); t ? show(t, e.clientX) : off(); }); svg.addEventListener("mouseleave", off); svg.addEventListener("focusin", (e) => { const t = e.target.closest(".hov"), r = t?.getBoundingClientRect(); if (t) show(t, r.left + r.width / 2); }); svg.addEventListener("focusout", off);
    svg.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], a = $$(".hov", svg), c = a.indexOf(document.activeElement); if (d && c >= 0) { e.preventDefault(); a[(c + d + a.length) % a.length].focus(); } if (e.key === "Enter" && c >= 0) o.onPick?.(D.rows[c]); }); svg.addEventListener("click", (e) => { const t = e.target.closest(".hov"); if (t) o.onPick?.(D.rows[+t.dataset.i]); });
    new ResizeObserver(() => { if (box.clientWidth !== lastW) { draw(first); first = false; } }).observe(box);
    return { set(d) { D = d; legend(); draw(!calm()); lastW = box.clientWidth; first = false; } };
  }

  /* ───────── 未保存栏：改了几项写几项；点站内链接离开前先问 ───────── */
  function savebar({ onSave, onDiscard }) {
    const n = document.body.appendChild(el('<div class="savebar" id="sv" role="region" aria-label="没保存的修改"><span class="st"><i></i><span></span></span><button type="button" class="btn btn-ghost btn-sm" id="svX">放弃</button><button type="button" class="btn btn-primary btn-sm" id="svGo">保存</button></div>')), ch = new Map();
    const paint = () => { if (ch.size) $(".st span", n).textContent = `${ch.size} 项没保存：${[...ch.values()].slice(0, 2).join("、")}${ch.size > 2 ? " 等" : ""}`; n.classList.toggle("on", ch.size > 0); };
    const save = () => new Promise((r) => { const b = $("#svGo", n); b.disabled = true; b.innerHTML = '<span class="spin"></span>正在保存'; setTimeout(() => { b.disabled = false; b.textContent = "保存"; const k = ch.size; onSave([...ch.keys()]); ch.clear(); paint(); toast(`保存了 ${k} 项设置`); r(); }, 450); });
    $("#svGo", n).addEventListener("click", save); $("#svX", n).addEventListener("click", () => { const k = [...ch.keys()]; ch.clear(); paint(); onDiscard(k); note(`放弃了 ${k.length} 项修改`); });
    document.addEventListener("click", (e) => { const a = e.target.closest("a[href]"); if (!a || !ch.size || a.getAttribute("href").startsWith("#") || a.closest(".modal")) return; e.preventDefault(); e.stopPropagation(); dialog({ title: `还有 ${ch.size} 项修改没保存`, icon: "info", body: "<p>离开这一页，没保存的修改会丢失。</p>", actions: [{ label: "留在这一页" }, { label: "放弃并离开", onClick: () => { ch.clear(); location.href = a.href; } }, { label: "保存并离开", kind: "primary", onClick: () => { save().then(() => (location.href = a.href)); } }] }); }, true);
    addEventListener("beforeunload", (e) => { if (ch.size) { e.preventDefault(); e.returnValue = ""; } });
    return { set(k, changed, label) { changed ? ch.set(k, label) : ch.delete(k); paint(); }, get size() { return ch.size; } };
  }

  /* 开关：点了马上变，页面用 onChange 接 */
  function sw(b, onChange) { b.addEventListener("click", (e) => { e.preventDefault(); const v = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", v); onChange?.(v, () => b.setAttribute("aria-checked", !v)); }); }
  /* 逐字写出来（导师的回答）。返回 stop() */
  function type(n, done, speed = 3) {
    if (calm()) { done?.(); return () => {}; }
    const parts = []; (function walk(x) { x.childNodes.forEach((c) => { if (c.nodeType === 3 && c.nodeValue.trim()) { parts.push([c, c.nodeValue]); c.nodeValue = ""; } else if (c.nodeType === 1) { if (c.matches(".formula, .tools, .src, svg, .btn")) { c.style.visibility = "hidden"; parts.push([c, null]); } else walk(c); } }); })(n);
    n.classList.add("typing-on"); let i = 0, j = 0, raf, over = false; const fin = () => { if (over) return; over = true; cancelAnimationFrame(raf); parts.forEach(([c, t]) => (t == null ? (c.style.visibility = "") : (c.nodeValue = t))); n.classList.remove("typing-on"); done?.(); };
    const step = () => { if (!n.isConnected) return; let k = speed; while (k > 0 && i < parts.length) { const [c, t] = parts[i]; if (t == null) { c.style.visibility = ""; replay(c, "tab-in", 300); i++; j = 0; k = 0; break; } j = Math.min(t.length, j + k); c.nodeValue = t.slice(0, j); k = 0; if (j >= t.length) { i++; j = 0; } } i < parts.length ? (raf = requestAnimationFrame(step)) : fin(); }; raf = requestAnimationFrame(step);
    return (keep) => { if (over) return; if (keep) { over = true; cancelAnimationFrame(raf); n.classList.remove("typing-on"); parts.forEach(([c, t]) => t == null && c.style.visibility && c.remove()); done?.(); } else fin(); };
  }

  // 密码多稳：0 没写 1 太弱 2 还行 3 够稳
  const pwLevel = (v) => (!v ? 0 : v.length < 8 ? 1 : [/[a-z]/i, /\d/, /[^a-z\d]/i].filter((x) => x.test(v)).length + (v.length > 11) > 2 ? 3 : 2);

  window.DT = { pwLevel, I, $, $$, esc, el, fmt, calm, debounce, replay, store, nav, pop, layers, openModal, closeModal, dialog, confirm, sheet, menu, toast, warn, note, undo, action, copy, tasks, task, count, swap, setNum, confetti, blurText, dress, flash, reload, pager, sorter, bulk, runBatch, combo, filters, datePick, timeRange, stack, savebar, sw, type, hl, trap };
  // 打开页面时按 ?名字= 选好页签（要在页面脚本第一次画列表之前）
  $$(".tabs[data-q]").forEach((h) => { const k = nav.get(h.dataset.q), b = k && $$(":scope > button", h).find((x) => keyOf(x) === k); if (b) $$(":scope > button", h).forEach((x) => x.classList.toggle("on", x === b)); });
  dress(document);
  document.addEventListener("DOMContentLoaded", () => dress(document.body));
})();
