"use strict";
/* ===== 登录 / 注册：无顶部导航；第一个注册的账号成为管理员 ===== */
Object.assign(P, {
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M4 4l16 16M10.6 6A9.9 9.9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.9 3.7M6.5 7.6A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.3-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
});

const LG = { mode: "login", busy: false, closed: false, redirect: false, show: {} };

const LG_CSS = `
.lg-body{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:56px 20px 40px;background:radial-gradient(1200px 520px at 50% -10%,var(--soft) 0,var(--bg) 60%)}
.lg-body .avrow .av{box-shadow:0 0 0 4px var(--bg)}
.lg-body h1{font-family:var(--serif);font-size:44px;line-height:1.2;margin:24px 0 8px;text-align:center}
.lg-lead{font-size:16px;color:var(--sub);margin:0 0 26px;text-align:center}
.lg-card{width:440px;background:var(--card);border:1px solid var(--line);border-radius:22px;padding:24px 28px 26px;box-shadow:0 12px 40px rgba(60,50,30,.06)}
.lg-card .seg{width:100%;margin-bottom:20px}
.lg-card .seg button{flex:1;height:34px;font-size:14px}
.lg-pw{position:relative}
.lg-pw .inp{padding-right:44px}
.lg-eye{position:absolute;right:6px;top:4px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:var(--sub)}
.lg-eye:hover{background:var(--hover);color:var(--ink)}
.lg-card .inp{height:44px;font-size:15px}
.lg-err{color:var(--bad);font-size:13px;display:flex;align-items:center;gap:5px}
.inp.bad{border-color:#D99A8B;box-shadow:0 0 0 3px var(--badbg)}
.lg-card .inp[disabled]{background:var(--soft);cursor:not-allowed}
.lg-sub{width:100%;height:46px;border-radius:999px;font-size:15px;margin-top:6px}
.lg-note{display:flex;gap:10px;align-items:flex-start;border-radius:12px;padding:10px 14px;font-size:13px;margin-bottom:16px;line-height:1.6}
.lg-note.info{background:var(--hover);color:var(--text)}
.lg-note.warn{background:var(--warnbg);color:var(--warnt)}
.lg-note.bad{background:var(--badbg);color:var(--bad)}
.lg-note svg{margin-top:2px}
.lg-foot{margin-top:18px;font-size:13px;color:var(--sub);text-align:center;max-width:440px;line-height:1.7}
.lg-proto{margin-top:26px;display:flex;gap:16px;align-items:center;font-size:12px;color:var(--sub);border:1px dashed var(--strong);border-radius:14px;padding:8px 14px}
.lg-proto label{display:flex;align-items:center;gap:6px;cursor:pointer}
`;

PAGES.login = {
  render(el) {
    const st = document.createElement("style");
    st.textContent = LG_CSS;
    document.head.appendChild(st);
    el.innerHTML = `<div class="lg-body">
      <div class="avrow">${["tutor", "guide", "solve", "quiz", "research", "viz", "reader"].map((k) => av(k, 58)).join("")}</div>
      <h1 id="lg-h"></h1><p class="lg-lead" id="lg-lead"></p>
      <div class="lg-card rise" id="lg-card"></div>
      <div class="lg-foot">单人在本机使用时可以关闭多用户模式，之后打开 DeepTutor 不需要登录。</div>
      <div class="lg-proto">原型开关
        <label><input type="checkbox" data-a="lg-redirect">从其他页面跳过来（未登录）</label>
        <label><input type="checkbox" data-a="lg-closed">管理员已关闭注册</label>
        <span>演示密码：deeptutor</span></div>
    </div>`;
    this.card();
  },

  card() {
    const reg = LG.mode === "register";
    document.getElementById("lg-h").textContent = reg ? "创建你的账号" : "欢迎回到 DeepTutor";
    document.getElementById("lg-lead").textContent = reg ? "注册后就有自己的学习空间、科目和导师。" : "登录后接着昨天的复习和精通之路往下学。";
    const pw = (id, ph, ac) => `<div class="lg-pw"><input class="inp" id="${id}" type="${LG.show[id] ? "text" : "password"}" placeholder="${ph}" autocomplete="${ac}"><button class="lg-eye" type="button" data-a="lg-eye" data-id="${id}" aria-label="${LG.show[id] ? "隐藏密码" : "显示密码"}">${ic(LG.show[id] ? "eyeoff" : "eye", 17)}</button></div>`;
    let body;
    if (reg && LG.closed) {
      body = `<div class="lg-note warn">${ic("lock", 16)}<span><b>注册已关闭。</b>这个 DeepTutor 只能由管理员添加账号，请联系管理员给你开通，或者用已有账号登录。</span></div>
        <div class="fld"><label>用户名</label><input class="inp" disabled placeholder="注册已关闭"></div>
        <div class="fld"><label>密码</label><input class="inp" disabled placeholder="注册已关闭"></div>
        <button class="btn lg-sub dis" disabled>注册</button>
        <div class="row" style="justify-content:center;margin-top:14px"><button class="link small" data-a="lg-mode" data-m="login">用已有账号登录</button></div>`;
    } else if (reg) {
      body = `<div class="lg-note info">${ic("shield", 16)}<span>第一个注册的账号会成为<b>管理员</b>，可以添加用户、审核上架内容和设置 AI 用量上限；之后注册的都是学习者。</span></div>
        <div class="fld"><label>用户名</label><input class="inp" id="lg-u" placeholder="比如 chenyinuo 或邮箱" autocomplete="username"><div class="lg-err" id="lg-u-e" hidden></div></div>
        <div class="fld"><label>密码</label>${pw("lg-p", "至少 8 位", "new-password")}<div class="lg-err" id="lg-p-e" hidden></div></div>
        <div class="fld"><label>确认密码</label>${pw("lg-p2", "再输一次密码", "new-password")}<div class="lg-err" id="lg-p2-e" hidden></div></div>
        <button class="btn lg-sub" data-a="lg-submit" id="lg-sub">注册并进入</button>
        <div class="row muted small" style="justify-content:center;margin-top:14px;gap:4px">已经有账号？<button class="link small" data-a="lg-mode" data-m="login">去登录</button></div>`;
    } else {
      body = `${LG.redirect ? `<div class="lg-note warn">${ic("lock", 16)}<span>你要打开的“学习市场”需要先登录，登录后会自动回到那一页。</span></div>` : ""}
        <div class="lg-note bad" id="lg-bad" hidden>${ic("warn", 16)}<span>用户名或密码不对，请再试一次。连续输错 5 次会锁定 10 分钟。</span></div>
        <div class="fld"><label>用户名</label><input class="inp" id="lg-u" placeholder="用户名或邮箱" value="chenyinuo" autocomplete="username"><div class="lg-err" id="lg-u-e" hidden></div></div>
        <div class="fld"><label class="row" style="justify-content:space-between">密码<button class="link small muted" data-a="lg-forgot">忘记密码？</button></label>${pw("lg-p", "输入密码", "current-password")}<div class="lg-err" id="lg-p-e" hidden></div></div>
        <button class="btn lg-sub" data-a="lg-submit" id="lg-sub">登录</button>
        <div class="row muted small" style="justify-content:center;margin-top:14px;gap:4px">还没有账号？<button class="link small" data-a="lg-mode" data-m="register">注册一个</button></div>`;
    }
    document.getElementById("lg-card").innerHTML = `<div class="seg">${[["login", "登录"], ["register", "注册"]].map((m) => `<button class="${m[0] === LG.mode ? "on" : ""}" data-a="lg-mode" data-m="${m[0]}">${m[1]}</button>`).join("")}</div>${body}`;
    document.querySelectorAll("#lg-card .inp:not([disabled])").forEach((i) => i.addEventListener("keydown", (e) => { if (e.key === "Enter") HANDLERS["lg-submit"](); }));
    document.querySelectorAll("#lg-card .inp").forEach((i) => i.addEventListener("input", () => { i.classList.remove("bad"); const e = document.getElementById(i.id + "-e"); if (e) e.hidden = true; }));
  },

  err(id, msg) {
    const e = document.getElementById(id + "-e");
    e.innerHTML = `${ic("warn", 14)}${msg}`;
    e.hidden = false;
    document.getElementById(id).classList.add("bad");
  },
};

