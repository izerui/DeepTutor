"use strict";
/* ===== 个人资料：头像、用户名、修改密码、学习进度、跨设备会话交接、注销账号 ===== */
Object.assign(P, {
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
});

const PF = {
  color: "#D9D1C1", eye: "round", img: "", name: "陈一诺", user: "chenyinuo@xinghe.edu",
  timer: null, left: 0,
};
const PF_COLORS = ["#D9D1C1", "#F2B49B", "#C8C2E8", "var(--goodline)", "#B9D0E8", "var(--warnline)", "#F4B3C3", "#B8DCD6"];
const PF_EYES = [["round", "圆眼"], ["pill", "竖眼"], ["dot", "豆豆眼"], ["side", "侧看"], ["white", "白眼"]];

function pfAvatar(s) {
  if (PF.img) return `<img class="pf-img" src="${PF.img}" width="${s}" height="${s}" alt="头像">`;
  AV.pfme = { c: PF.color, e: PF.eye };
  return av("pfme", s);
}

PAGES.profile = {
  render(el) {
    if (!document.getElementById("pf-style")) {
      const st = document.createElement("style");
      st.id = "pf-style";
      st.textContent = PF_CSS;
      document.head.appendChild(st);
    }
    const week = [["11-25", 2.8], ["11-26", 3.6], ["11-27", 4.2], ["11-28", 1.5], ["11-29", 3.9], ["11-30", 2.4], ["今天", 1.2]];
    el.innerHTML = `${topnav("")}
    <div class="pbody"><div class="pf-wrap">
      <div class="pf-head">
        <div class="pf-avbig" id="pf-avbig">${pfAvatar(84)}</div>
        <div><h1 class="serif" id="pf-hname">${PF.name}</h1><div class="muted"><span id="pf-huser">${PF.user}</span> · 学习者 · 2025-09-11 注册</div>
        <div class="row" style="margin-top:8px;gap:6px"><span class="tag">考研 2027 等 3 个学习空间</span><span class="tag ok">${ic("check", 12)}已连续学习 12 天</span></div></div>
        <div class="row" style="margin-left:auto"><button class="btn ghost" data-a="go" data-p="settings">${ic("cpu", 15)}设置</button></div>
      </div>

      <div class="pf-grid">
        <div class="pf-col">
          <section class="card pf-card">
            <h3>头像与名字</h3>
            <div class="pf-avrow">
              <div class="pf-avprev" id="pf-avprev">${pfAvatar(72)}</div>
              <div style="flex:1;min-width:0">
                <div class="pf-lab">颜色</div>
                <div class="pf-colors" id="pf-colors">${PF_COLORS.map((c) => `<button class="pf-sw${c === PF.color && !PF.img ? " on" : ""}" style="background:${c}" data-a="pf-color" data-c="${c}" aria-label="颜色 ${c}"></button>`).join("")}</div>
                <div class="pf-lab">眼睛</div>
                <div class="pf-eyes" id="pf-eyes">${PF_EYES.map((e) => `<button class="pf-eye${e[0] === PF.eye && !PF.img ? " on" : ""}" data-a="pf-eye" data-e="${e[0]}" title="${e[1]}">${(AV.pfeye = { c: PF.color, e: e[0] }, av("pfeye", 30))}</button>`).join("")}</div>
                <div class="row" style="margin-top:12px"><label class="btn sm ghost pf-up">${ic("camera", 14)}上传照片<input type="file" accept="image/*" id="pf-file" hidden></label><button class="btn sm ghost" data-a="pf-reset" id="pf-resetbtn" ${PF.img ? "" : "disabled"}>换回眼睛头像</button></div><div class="muted small" style="margin-top:6px">也可以上传照片：JPG / PNG，不超过 2 MB</div>
              </div>
            </div>
            <div class="fld" style="margin-top:18px"><label>显示名称</label><input class="inp" id="pf-name" value="${PF.name}" maxlength="20"></div>
            <div class="fld"><label>用户名（用于登录）</label><input class="inp" id="pf-user" value="${PF.user}"><div class="pf-err" id="pf-uerr"></div></div>
            <div class="row" style="justify-content:flex-end"><button class="btn" data-a="pf-save">保存</button></div>
          </section>

          <section class="card pf-card">
            <h3>修改密码</h3>
            <div class="fld"><label>当前密码 <b>*</b></label><input class="inp" type="password" id="pf-old" autocomplete="current-password"></div>
            <div class="fld"><label>新密码 <b>*</b></label><input class="inp" type="password" id="pf-new" autocomplete="new-password" placeholder="至少 8 位，包含字母和数字"><div class="pf-meter"><i id="pf-meter"></i></div><div class="muted small" id="pf-mtext">密码强度</div></div>
            <div class="fld"><label>再次输入新密码 <b>*</b></label><input class="inp" type="password" id="pf-new2" autocomplete="new-password"><div class="pf-err" id="pf-perr"></div></div>
            <div class="row" style="justify-content:space-between"><span class="muted small">改完后其他设备需要重新登录</span><button class="btn" data-a="pf-pw" id="pf-pwbtn">更新密码</button></div>
          </section>

          <section class="card pf-card pf-danger">
            <h3>注销账号</h3>
            <p class="muted" style="margin:0 0 12px">你的学习空间、对话、笔记、错题和上传的资料会全部删除，不能恢复。你作为作者上架的内容会从学习市场下架。</p>
            <div class="row"><button class="btn ghost" data-a="toast" data-m="已开始打包，完成后在“设置 › 数据迁移”下载">${ic("download", 14)}先导出我的数据</button><button class="btn danger" data-a="pf-del">注销账号</button></div>
          </section>
        </div>

        <div class="pf-col">
          <section class="card pf-card">
            <div class="row" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0">学习进度</h3><button class="btn sm ghost" data-a="go" data-p="learning">去学习</button></div>
            <div class="pf-stats">${[["18.6", "小时", "近 7 天学习"], ["23", "个", "已掌握知识点"], ["71%", "", "近 30 天正确率"]].map((s) => `<div class="pf-st"><div class="n serif">${s[0]}<small>${s[1]}</small></div><div class="muted small">${s[2]}</div></div>`).join("")}</div>
            <div class="pf-lab" style="margin-top:16px">各科掌握度</div>
            ${SUBJECTS.map((s) => `<div class="pf-subj">${av(s.k, 30)}<div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between"><b>${s.n}</b><span class="muted small">${s.s}</span></div><div class="pf-bar"><i style="width:${s.pct}%"></i></div></div><span class="pf-pct">${s.pct}%</span></div>`).join("")}
            <div class="pf-lab" style="margin-top:16px">近 7 天学习时长</div>
            <div class="pf-week">${week.map((d) => `<div class="pf-wd"><span class="muted small">${d[1]}h</span><i class="${d[0] === "今天" ? "now" : ""}" style="height:${d[1] * 22}px"></i><span class="small ${d[0] === "今天" ? "" : "muted"}">${d[0]}</span></div>`).join("")}</div>
            <div class="muted small" style="margin-top:8px">今天还没学完：2 道到期题、第 6 关讲解第 2 段。</div>
          </section>

          <section class="card pf-card">
            <h3>跨设备会话交接</h3>
            <p class="muted" style="margin:0 0 12px">在电脑上聊到一半，换到手机或平板接着聊。交接码 5 分钟内有效，只能用一次。</p>
            <div class="seg" style="margin-bottom:14px"><button class="on" data-a="pf-hmode" data-m="send">交给另一台设备</button><button data-a="pf-hmode" data-m="recv">从另一台设备接过来</button></div>
            <div id="pf-hand"></div>
          </section>

          <section class="card pf-card">
            <h3>已登录的设备</h3>
            <div class="lst" style="margin:6px 0 0">${[["cpu", "MacBook · Chrome", "上海 · 当前设备", true], ["phone", "iPhone · DeepTutor 网页", "上海 · 2 小时前", false], ["cpu", "图书馆电脑 · Edge", "上海 · 3 天前", false]].map((d) => `<div class="li">${ic(d[0], 16)}<div style="flex:1"><b style="font-weight:600">${d[1]}</b><div class="muted small">${d[2]}</div></div>${d[3] ? '<span class="tag ok">当前</span>' : '<button class="btn sm ghost" data-a="pf-logout">退出登录</button>'}</div>`).join("")}</div>
          </section>
        </div>
      </div>
    </div></div>`;
    this.hand("send");
    document.getElementById("pf-file").addEventListener("change", (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 2 * 1024 * 1024) { toast("图片超过 2 MB，换一张小一点的", false); return; }
      const r = new FileReader();
      r.onload = () => { PF.img = r.result; this.refreshAv(); toast("头像已更新"); };
      r.readAsDataURL(f);
    });
    document.getElementById("pf-new").addEventListener("input", (e) => this.meter(e.target.value));
    ["pf-new", "pf-new2"].forEach((id) => document.getElementById(id).addEventListener("input", () => {
      const a = document.getElementById("pf-new").value, b = document.getElementById("pf-new2").value;
      document.getElementById("pf-perr").textContent = b && a !== b ? "两次输入的新密码不一致" : "";
    }));
  },
  refreshAv() {
    document.getElementById("pf-avbig").innerHTML = pfAvatar(84);
    document.getElementById("pf-avprev").innerHTML = pfAvatar(72);
    document.querySelectorAll(".pf-sw").forEach((x) => x.classList.toggle("on", !PF.img && x.dataset.c === PF.color));
    document.querySelectorAll(".pf-eye").forEach((x) => {
      x.classList.toggle("on", !PF.img && x.dataset.e === PF.eye);
      AV.pfeye = { c: PF.color, e: x.dataset.e };
      x.innerHTML = av("pfeye", 30);
    });
    document.getElementById("pf-resetbtn").disabled = !PF.img;
  },
  meter(v) {
    let s = 0;
    if (v.length >= 8) s++;
    if (/[a-zA-Z]/.test(v) && /\d/.test(v)) s++;
    if (v.length >= 12 || /[^a-zA-Z0-9]/.test(v)) s++;
    const m = document.getElementById("pf-meter");
    m.style.width = (v ? [18, 40, 70, 100][s] : 0) + "%";
    m.style.background = ["var(--bad)", "var(--bad)", "var(--warn)", "var(--ok)"][s];
    document.getElementById("pf-mtext").textContent = v ? "密码强度：" + ["太短", "弱", "中", "强"][s] : "密码强度";
  },
  hand(mode) {
    clearInterval(PF.timer);
    const box = document.getElementById("pf-hand");
    const items = SESSIONS.flatMap((g) => g.items.map((i) => `${g.g} · ${i.t}`));
    box.innerHTML = mode === "send"
      ? `<div class="fld"><label>要交接的对话</label><select class="inp">${items.map((t) => `<option>${t}</option>`).join("")}</select></div>
         <div id="pf-code"><button class="btn" data-a="pf-gen">${ic("qr", 15)}生成交接码</button></div>`
      : `<div class="fld"><label>输入另一台设备上显示的 6 位交接码</label><div class="row"><input class="inp pf-codein" id="pf-codein" maxlength="7" placeholder="比如 K7Q 2M9"><button class="btn" data-a="pf-recv">接过来</button></div><div class="pf-err" id="pf-cerr"></div></div>
         <div class="muted small">也可以用手机相机扫电脑上的二维码，直接打开对话。</div>`;
  },
};

function pfQR(seed) {
  const n = 21, c = 6;
  let x = seed, out = "";
  const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  const finder = (r, k) => (r >= 0 && r < 7 && k >= 0 && k < 7);
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
    const inF = finder(r, k) || finder(r, k - 14) || finder(r - 14, k);
    if (inF) continue;
    if (rnd() > 0.52) out += `<rect x="${k * c}" y="${r * c}" width="${c}" height="${c}"/>`;
  }
  const fp = (ox, oy) => `<rect x="${ox}" y="${oy}" width="42" height="42" rx="4"/><rect x="${ox + 6}" y="${oy + 6}" width="30" height="30" rx="2" fill="var(--card)"/><rect x="${ox + 12}" y="${oy + 12}" width="18" height="18" rx="2"/>`;
  return `<svg width="150" height="150" viewBox="-6 -6 138 138" fill="var(--ink)"><rect x="-6" y="-6" width="138" height="138" fill="var(--card)"/>${out}${fp(0, 0)}${fp(84, 0)}${fp(0, 84)}</svg>`;
}

Object.assign(HANDLERS, {
  "pf-color": (b) => { PF.color = b.dataset.c; PF.img = ""; PAGES.profile.refreshAv(); },
  "pf-eye": (b) => { PF.eye = b.dataset.e; PF.img = ""; PAGES.profile.refreshAv(); },
  "pf-reset": () => { PF.img = ""; document.getElementById("pf-file").value = ""; PAGES.profile.refreshAv(); toast("已换回眼睛头像"); },
  "pf-save": () => {
    const n = document.getElementById("pf-name").value.trim();
    const u = document.getElementById("pf-user").value.trim();
    const err = document.getElementById("pf-uerr");
    if (!n) { toast("显示名称不能为空", false); return; }
    if (!/^[\w.-]+(@[\w.-]+)?$/.test(u)) { err.textContent = "用户名只能包含字母、数字、点、下划线和 @"; return; }
    if (u === "liuqing@xinghe.edu") { err.textContent = "这个用户名已经有人用了"; return; }
    err.textContent = "";
    PF.name = n; PF.user = u;
    document.getElementById("pf-hname").textContent = n;
    document.getElementById("pf-huser").textContent = u;
    toast("已保存");
  },
  "pf-pw": (b) => {
    const o = document.getElementById("pf-old").value, a = document.getElementById("pf-new").value, c = document.getElementById("pf-new2").value;
    const err = document.getElementById("pf-perr");
    if (!o || !a || !c) { err.textContent = "三项都要填"; return; }
    if (a.length < 8 || !/[a-zA-Z]/.test(a) || !/\d/.test(a)) { err.textContent = "新密码至少 8 位，并且同时包含字母和数字"; return; }
    if (a !== c) { err.textContent = "两次输入的新密码不一致"; return; }
    if (a === o) { err.textContent = "新密码不能和当前密码相同"; return; }
    err.textContent = "";
    b.disabled = true; b.innerHTML = '<span class="spin" style="border-color:#fff4;border-top-color:var(--card)"></span>更新中…';
    setTimeout(() => {
      b.disabled = false; b.textContent = "更新密码";
      ["pf-old", "pf-new", "pf-new2"].forEach((id) => { document.getElementById(id).value = ""; });
      PAGES.profile.meter("");
      toast("密码已更新，其他 2 台设备已退出登录");
    }, 1100);
  },
  "pf-del": () => confirmBox("注销账号？", `所有学习数据会被永久删除，不能恢复。<div class="fld" style="margin-top:14px"><label>输入你的用户名 <b>${PF.user}</b> 确认</label><input class="inp" id="pf-delin" autocomplete="off"></div>`, "永久注销", () => {
    const v = document.getElementById("pf-delin").value.trim();
    if (v !== PF.user) { toast("用户名不对，没有注销", false); return; }
    openModal(`<h3>账号已注销</h3><p class="muted">感谢你用 DeepTutor 学习。数据会在 24 小时内从服务器清除。</p><div class="mfoot"><button class="btn" data-a="go" data-p="login">回到登录页</button></div>`);
  }),
  "pf-logout": (b) => { const li = b.closest(".li"); li.remove(); toast("已让那台设备退出登录"); },
  "pf-hmode": (b) => { b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); PAGES.profile.hand(b.dataset.m); },
  "pf-gen": () => {
    const box = document.getElementById("pf-code");
    box.innerHTML = '<span class="row muted"><span class="spin"></span>正在生成交接码…</span>';
    setTimeout(() => {
      PF.left = 300;
      box.innerHTML = `<div class="pf-handoff pop"><div class="pf-qr">${pfQR(Date.now() % 9973)}</div><div style="flex:1"><div class="muted small">交接码</div><div class="pf-code serif">K7Q 2M9</div><div class="muted small" id="pf-left">5:00 后失效</div>
        <div class="row" style="margin-top:12px"><button class="btn sm ghost" data-a="toast" data-m="已复制交接码">${ic("copy", 14)}复制</button><button class="btn sm ghost" data-a="pf-gen">${ic("refresh", 14)}换一个</button><button class="btn sm ghost" data-a="pf-cancel">作废</button></div>
        <div class="muted small" style="margin-top:10px">在另一台设备上：个人资料 › 跨设备会话交接 › 从另一台设备接过来，输入交接码。</div></div></div>`;
      clearInterval(PF.timer);
      PF.timer = setInterval(() => {
        PF.left--;
        const el = document.getElementById("pf-left");
        if (!el) { clearInterval(PF.timer); return; }
        if (PF.left <= 0) { clearInterval(PF.timer); HANDLERS["pf-cancel"](null, null, true); return; }
        el.textContent = `${Math.floor(PF.left / 60)}:${String(PF.left % 60).padStart(2, "0")} 后失效`;
      }, 1000);
    }, 900);
  },
  "pf-cancel": (b, e, expired) => {
    clearInterval(PF.timer);
    document.getElementById("pf-code").innerHTML = `<div class="pf-expired">${ic("warn", 15)}${expired ? "交接码已过期" : "交接码已作废"}</div><button class="btn" style="margin-top:10px" data-a="pf-gen">${ic("qr", 15)}重新生成</button>`;
  },
  "pf-recv": (b) => {
    const v = document.getElementById("pf-codein").value.replace(/\s/g, "").toUpperCase();
    const err = document.getElementById("pf-cerr");
    if (v.length !== 6) { err.textContent = "交接码是 6 位字母和数字"; return; }
    if (v !== "K7Q2M9") { err.textContent = "交接码不对或已过期，请在另一台设备上重新生成"; return; }
    err.textContent = "";
    b.disabled = true; b.innerHTML = '<span class="spin" style="border-color:#fff4;border-top-color:var(--card)"></span>接收中…';
    setTimeout(() => {
      document.getElementById("pf-hand").innerHTML = `<div class="pf-handoff pop">${av("calc", 44)}<div style="flex:1"><div style="font-weight:600">已接过来：隐函数求导，dy/dx 怎么出来的</div><div class="muted small">高等数学 · 14 条消息 · 来自 MacBook</div></div><button class="btn sm" data-a="go" data-p="chat">打开对话</button></div>`;
      toast("对话已接到这台设备");
    }, 1000);
  },
});

const PF_CSS = `
.pf-wrap{padding:30px var(--page-gutter) 60px}
.pf-head{display:flex;align-items:center;gap:20px;margin-bottom:24px}
.pf-head h1{margin:0 0 2px;font-size:32px;line-height:1.2}
.pf-avbig{width:84px;height:84px;flex:none}
.pf-img{border-radius:50%;object-fit:cover;display:block}
.pf-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start}
.pf-col{display:flex;flex-direction:column;gap:20px;min-width:0}
.pf-card{padding:22px 24px}
.pf-card h3{margin:0 0 14px;font-size:16px}
.pf-lab{font-size:13px;color:var(--sub);margin:4px 0 8px}
.pf-avrow{display:flex;gap:20px;align-items:flex-start}
.pf-avprev{width:72px;height:72px;flex:none}
.pf-colors{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.pf-sw{width:28px;height:28px;border-radius:50%;border:1px solid rgba(0,0,0,.08)}
.pf-sw.on{box-shadow:0 0 0 2px var(--card),0 0 0 4px var(--ink)}
.pf-eyes{display:flex;gap:6px}
.pf-eye{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;border:1px solid var(--line);background:var(--card)}
.pf-eye.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.pf-up{cursor:pointer}
.pf-err{color:var(--bad);font-size:13px;min-height:0}
.pf-err:empty{display:none}
.pf-meter{height:5px;border-radius:999px;background:var(--hover);overflow:hidden;margin-top:4px}
.pf-meter i{display:block;height:100%;width:0;transition:width .25s}
.pf-danger{border-color:var(--badline)}
.pf-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.pf-st{background:var(--inset);border:1px solid var(--line2);border-radius:12px;padding:12px 14px}
.pf-st .n{font-size:24px}
.pf-st .n small{font-size:13px;margin-left:3px;font-family:var(--sans);font-weight:400;color:var(--sub)}
.pf-subj{display:flex;align-items:center;gap:12px;padding:8px 0}
.pf-bar{height:7px;border-radius:999px;background:var(--hover);overflow:hidden;margin-top:6px}
.pf-bar i{display:block;height:100%;background:var(--ok)}
.pf-pct{width:40px;text-align:right;font-weight:600}
.pf-week{display:flex;align-items:flex-end;gap:12px;height:140px}
.pf-wd{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px}
.pf-wd i{display:block;width:100%;max-width:36px;background:var(--goodline);border-radius:5px 5px 3px 3px}
.pf-wd i.now{background:var(--ok)}
.pf-handoff{display:flex;gap:18px;align-items:center;border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--inset)}
.pf-qr{border:1px solid var(--line);border-radius:10px;overflow:hidden;line-height:0;flex:none}
.pf-code{font-size:30px;letter-spacing:.08em}
.pf-codein{font-family:var(--mono);letter-spacing:.12em;text-transform:uppercase}
.pf-expired{display:flex;align-items:center;gap:8px;color:var(--warnt);background:var(--warnbg);border-radius:12px;padding:10px 14px}
`;