Object.assign(HANDLERS, {
  "lg-mode": (b) => { LG.mode = b.dataset.m; PAGES.login.card(); },
  "lg-eye": (b) => {
    const id = b.dataset.id;
    const v = document.getElementById(id).value;
    LG.show[id] = !LG.show[id];
    const inp = document.getElementById(id);
    inp.type = LG.show[id] ? "text" : "password";
    b.innerHTML = ic(LG.show[id] ? "eyeoff" : "eye", 17);
    b.setAttribute("aria-label", LG.show[id] ? "隐藏密码" : "显示密码");
    inp.value = v;
  },
  "lg-redirect": (b) => { LG.redirect = b.checked; LG.mode = "login"; PAGES.login.card(); },
  "lg-closed": (b) => { LG.closed = b.checked; LG.mode = "register"; PAGES.login.card(); },
  "lg-forgot": () => openModal(`<h3>忘记密码</h3><p class="muted">DeepTutor 不发送找回邮件。请联系管理员为你生成一次性密码，用它登录后在“个人资料”里改成新密码。</p><div class="mfoot"><button class="btn" data-a="close">知道了</button></div>`),
  "lg-submit": () => {
    if (LG.busy) return;
    const sub = document.getElementById("lg-sub");
    if (!sub) return;
    const u = document.getElementById("lg-u").value.trim();
    const p = document.getElementById("lg-p").value;
    const bad = document.getElementById("lg-bad");
    if (bad) bad.hidden = true;
    let ok = true;
    if (!u) { PAGES.login.err("lg-u", "请输入用户名"); ok = false; }
    if (!p) { PAGES.login.err("lg-p", "请输入密码"); ok = false; }
    if (LG.mode === "register") {
      const p2 = document.getElementById("lg-p2").value;
      if (p && p.length < 8) { PAGES.login.err("lg-p", "密码至少 8 位"); ok = false; }
      if (!p2) { PAGES.login.err("lg-p2", "请再输一次密码"); ok = false; }
      else if (p && p2 !== p) { PAGES.login.err("lg-p2", "两次输入的密码不一致"); ok = false; }
      if (u && /^(chenyinuo|zhoulan)$/i.test(u)) { PAGES.login.err("lg-u", "这个用户名已经被注册了"); ok = false; }
    }
    if (!ok) return;
    LG.busy = true;
    sub.classList.add("dis");
    sub.innerHTML = `<span class="spin" style="border-color:var(--strong);border-top-color:var(--ink)"></span>${LG.mode === "register" ? "正在创建账号…" : "正在登录…"}`;
    setTimeout(() => {
      LG.busy = false;
      if (LG.mode === "login" && p !== "deeptutor") {
        sub.classList.remove("dis");
        sub.textContent = "登录";
        bad.hidden = false;
        document.getElementById("lg-p").classList.add("bad");
        document.getElementById("lg-p").select();
        return;
      }
      toast(LG.mode === "register" ? "账号已创建，欢迎来到 DeepTutor" : "登录成功");
      setTimeout(() => go(LG.redirect ? "market" : "home"), 500);
    }, 800);
  },
});
