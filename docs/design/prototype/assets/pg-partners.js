"use strict";
/* ===== 伙伴：左列表（我的伙伴 / 共享给你 / 群组），中间聊天 / 配置 / 频道，新建伙伴五步向导，新建群组 ===== */

Object.assign(P, {
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  power: '<path d="M12 3v8"/><path d="M6.4 7.4a8 8 0 1 0 11.2 0"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  sync: '<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5M4 20v-4.5h4.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
});

/* 伙伴自己的头像色（只在本页用；av() 会读 AV 表） */
Object.assign(AV, {
  "pt-ada": { c: "#F2C6A0", e: "round" },
  "pt-mo": { c: "#B8DCD6", e: "pill" },
  "pt-lin": { c: "#C8C2E8", e: "side" },
  "pt-kai": { c: "#C9DDBD", e: "dot" },
  "pt-new1": { c: "#F4B3C3", e: "pill" },
  "pt-new2": { c: "var(--warnline)", e: "round" },
  "pt-new3": { c: "#B9D0E8", e: "side" },
  "pt-new4": { c: "#DAD3C4", e: "dot" },
});
const PT_FACES = ["pt-ada", "pt-mo", "pt-lin", "pt-kai", "pt-new1", "pt-new2", "pt-new3", "pt-new4"];

const PT_MODELS = ["DeepSeek-V3", "Qwen2.5-72B-Instruct", "GLM-4-Plus", "Kimi-K2", "本地 · Qwen2.5-14B"];
const PT_SYSTOOLS = [
  ["search", "联网搜索", "查资料、查最新考情"],
  ["kb", "资料库检索", "回答带页码"],
  ["code", "代码执行", "算数值、画函数图"],
  ["quiz", "出题与判分", "按知识点出题"],
  ["note", "读写笔记", "把结论记进笔记本"],
  ["cal", "日历与任务", "帮你排日程、建任务"],
];
const PT_MCP = [
  { n: "arxiv-search", d: "论文检索", st: "ok" },
  { n: "wolfram-alpha", d: "符号计算", st: "bad" },
];
const PT_KBS = [
  ["高等数学 · 同济七版（上册）", "412 页 · 已索引"],
  ["考研数学真题 2010–2024", "15 套 · 已索引"],
  ["英语一阅读真题 2010–2024", "75 篇 · 已索引"],
  ["我的笔记本 · 第 2 章 导数", "12 条"],
];
const PT_SOULS = [
  { k: "coach", n: "耐心陪练", d: "先让你自己做，卡住了一步步提示，不直接给答案。" },
  { k: "socratic", n: "追问到底", d: "用连续提问逼你讲清每一步“为什么”。" },
  { k: "exam", n: "严格考官", d: "按阅卷标准扣分，指出每个失分点。" },
  { k: "senior", n: "过来人学长", d: "语气轻松，聊进度、聊心态，偶尔督促。" },
];

const PT = {
  sel: "ada", kind: "p", tab: "chat", chan: "weixin", loading: false,
  wiz: null, grp: null, dirty: false,
  partners: [
    { id: "ada", face: "pt-ada", n: "Ada", d: "高数陪练：陪你刷题，追问你的思路", run: true, lang: "跟随我的提问", model: "DeepSeek-V3", fb: "Qwen2.5-72B-Instruct", soul: "耐心陪练", tools: ["kb", "quiz", "code", "note"], kbs: [0, 1], ws: "考研 2027", sync: true },
    { id: "mo", face: "pt-mo", n: "墨墨", d: "英语阅读搭子，专拆长难句", run: true, lang: "中文", model: "Kimi-K2", fb: "DeepSeek-V3", soul: "追问到底", tools: ["kb", "search"], kbs: [2], ws: "考研 2027", sync: true },
    { id: "lin", face: "pt-lin", n: "老林", d: "考研规划与心态，周末陪你复盘", run: false, lang: "中文", model: "GLM-4-Plus", fb: "DeepSeek-V3", soul: "过来人学长", tools: ["cal", "note"], kbs: [], ws: "考研 2027", sync: false },
  ],
  shared: [
    { id: "kai", face: "pt-kai", n: "线代小凯", d: "线性代数答疑，偏几何直观", run: true, by: "数学教研组", lang: "中文", model: "DeepSeek-V3", fb: "GLM-4-Plus", soul: "耐心陪练", tools: ["kb", "quiz"], kbs: [], ws: "共享", sync: true, shared: true },
  ],
  groups: [
    { id: "g1", n: "洛必达讨论组", mem: ["ada", "lin", "kai"], mode: "debate" },
    { id: "g2", n: "英语早读会", mem: ["mo", "ada"], mode: "seq" },
  ],
  chans: {
    weixin: { n: "微信", st: "ok", acct: "一诺（已绑定的微信号）" },
    wecom: { n: "企业微信", st: "off" },
    feishu: { n: "飞书", st: "cfg" },
    dingtalk: { n: "钉钉", st: "off" },
    email: { n: "邮件", st: "na" },
  },
};
const PT_MODE = {
  par: ["并行回答（最快）", "每位伙伴同时各答一遍，互不干扰"],
  seq: ["依次补充", "按顺序回答，后面的人只补前面没说到的"],
  debate: ["交叉辩论", "先各自立论，再互相挑错，最后一起给结论"],
};

const PT_MSGS = {
  ada: [
    { me: 1, t: "今天想把洛必达那关过掉，先考我一道？" },
    { t: "好。先别急着求导——\nlim<sub>x→0</sub> (tan x − x) / x<sup>3</sup>\n先说说它是什么型、能不能直接用洛必达？" },
    { me: 1, t: "0/0 型，可以用。求导后是 (sec<sup>2</sup>x − 1) / 3x<sup>2</sup>，还是 0/0。" },
    { t: "对，但再求一次会越来越乱。换个思路：sec<sup>2</sup>x − 1 = tan<sup>2</sup>x，而 tan x ~ x，所以结果是 1/3。\n记住：洛必达可以和等价无穷小替换交替用，每求一次导先化简。", src: "检索了 高等数学 · 同济七版 <a class=\"pg\">p.134</a>" },
  ],
  mo: [
    { me: 1, t: "帮我拆一下这句：What the study does not show is whether the effect lasts." },
    { t: "主干是 “X is Y”。\nX = What the study does not show（主语从句）\nY = whether the effect lasts（表语从句）\n直译：这项研究没有说明的，是这种效果能否持续。" },
  ],
  lin: [
    { me: 1, t: "这周只学了 9 个小时，比计划少了 3 个小时。" },
    { t: "先别急着补。看下周哪两天晚上最空，我们把多出来的 3 小时拆成两次 90 分钟，放进日历里。" },
  ],
  kai: [
    { me: 1, t: "特征向量到底在“几何上”是什么？" },
    { t: "把矩阵看成一次变换：大多数向量会被转个方向，只有特征向量方向不变，只被拉长或压缩，拉伸倍数就是特征值。" },
  ],
};
const PT_GMSGS = {
  g1: [
    { me: 1, t: "洛必达法则什么时候不能用？" },
    { who: "ada", r: "第 1 轮 · 立论", t: "三个前提缺一不可：\n1. 必须是 0/0 或 ∞/∞ 型；\n2. 分子分母在去心邻域内可导，且分母导数不为 0；\n3. lim f′/g′ 存在（或为 ∞）。\n最常见的错，是对 1/x 这类不是未定式的极限也去求导。" },
    { who: "lin", r: "第 1 轮 · 反驳", t: "第 3 条要说清楚：f′/g′ 没有极限，只能说明“洛必达用不了”，不能说明原极限不存在。\n例：lim<sub>x→∞</sub> (x + sin x) / x。求导后是 1 + cos x，来回振荡没有极限；但原式 = 1 + (sin x)/x → 1。" },
    { who: "kai", r: "第 1 轮 · 补充", t: "还有一种“用了等于白用”：lim<sub>x→+∞</sub> √(1+x<sup>2</sup>) / x。\n求一次导变成 x / √(1+x<sup>2</sup>)，再求一次又变回来，无限循环。这时直接分子分母同除以 x，得 1。" },
    { who: "ada", r: "第 2 轮 · 回应", t: "两条都接受。我把第 3 条改成：“f′/g′ 的极限存在时才能下结论；不存在时换方法，不判原极限。”" },
    { sum: 1, t: "<b>讨论结论</b>\n洛必达不能用或不该用的三种情况：① 不是 0/0、∞/∞ 型；② 求导后极限不存在（换夹逼或化简，原极限可能存在）；③ 求导后循环或越来越复杂（先化简、等价替换）。" },
  ],
  g2: [
    { me: 1, t: "今天的早读：Text 2 第一段。" },
    { who: "mo", r: "先答", t: "第一段讲的是：远程办公让通勤时间变少，但人们的工作时长反而变长了。" },
    { who: "ada", r: "补充", t: "补一句墨墨没说到的：作者用了 “paradoxically” 提示转折，后面的题大概率考这层态度。" },
  ],
};

/* 每位伙伴各自的频道状态；只有 Ada 接了微信 */
const PT_CHMAP = {};
function ptCh(id = PT.sel) {
  if (id === "ada") return PT.chans;
  if (!PT_CHMAP[id]) PT_CHMAP[id] = Object.fromEntries(Object.entries(PT.chans).map(([k, v]) => [k, { n: v.n, st: k === "email" ? "na" : k === "feishu" ? "cfg" : "off" }]));
  return PT_CHMAP[id];
}
const ptFind = (id) => PT.partners.concat(PT.shared).find((p) => p.id === id);

PAGES.partners = {
  render(el) {
    if (!document.getElementById("pt-style")) document.head.insertAdjacentHTML("beforeend", `<style id="pt-style">${PT_CSS}</style>`);
    el.innerHTML = `${topnav("partners")}
    <div class="bwrap" style="position:relative">
      <aside class="blist pt-list" id="pt-list"></aside>
      <main class="bmain" id="pt-main"></main>
    </div>`;
    this.list();
    this.main();
  },

  list() {
    const it = (p) => `<button class="bl-it ${PT.kind === "p" && PT.sel === p.id ? "on" : ""}" data-a="pt-sel" data-id="${p.id}">${av(p.face, 36)}<div style="min-width:0;flex:1"><div class="t">${p.n}</div><div class="s pt-st">${p.st === "starting" ? '<span class="spin" style="width:10px;height:10px;border-width:1.5px"></span>启动中' : `<i class="pt-dot ${p.run ? "" : "off"}"></i>${p.run ? "运行中" : "已停止"}`}${p.shared ? ` · ${p.by}` : ""}</div></div></button>`;
    document.getElementById("pt-list").innerHTML = `
      <button class="btn pt-new" data-a="pt-wiz">${ic("plus", 16)}新建伙伴</button>
      <div class="hd" style="margin-top:12px"><span>我的伙伴 · ${PT.partners.length}</span><span class="small">${PT.partners.filter((p) => p.run).length} 个运行中</span></div>
      ${PT.partners.map(it).join("")}
      <div class="hd" style="margin-top:12px"><span>共享给你</span></div>
      ${PT.shared.map(it).join("")}
      <div class="hd" style="margin-top:12px"><span>群组</span><button class="ibtn" data-a="pt-newgrp">${ic("plus", 14)}新建</button></div>
      <div class="muted small" style="padding:0 10px 6px">一次问多位伙伴</div>
      ${PT.groups.map((g) => `<button class="bl-it ${PT.kind === "g" && PT.sel === g.id ? "on" : ""}" data-a="pt-selg" data-id="${g.id}"><span class="pt-stack">${g.mem.slice(0, 3).map((m) => av(ptFind(m).face, 24)).join("")}</span><div style="min-width:0;flex:1"><div class="t">${g.n}</div><div class="s">${g.mem.length} 位 · ${PT_MODE[g.mode][0].replace("（最快）", "")}</div></div></button>`).join("")}`;
  },

  main() {
    const box = document.getElementById("pt-main");
    if (PT.kind === "g") { this.group(box); return; }
    const p = ptFind(PT.sel);
    const tabs = [["chat", "聊天"], ["cfg", "配置"], ["chan", "频道"]];
    box.innerHTML = `<div class="bhead">
        ${av(p.face, 40)}
        <div style="min-width:0"><div class="row" style="gap:8px"><span class="nm">${p.n}</span>${p.shared ? `<span class="tag line">${ic("share", 12)}${p.by} 共享 · 只读</span>` : ""}</div><div class="sv">${p.d}</div></div>
        <div class="stages">${tabs.map((t) => `<button class="stg ${PT.tab === t[0] ? "on" : ""}" data-a="pt-tab" data-k="${t[0]}"><span class="nm2">${t[1]}</span>${t[0] === "chan" && !p.shared ? `<span class="st ${ptCh().weixin.st === "ok" ? "ok" : ""}">${ptCh().weixin.st === "ok" ? "微信已连接" : "未连接"}</span>` : ""}</button>`).join("")}</div>
        ${this.runBtn(p)}
      </div>
      <div class="bcols" id="pt-body"></div>`;
    const body = document.getElementById("pt-body");
    if (PT.loading) { body.innerHTML = `<div class="bright pt-center"><span class="spin"></span><span class="muted">正在加载 ${p.n} 的对话…</span></div>`; return; }
    if (PT.tab === "chat") this.chat(body, p);
    else if (PT.tab === "cfg") this.cfg(body, p);
    else this.chan(body, p);
  },

  runBtn(p) {
    if (p.shared) return `<span class="tag ok" style="flex:none"><i class="pt-dot"></i>运行中 · 由共享者维护</span>`;
    if (p.st === "starting") return `<button class="btn ghost dis" disabled><span class="spin"></span>启动中…</button>`;
    if (p.st === "stopping") return `<button class="btn ghost dis" disabled><span class="spin"></span>正在停止…</button>`;
    return p.run ? `<button class="btn ghost" data-a="pt-run" data-id="${p.id}">${ic("stop", 15)}停止</button>` : `<button class="btn" data-a="pt-run" data-id="${p.id}">${ic("play", 15)}开始</button>`;
  },

  msgs(list, p) {
    if (!list.length) return `<div class="pt-empty">${av(p.face, 64)}<div class="serif" style="font-size:20px;margin-top:12px">和 ${p.n} 打个招呼</div><div class="muted">它刚创建好，还不了解你。可以先说说你在准备什么考试。</div><div class="opts" style="justify-content:center;margin-top:14px">${["我在准备考研数学一", "先考我一道题", "你能帮我做什么？"].map((s) => `<button class="opt" data-a="pt-quick" data-v="${s}">${s}</button>`).join("")}</div></div>`;
    return list.map((m) => m.me ? `<div class="m-me">${m.t}</div>`
      : `<div class="m-bot">${av(p.face, 30)}<div class="bd"><div class="who">${p.n}</div><div class="tx">${m.t}</div>${m.src ? `<div class="toolsum"><div class="r">${ic("book", 13)}${m.src}</div></div>` : ""}</div></div>`).join("");
  },

  chat(body, p) {
    const list = PT_MSGS[p.id] || (PT_MSGS[p.id] = []);
    const off = !p.run;
    body.innerHTML = `<section class="bright pt-chat">
        <div class="rtop"><span style="font-weight:600">网页对话</span><span class="muted small">${p.sync ? `${ic("sync", 13)} 跨浏览器同步已开启，换台电脑也能接着聊` : "只保存在这个浏览器"}</span>
          <button class="ibtn" style="margin-left:auto" data-a="pt-newchat">${ic("plus", 14)}新对话</button><button class="ibtn" data-a="pt-hist">${ic("clock", 14)}历史</button></div>
        <div class="msgs pt-msgs" id="pt-msgs">${this.msgs(list, p)}</div>
        ${off ? `<div class="banner warn pt-offbar">${ic("warn", 16)}<span>${p.n} 已停止，开始后才能聊天。之前的对话都还在。</span><button class="btn sm" style="margin-left:auto" data-a="pt-run" data-id="${p.id}">${ic("play", 13)}开始</button></div>` : ""}
        <div class="composer ${off ? "pt-dis" : ""}"><textarea id="pt-in" ${off ? "disabled" : ""} placeholder="${off ? "伙伴已停止" : `和 ${p.n} 说点什么`}"></textarea>
          <div class="bar"><button class="ibtn" data-a="toast" data-m="原型：添加附件">${ic("clip", 15)}附件</button><button class="ibtn" data-a="toast" data-m="原型：本次对话临时引用资料">${ic("layers", 15)}资料</button><span class="muted small">Enter 发送</span><button class="sendbtn" data-a="pt-send" ${off ? "disabled style=\"opacity:.35;cursor:not-allowed\"" : ""} aria-label="发送">${ic("up", 16)}</button></div></div>
      </section>
      <aside class="bright pt-side">
        <div class="rscroll">
          <div class="prof" style="flex-direction:column;align-items:flex-start;gap:10px">${av(p.face, 56)}<div><div class="nm">${p.n}</div><div class="muted">${p.d}</div></div>
            <div class="row" style="gap:6px;flex-wrap:wrap"><span class="tag ${p.run ? "ok" : ""}">${p.run ? "运行中" : "已停止"}</span><span class="tag line">灵魂：${p.soul}</span></div></div>
          ${[["cpu", "模型", `${p.model}<div class="muted small">备用：${p.fb}</div>`], ["tool", "工具", p.tools.map((t) => PT_SYSTOOLS.find((x) => x[0] === t)[1]).join("、") || "未开启"], ["book", "资料库", p.kbs.length ? p.kbs.map((i) => PT_KBS[i][0]).join("<br>") : '<span class="muted">还没有挂资料库</span>'], ["folder", "工作区", p.ws], ["chat", "频道", p.shared ? '<span class="muted">共享伙伴不接入你的频道</span>' : ptCh().weixin.st === "ok" ? "微信 · 已连接" : '<span class="muted">未接入</span>']].map((r) => `<div class="pt-kv"><span class="ic">${ic(r[0], 15)}</span><div style="min-width:0"><div class="muted small">${r[1]}</div><div>${r[2]}</div></div></div>`).join("")}
          ${p.shared ? "" : `<button class="btn sm ghost" style="margin-top:12px" data-a="pt-tab" data-k="cfg">${ic("edit", 13)}修改配置</button>`}
        </div>
      </aside>`;
    const m = document.getElementById("pt-msgs");
    m.scrollTop = m.scrollHeight;
    const inp = document.getElementById("pt-in");
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); HANDLERS["pt-send"](); } });
  },

  cfg(body, p) {
    const ro = p.shared ? "disabled" : "";
    const sel = (opts, v) => opts.map((o) => `<option ${o === v ? "selected" : ""}>${o}</option>`).join("");
    body.innerHTML = `<section class="bright">
      <div class="rtop"><span style="font-weight:600">配置</span><span class="muted small">${p.shared ? "共享伙伴的配置只读" : "改完点保存，运行中的伙伴会在下一条消息起生效"}</span>
        ${p.shared ? `<button class="btn sm" style="margin-left:auto" data-a="pt-clone">${ic("copy", 13)}复制一份自己改</button>` : `<span class="muted small" id="pt-dirty" style="margin-left:auto">${PT.dirty ? "有未保存的更改" : "已保存"}</span><button class="btn sm" data-a="pt-save">保存</button>`}</div>
      <div class="rscroll"><div class="pt-cfg" ${p.shared ? "" : 'oninput="PT.dirty=true;document.getElementById(\'pt-dirty\').textContent=\'有未保存的更改\'"'}>
        ${p.shared ? `<div class="banner info" style="grid-column:1/-1">${ic("lock", 16)}<span>这是 ${p.by} 共享给你的伙伴。你可以和它聊天，但不能改配置、不能开停、不能接入你的频道。</span></div>` : ""}
        <div class="card pt-box"><h4>身份</h4>
          <div class="fld"><label>名称 <b>*</b></label><input class="inp" value="${p.n}" ${ro}></div>
          <div class="fld"><label>描述</label><input class="inp" value="${p.d}" ${ro}></div>
          <div class="fld"><label>形象</label><div class="pt-faces">${PT_FACES.map((f) => `<button class="pt-face ${f === p.face ? "on" : ""}" ${ro} data-a="pt-face" data-f="${f}">${av(f, 36)}</button>`).join("")}</div></div>
          <div class="fld"><label>回复语言</label><select class="inp" ${ro}>${sel(["跟随我的提问", "中文", "English", "中英对照"], p.lang)}</select></div>
        </div>
        <div class="card pt-box"><h4>灵魂</h4>
          <div class="muted small" style="margin-bottom:8px">决定它说话的语气和教你的方式</div>
          <div class="hit row" style="gap:10px"><span class="tag dark">${p.soul}</span><span class="muted small" style="flex:1">${(PT_SOULS.find((s) => s.n === p.soul) || PT_SOULS[0]).d}</span>${p.shared ? "" : '<button class="ibtn" data-a="pt-soulpick">从灵魂库换</button>'}</div>
          <div class="fld"><label>补充设定</label><textarea class="ta" rows="3" ${ro}>${p.shared ? "讲线性代数时先给几何图像，再给代数推导。" : "称呼我“一诺”。我做错时先问我是怎么想的，再指出问题。"}</textarea></div>
          <h4 style="margin-top:6px">心智</h4>
          <div class="grid2"><div class="fld"><label>主模型</label><select class="inp" ${ro}>${sel(PT_MODELS, p.model)}</select></div><div class="fld"><label>备用模型</label><select class="inp" ${ro}>${sel(PT_MODELS, p.fb)}</select></div></div>
          <div class="muted small">主模型出错或超时时自动换备用模型，对话不中断。</div>
        </div>
        <div class="card pt-box"><h4>工具</h4>
          <div class="sub-h" style="margin-top:4px">系统工具</div>
          <div class="pt-tools">${PT_SYSTOOLS.map((t) => `<label class="pt-tool"><input type="checkbox" ${p.tools.includes(t[0]) ? "checked" : ""} ${ro}><span><b>${t[1]}</b><br><span class="muted small">${t[2]}</span></span></label>`).join("")}</div>
          <div class="sub-h">MCP 工具${p.shared ? "" : `<button class="ibtn" data-a="pt-mcpadd">${ic("plus", 13)}添加 MCP 服务器</button>`}</div>
          <div class="lst" id="pt-mcp">${PT_MCP.map((m, i) => `<div class="li">${ic("hook", 15)}<b style="font-weight:600">${m.n}</b><span class="muted small">${m.d}</span>${m.st === "ok" ? '<span class="tag ok" style="margin-left:auto">已连接 · 4 个工具</span>' : m.st === "load" ? '<span class="row muted small" style="margin-left:auto;gap:6px"><span class="spin" style="width:12px;height:12px"></span>连接中…</span>' : `<span class="tag bad" style="margin-left:auto">连接失败</span>${p.shared ? "" : `<button class="ibtn" data-a="pt-mcpretry" data-i="${i}">${ic("refresh", 13)}重试</button>`}`}</div>`).join("")}</div>
        </div>
        <div class="card pt-box"><h4>资料库与工作区</h4>
          <div class="muted small" style="margin-bottom:8px">伙伴回答时只检索勾选的资料库，回答带页码</div>
          <div class="lst">${PT_KBS.map((k, i) => `<label class="li"><input type="checkbox" ${p.kbs.includes(i) ? "checked" : ""} ${ro}>${ic(i === 3 ? "note" : "book", 15)}<span style="flex:1">${k[0]}</span><span class="muted small">${k[1]}</span></label>`).join("")}</div>
          <div class="fld"><label>工作区</label><select class="inp" ${ro}>${sel(["考研 2027", "高一下学期", "英语兴趣班", "共享"], p.ws)}</select><span class="muted small">伙伴只能读写这个学习空间里的笔记和资料</span></div>
        </div>
        <div class="card pt-box" style="grid-column:1/-1"><h4>运行</h4>
          <div class="pt-runrow"><div style="flex:1"><b style="font-weight:600">${p.run ? "运行中" : "已停止"}</b><div class="muted small">${p.run ? "停止后不再回复网页和频道里的消息，配置与对话都保留" : "开始后会恢复网页聊天和已接入的频道"}</div></div>${this.runBtn(p)}</div>
          <div class="pt-runrow"><div style="flex:1"><b style="font-weight:600">跨浏览器同步</b><div class="muted small">对话存到服务器，在别的浏览器或电脑登录也能接着聊</div></div><label class="ad-sw"><input type="checkbox" ${p.sync ? "checked" : ""} ${ro} data-a="pt-sync"><span>${p.sync ? "已开启" : "已关闭"}</span></label></div>
          ${p.shared ? "" : `<div class="pt-runrow"><div style="flex:1"><b style="font-weight:600">删除伙伴</b><div class="muted small">对话、频道绑定一并删除，不能恢复</div></div><button class="btn sm danger" data-a="pt-del">${ic("trash", 13)}删除</button></div>`}
        </div>
      </div></div></section>`;
  },

  chan(body, p) {
    if (p.shared) {
      body.innerHTML = `<section class="bright pt-center"><span class="pt-bigic">${ic("lock", 26)}</span><div class="serif" style="font-size:20px">共享伙伴不能接入你的频道</div><div class="muted">频道会把伙伴接到你自己的微信、飞书等账号上，只有你自己创建的伙伴可以。</div><button class="btn ghost" data-a="pt-clone">${ic("copy", 14)}复制一份自己的</button></section>`;
      return;
    }
    const ST = { ok: ["tag ok", "已连接"], off: ["tag", "未连接"], cfg: ["tag warn", "需要配置"], na: ["tag line", "不可用"], wait: ["tag warn", "等待扫码"], ing: ["tag warn", "连接中"], fail: ["tag bad", "连接失败"] };
    const c = ptCh()[PT.chan];
    let pane = "";
    if (PT.chan === "email") {
      pane = `<div class="pt-center" style="height:auto;padding:60px 0">${ic("mail", 28)}<div style="font-weight:600">服务器上没有启用邮件频道</div><div class="muted">需要管理员在“模型和设置”里配置发信服务后才能用。</div></div>`;
    } else if (PT.chan === "feishu") {
      pane = `<div class="banner warn">${ic("warn", 16)}<span>飞书需要先在飞书开放平台建一个自建应用，把凭证填在下面。</span></div>
        <div class="fld"><label>App ID <b>*</b></label><input class="inp" placeholder="cli_xxxxxxxxxxxx" id="pt-fs-id"></div>
        <div class="fld"><label>App Secret <b>*</b></label><input class="inp" type="password" placeholder="粘贴应用凭证"></div>
        <div class="fld"><label>事件回调地址（复制到飞书后台）</label><div class="keybox" style="margin:0;font-size:13px">https://tutor.xinghe.edu/api/partners/${p.id}/feishu<button class="ibtn" style="color:var(--contrast);margin-left:auto" data-a="toast" data-m="已复制回调地址">${ic("copy", 14)}</button></div></div>
        <div class="row"><button class="btn" data-a="pt-fssave">保存并连接</button><span class="muted small">保存后会自动重启这个伙伴的频道监听</span></div>`;
    } else if (c.st === "ok") {
      pane = `<div class="pt-chanok"><div class="row" style="gap:12px"><span class="pt-bigic ok">${ic("chat", 22)}</span><div style="flex:1"><div style="font-weight:600;font-size:15px">${c.n} · ${c.acct}</div><div class="muted small row" style="gap:6px"><i class="pt-dot"></i>监听运行中 · 11 月 18 日接入</div></div><button class="btn sm ghost" data-a="pt-chanref">${ic("refresh", 13)}刷新状态</button><button class="btn sm danger" data-a="pt-unbind">解绑</button></div></div>
        <div class="sub-h">${c.n}里的对话 <span class="muted small" style="font-weight:400">2 个会话</span></div>
        <div class="lst" id="pt-conv">${[["一诺（私聊）", "23 条消息 · 今天 07:42", "“今天的日程发我一下”"], ["考研互助群", "8 条消息 · 昨天 22:10", "“@Ada 这道积分怎么换元？”"]].map((r, i) => `<div class="li" id="pt-cv-${i}">${ic("chat", 15)}<div style="flex:1;min-width:0"><b style="font-weight:600">${r[0]}</b><div class="muted small">${r[1]} · ${r[2]}</div></div><button class="ibtn" data-a="pt-cvgo">继续这段对话</button><button class="ibtn" data-a="pt-cvdel" data-i="${i}">${ic("trash", 13)}</button></div>`).join("")}</div>
        <button class="ibtn" data-a="pt-older">${ic("down", 13)}加载更早的会话</button>`;
    } else if (c.st === "wait" || c.st === "ing") {
      pane = `<div class="pt-qrwrap"><div class="pt-qr ${c.st === "ing" ? "dim" : ""}">${ptQR()}${c.st === "ing" ? '<div class="pt-qrmask"><span class="spin"></span>连接中…</div>' : ""}</div>
        <div><div class="serif" style="font-size:20px">用${c.n}扫一扫</div><ol class="muted pt-ol"><li>打开手机${c.n}，点右上角“＋”→“扫一扫”</li><li>扫左边的二维码，在手机上点“确认登录”</li><li>连接后，你在${c.n}里发给它的消息，它都会回复</li></ol>
        <div class="row"><span class="${ST[c.st][0]}">${ST[c.st][1]}</span><span class="muted small">二维码 2 分钟内有效</span><button class="ibtn" data-a="pt-scan">${ic("refresh", 13)}换一张</button><button class="ibtn" data-a="pt-scancancel">取消</button></div>
        <button class="btn sm ghost" style="margin-top:14px" data-a="pt-scanok">（原型）模拟手机已扫码</button></div></div>`;
    } else {
      pane = `<div class="pt-center" style="height:auto;padding:50px 0"><span class="pt-bigic">${ic("qr", 26)}</span><div style="font-weight:600;font-size:16px">${c.n}还没有接入</div><div class="muted">接入后，在${c.n}里也能和 ${p.n} 聊天，对话会归档到这里。</div>
        ${c.st === "fail" ? `<div class="banner warn" style="margin:6px 0 0">${ic("warn", 16)}<span>上次连接失败：二维码已过期。重新扫码即可。</span></div>` : ""}
        <button class="btn" data-a="pt-scan">${ic("qr", 15)}扫码接入</button></div>`;
    }
    body.innerHTML = `<section class="bright" style="flex:none;width:300px"><div class="rtop"><span style="font-weight:600">频道</span><span class="muted small">把伙伴接到常用的聊天软件</span></div>
        <div class="rscroll" style="padding:10px">${Object.entries(ptCh()).map(([k, v]) => `<button class="bl-it ${k === PT.chan ? "on" : ""}" data-a="pt-chan" data-k="${k}"><span class="pt-cic">${ic(k === "email" ? "mail" : "chat", 16)}</span><div style="flex:1"><div class="t">${v.n}</div></div><span class="${ST[v.st][0]}">${ST[v.st][1]}</span></button>`).join("")}</div></section>
      <section class="bright"><div class="rtop"><span style="font-weight:600">${c.n}</span><span class="${ST[c.st][0]}">${ST[c.st][1]}</span>${PT.chan === "email" ? '<span class="muted small" style="margin-left:auto">服务器未启用</span>' : ""}</div><div class="rscroll">${pane}</div></section>`;
  },

  group(box) {
    const g = PT.groups.find((x) => x.id === PT.sel);
    const list = PT_GMSGS[g.id] || (PT_GMSGS[g.id] = []);
    const mem = g.mem.map(ptFind);
    box.innerHTML = `<div class="bhead">
        <span class="pt-stack lg">${mem.slice(0, 3).map((m) => av(m.face, 34)).join("")}</span>
        <div style="min-width:0"><div class="nm">${g.n}</div><div class="sv">${mem.map((m) => m.n).join("、")} · 一次问 ${mem.length} 位伙伴</div></div>
        <div class="row" style="margin-left:auto;gap:8px"><span class="muted small">讨论方式</span><div class="seg" id="pt-gmode">${Object.entries(PT_MODE).map(([k, v]) => `<button class="${g.mode === k ? "on" : ""}" data-a="pt-gmode" data-k="${k}">${v[0]}</button>`).join("")}</div>
        <button class="btn sm ghost" data-a="pt-gedit">${ic("users", 14)}成员</button><button class="btn sm danger" data-a="pt-gdel">解散</button></div>
      </div>
      <div class="bcols"><section class="bright pt-chat">
        <div class="rtop"><span style="font-weight:600">群组对话</span><span class="muted small">${PT_MODE[g.mode][1]}</span></div>
        <div class="msgs pt-msgs pt-gm" id="pt-gmsgs">${list.length ? list.map((m) => ptGMsg(m)).join("") : `<div class="pt-empty"><span class="pt-stack lg">${mem.map((m) => av(m.face, 44)).join("")}</span><div class="serif" style="font-size:20px;margin-top:12px">问一个问题，${mem.length} 位伙伴一起回答</div><div class="muted">现在的讨论方式是“${PT_MODE[g.mode][0]}”。</div><div class="opts" style="justify-content:center;margin-top:14px">${["洛必达法则什么时候不能用？", "定积分换元要注意什么？"].map((s) => `<button class="opt" data-a="pt-gquick" data-v="${s}">${s}</button>`).join("")}</div></div>`}</div>
        <div class="composer"><textarea id="pt-gin" placeholder="问大家，比如：泰勒公式要展开到几阶？"></textarea><div class="bar"><span class="row muted small" style="gap:4px">${mem.map((m) => av(m.face, 20)).join("")}<span style="margin-left:4px">${mem.filter((m) => !m.run).length ? `${mem.filter((m) => !m.run).map((m) => m.n).join("、")} 已停止，这次不会回答` : "全部在线"}</span></span><button class="sendbtn" style="margin-left:auto" data-a="pt-gsend" aria-label="发送">${ic("up", 16)}</button></div></div>
      </section></div>`;
    const m = document.getElementById("pt-gmsgs");
    m.scrollTop = m.scrollHeight;
    document.getElementById("pt-gin").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); HANDLERS["pt-gsend"](); } });
  },
};

function ptGMsg(m) {
  if (m.me) return `<div class="m-me">${m.t}</div>`;
  if (m.sum) return `<div class="pt-sum">${ic("check", 16)}<div class="tx">${m.t}</div></div>`;
  const p = ptFind(m.who);
  if (m.wait) return `<div class="m-bot">${av(p.face, 30)}<div class="bd"><div class="who">${p.n}${m.r ? ` · ${m.r}` : ""}</div><div class="row muted small" style="gap:8px"><span class="spin" style="width:13px;height:13px"></span>正在想…</div></div></div>`;
  return `<div class="m-bot">${av(p.face, 30)}<div class="bd"><div class="who">${p.n}${m.r ? ` <span class="tag line" style="height:20px">${m.r}</span>` : ""}</div><div class="tx">${m.t}</div></div></div>`;
}

/* 二维码示意：固定种子的伪随机格子 + 三个定位角 */
function ptQR() {
  const N = 25, s = 6;
  let seed = 7, r = "";
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const finder = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!finder(x, y) && rnd() > 0.52) r += `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}"/>`;
  const f = (x, y) => `<rect x="${x * s + 3}" y="${y * s + 3}" width="${7 * s - 6}" height="${7 * s - 6}" fill="none" stroke="var(--ink)" stroke-width="6"/><rect x="${(x + 2) * s}" y="${(y + 2) * s}" width="${3 * s}" height="${3 * s}"/>`;
  return `<svg width="190" height="190" viewBox="0 0 ${N * s} ${N * s}" fill="var(--ink)">${r}${f(0, 0)}${f(N - 7, 0)}${f(0, N - 7)}</svg>`;
}

/* ---------- 新建伙伴：五步向导 ---------- */
const PT_STEPS = ["身份", "灵魂", "心智", "资料库", "审阅"];
function ptWiz() {
  const w = PT.wiz;
  const steps = `<div class="fl-steps pt-steps">${PT_STEPS.map((s, i) => `${i ? '<span class="fl-line"></span>' : ""}<button class="fl-st ${i === w.step ? "on" : i < w.step ? "done" : ""}" data-a="pt-wstep" data-i="${i}" ${i > w.step ? 'style="cursor:default"' : ""}><span class="fl-n">${i < w.step ? ic("check", 13, 2.4) : i + 1}</span>${s}</button>`).join("")}</div>`;
  let b = "";
  if (w.step === 0) {
    b = `<div class="fld"><label>名称 <b>*</b></label><input class="inp" id="pt-w-name" value="${w.name}" placeholder="例如 Ada" oninput="PT.wiz.name=this.value"></div>
      <div class="fld"><label>描述</label><input class="inp" value="${w.desc}" placeholder="一句话说清它帮你做什么，比如：概率论陪练" oninput="PT.wiz.desc=this.value"></div>
      <div class="fld"><label>形象</label><div class="pt-faces">${PT_FACES.map((f) => `<button class="pt-face ${f === w.face ? "on" : ""}" data-a="pt-wface" data-f="${f}">${av(f, 40)}</button>`).join("")}</div></div>
      <div class="fld"><label>回复语言</label><select class="inp" onchange="PT.wiz.lang=this.value">${["跟随我的提问", "中文", "English", "中英对照"].map((o) => `<option ${o === w.lang ? "selected" : ""}>${o}</option>`).join("")}</select></div>`;
  } else if (w.step === 1) {
    b = `<div class="seg" style="margin-bottom:14px">${[["lib", "从灵魂库选"], ["clone", "克隆人格"], ["own", "自己写"]].map((t) => `<button class="${w.soulMode === t[0] ? "on" : ""}" data-a="pt-wsoulmode" data-k="${t[0]}">${t[1]}</button>`).join("")}</div>
      ${w.soulMode === "lib" ? `<div class="pt-souls">${PT_SOULS.map((s) => `<button class="pt-soul ${w.soul === s.n ? "on" : ""}" data-a="pt-wsoul" data-v="${s.n}"><b>${s.n}</b><span class="muted small">${s.d}</span></button>`).join("")}</div>`
      : w.soulMode === "clone" ? `<div class="muted" style="margin-bottom:10px">贴一段聊天记录或描述一个人的说话方式，伙伴会学他的语气和讲题习惯。不会用于冒充真实的人。</div>
        <div class="rd-drop" style="padding:18px">${ic("upload", 20)}<div>拖入聊天记录（.txt）</div></div>
        <div class="fld" style="margin-top:12px"><label>或者直接描述</label><textarea class="ta" rows="3" id="pt-w-clone" placeholder="比如：我高中数学老师，讲题前总先问“你觉得卡在哪”，爱用生活里的例子">${w.clone}</textarea></div>
        <div class="row"><button class="btn sm" data-a="pt-wclone">${w.cloneSt === "ing" ? '<span class="spin" style="border-color:var(--text);border-top-color:var(--card)"></span>正在提炼…' : "提炼人格"}</button>${w.cloneSt === "ok" ? `<span class="tag ok">${ic("check", 12)}已生成“启发型老师”人格，可在审阅页查看</span>` : ""}</div>`
      : `<div class="fld"><label>灵魂设定</label><textarea class="ta" rows="7" placeholder="写下它的性格、语气、教你的方式和不能做的事" oninput="PT.wiz.own=this.value">${w.own}</textarea></div><div class="muted small">提示：写清“遇到我不会时怎么办”比写形容词更有用。</div>`}`;
  } else if (w.step === 2) {
    b = `<div class="grid2"><div class="fld"><label>主模型</label><select class="inp">${PT_MODELS.map((m) => `<option>${m}</option>`).join("")}</select></div><div class="fld"><label>备用模型</label><select class="inp"><option>不设备用</option>${PT_MODELS.map((m, i) => `<option ${i === 1 ? "selected" : ""}>${m}</option>`).join("")}</select></div></div>
      <div class="sub-h">系统工具</div><div class="pt-tools">${PT_SYSTOOLS.map((t, i) => `<label class="pt-tool"><input type="checkbox" ${i < 4 ? "checked" : ""}><span><b>${t[1]}</b><br><span class="muted small">${t[2]}</span></span></label>`).join("")}</div>
      <div class="sub-h">MCP 工具</div><div class="lst">${PT_MCP.map((m) => `<label class="li"><input type="checkbox" ${m.st === "ok" ? "checked" : "disabled"}>${ic("hook", 15)}<b style="font-weight:600">${m.n}</b><span class="muted small">${m.d}</span>${m.st === "ok" ? "" : '<span class="tag bad" style="margin-left:auto">连接失败，暂不可选</span>'}</label>`).join("")}</div>`;
  } else if (w.step === 3) {
    b = `<div class="muted" style="margin-bottom:10px">勾选的资料库会成为它回答的依据，回答带页码。也可以以后再加。</div>
      <div class="lst">${PT_KBS.map((k, i) => `<label class="li"><input type="checkbox" ${w.kbs.includes(i) ? "checked" : ""} data-a="pt-wkb" data-i="${i}">${ic(i === 3 ? "note" : "book", 15)}<span style="flex:1">${k[0]}</span><span class="muted small">${k[1]}</span></label>`).join("")}</div>
      <button class="btn sm ghost" data-a="go" data-p="kb">${ic("plus", 13)}去知识库新建</button>
      <div class="fld" style="margin-top:16px"><label>工作区</label><select class="inp"><option>考研 2027</option><option>高一下学期</option><option>英语兴趣班</option></select><span class="muted small">伙伴只能读写这个学习空间里的笔记和资料</span></div>`;
  } else {
    const soul = w.soulMode === "lib" ? w.soul : w.soulMode === "clone" ? (w.cloneSt === "ok" ? "启发型老师（克隆）" : "未提炼") : (w.own ? "自己写的设定" : "未填写");
    w.soulOk = !/^未/.test(soul);
    b = `<div class="row" style="gap:14px;margin-bottom:14px">${av(w.face, 56)}<div><div class="serif" style="font-size:22px">${w.name || "未命名"}</div><div class="muted">${w.desc || "没有描述"}</div></div></div>
      <div class="lst">${[["身份", `${w.lang} · 形象已选`, 0], ["灵魂", w.soulOk ? soul : `<span class="tag warn">${soul}</span> 回到这一步补上`, 1], ["心智", "DeepSeek-V3，备用 Qwen2.5-72B-Instruct · 4 个系统工具、1 个 MCP 工具", 2], ["资料库", (w.kbs.length ? w.kbs.map((i) => PT_KBS[i][0]).join("、") : "暂不挂资料库") + " · 工作区 考研 2027", 3]].map((r) => `<div class="li"><b style="font-weight:600;width:56px;flex:none">${r[0]}</b><span style="flex:1;min-width:0">${r[1]}</span><button class="ibtn" data-a="pt-wstep" data-i="${r[2]}">${ic("edit", 13)}修改</button></div>`).join("")}</div>
      <label class="ad-sw"><input type="checkbox" checked id="pt-w-run"><span>创建后立即开始运行</span></label>`;
  }
  openModal(`<div class="row"><h3 style="margin:0">新建伙伴</h3><button class="xbtn" data-a="close">${ic("x", 18)}</button></div>
    ${steps}<div class="pt-wbody">${b}</div>
    <div class="mfoot" style="justify-content:space-between"><button class="btn ghost ${w.step ? "" : "dis"}" ${w.step ? 'data-a="pt-wprev"' : "disabled"}>上一步</button>
    ${w.step < 4 ? '<button class="btn" data-a="pt-wnext">下一步</button>' : (w.soulOk ? `<button class="btn" data-a="pt-wdone" id="pt-wdone">${ic("check", 15)}创建伙伴</button>` : `<button class="btn dis" disabled>${ic("check", 15)}创建伙伴</button>`)}</div>`, true);
}

/* ---------- 新建群组 ---------- */
function ptGrp() {
  const g = PT.grp;
  const all = PT.partners.concat(PT.shared);
  const ok = g.mem.length >= 2 && g.mem.length <= 4;
  openModal(`<h3>${g.edit ? "编辑群组成员" : "新建群组"}</h3><p class="muted">选 2～4 位伙伴，一个问题大家一起回答。</p>
    <div class="fld"><label>群组名称 <b>*</b></label><input class="inp" id="pt-g-name" value="${g.n}" placeholder="比如：高数讨论组" oninput="PT.grp.n=this.value" ${g.edit ? "disabled" : ""}></div>
    <div class="fld"><label>成员（已选 ${g.mem.length} / 4）</label><div class="pt-pick">${all.map((p) => `<button class="pt-pk ${g.mem.includes(p.id) ? "on" : ""}" data-a="pt-gpick" data-id="${p.id}">${av(p.face, 30)}<span style="flex:1;text-align:left"><b>${p.n}</b><br><span class="muted small">${p.run ? "运行中" : "已停止"}${p.shared ? " · 共享" : ""}</span></span><span class="chk ${g.mem.includes(p.id) ? "ok" : "wait"}">${g.mem.includes(p.id) ? ic("check", 11, 2.6) : ""}</span></button>`).join("")}</div>
      ${g.mem.length < 2 ? '<span class="small" style="color:var(--warnt)">至少选 2 位</span>' : ""}</div>
    ${g.edit ? "" : `<div class="fld"><label>讨论方式</label><div class="hm-modes" style="margin-top:0">${Object.entries(PT_MODE).map(([k, v]) => `<button class="radio ${g.mode === k ? "on" : ""}" data-a="pt-gm" data-k="${k}"><span class="dot"></span><span><b style="font-weight:600">${v[0]}</b><br><span class="muted small">${v[1]}</span></span></button>`).join("")}</div></div>`}
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn ${ok ? "" : "dis"}" ${ok ? 'data-a="pt-gok"' : "disabled"}>${g.edit ? "保存成员" : "创建群组"}</button></div>`);
}

function ptReply(text) {
  if (/洛必达/.test(text)) return "先判断类型：是 0/0 或 ∞/∞ 才能用。来一道：lim<sub>x→0</sub> (e<sup>x</sup> − 1 − x) / x<sup>2</sup>，你先说第一步。";
  if (/题/.test(text)) return "好，来一道中档题：lim<sub>x→0</sub> (1 − cos x) / x<sup>2</sup>。做完把过程发我，我看你是在哪一步用的等价替换。";
  if (/考研|数学一/.test(text)) return "记下了：考研数学一。我会按这个难度出题，回答尽量带上同济七版的页码。你现在学到哪一章了？";
  return "收到。我先确认一下：你是想让我直接讲，还是先给你一点提示自己试？";
}

Object.assign(HANDLERS, {
  "pt-sel": (b) => {
    PT.kind = "p"; PT.sel = b.dataset.id; PT.loading = true; PT.dirty = false;
    if (PT.tab === "chan" && ptFind(PT.sel).shared) PT.tab = "chat";
    PAGES.partners.list(); PAGES.partners.main();
    setTimeout(() => { PT.loading = false; PAGES.partners.main(); }, 450);
  },
  "pt-selg": (b) => { PT.kind = "g"; PT.sel = b.dataset.id; PAGES.partners.list(); PAGES.partners.main(); },
  "pt-tab": (b) => {
    if (PT.dirty && PT.tab === "cfg" && b.dataset.k !== "cfg") {
      const k = b.dataset.k;
      confirmBox("放弃未保存的更改？", "配置里有改动还没保存，离开后会丢失。", "放弃更改", () => { PT.dirty = false; PT.tab = k; PAGES.partners.main(); });
      return;
    }
    PT.tab = b.dataset.k; PAGES.partners.main();
  },
  "pt-run": (b) => {
    const p = ptFind(b.dataset.id);
    const go = () => {
      p.st = p.run ? "stopping" : "starting";
      PAGES.partners.list(); PAGES.partners.main();
      setTimeout(() => { p.run = !p.run; p.st = ""; PAGES.partners.list(); PAGES.partners.main(); toast(p.run ? `${p.n} 已开始运行` : `${p.n} 已停止`); }, 1200);
    };
    if (p.run) confirmBox(`停止 ${p.n}？`, "停止后网页和已接入的频道都不再回复，配置和对话都会保留，随时可以再开始。", "停止", go);
    else go();
  },
  "pt-send": () => {
    const inp = document.getElementById("pt-in");
    const p = ptFind(PT.sel);
    if (!inp || !p.run) return;
    const t = inp.value.trim();
    if (!t) { toast("先写点什么", false); return; }
    HANDLERS["pt-quick"]({ dataset: { v: t } });
  },
  "pt-quick": (b) => {
    const p = ptFind(PT.sel);
    if (!p.run) return;
    const t = b.dataset.v;
    PT_MSGS[p.id].push({ me: 1, t });
    PAGES.partners.main();
    const m = document.getElementById("pt-msgs");
    m.insertAdjacentHTML("beforeend", `<div class="m-bot" id="pt-wait">${av(p.face, 30)}<div class="bd"><div class="who">${p.n}</div><div class="row muted small" style="gap:8px"><span class="spin" style="width:13px;height:13px"></span>正在想…</div></div></div>`);
    m.scrollTop = m.scrollHeight;
    setTimeout(() => {
      PT_MSGS[p.id].push({ t: ptReply(t) });
      if (PT.kind === "p" && PT.sel === p.id && PT.tab === "chat") PAGES.partners.main();
    }, 1100);
  },
  "pt-newchat": () => { const p = ptFind(PT.sel); PT_MSGS[p.id] = []; PAGES.partners.main(); toast("已开始新对话，旧对话在“历史”里"); },
  "pt-hist": () => openModal(`<h3>历史对话</h3><p class="muted">网页对话${ptFind(PT.sel).sync ? "已同步到服务器" : "只存在这个浏览器"}。</p><div class="lst">${[["洛必达过关练习", "今天 · 6 条"], ["隐函数求导错题复盘", "11 月 28 日 · 14 条"], ["第一次见面", "11 月 18 日 · 4 条"]].map((r) => `<div class="li">${ic("chat", 15)}<span style="flex:1">${r[0]}</span><span class="muted small">${r[1]}</span><button class="ibtn" data-a="close">打开</button></div>`).join("")}</div><div class="mfoot"><button class="btn ghost" data-a="close">关闭</button></div>`),
  "pt-face": (b) => {
    const p = ptFind(PT.sel);
    if (p.shared) return;
    document.querySelectorAll(".pt-cfg .pt-face").forEach((x) => x.classList.toggle("on", x === b));
    PT.dirty = true; document.getElementById("pt-dirty").textContent = "有未保存的更改";
    PT.pendingFace = b.dataset.f;
  },
  "pt-save": (b) => {
    const p = ptFind(PT.sel);
    const nm = document.querySelector(".pt-cfg .inp");
    if (!nm.value.trim()) { toast("名称不能为空", false); nm.focus(); return; }
    b.innerHTML = '<span class="spin" style="border-color:var(--text);border-top-color:var(--card)"></span>保存中';
    setTimeout(() => {
      p.n = nm.value.trim();
      if (PT.pendingFace) { p.face = PT.pendingFace; PT.pendingFace = null; }
      PT.dirty = false; PAGES.partners.list(); PAGES.partners.main(); toast(p.run ? "已保存，下一条消息起生效" : "已保存");
    }, 700);
  },
  "pt-sync": (b) => { const p = ptFind(PT.sel); p.sync = b.checked; b.nextElementSibling.textContent = b.checked ? "已开启" : "已关闭"; toast(b.checked ? "已开启跨浏览器同步" : "已关闭同步，之后的对话只存在这个浏览器"); },
  "pt-del": () => {
    const p = ptFind(PT.sel);
    confirmBox(`删除 ${p.n}？`, "这个伙伴的对话、频道绑定会一并删除，不能恢复。所在的群组会少一位成员。", "删除", () => {
      PT.partners = PT.partners.filter((x) => x.id !== p.id);
      PT.groups.forEach((g) => { g.mem = g.mem.filter((m) => m !== p.id); });
      PT.sel = PT.partners[0].id; PT.tab = "chat"; PT.dirty = false;
      PAGES.partners.list(); PAGES.partners.main(); toast(`已删除 ${p.n}`);
    });
  },
  "pt-clone": () => {
    const s = ptFind(PT.sel);
    const id = "c" + Date.now();
    PT.partners.push({ ...s, id, n: s.n + "（我的副本）", shared: false, by: "", run: false, ws: "考研 2027", sync: true, tools: s.tools.slice(), kbs: [] });
    PT_MSGS[id] = [];
    PT.sel = id; PT.tab = "cfg";
    PAGES.partners.list(); PAGES.partners.main(); toast("已复制到“我的伙伴”，改好后点开始");
  },
  "pt-soulpick": () => openModal(`<h3>灵魂库</h3><p class="muted">换一个灵魂只改语气和教法，不影响资料和工具。</p><div class="pt-souls">${PT_SOULS.map((s) => `<button class="pt-soul" data-a="pt-soulset" data-v="${s.n}"><b>${s.n}</b><span class="muted small">${s.d}</span></button>`).join("")}</div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button></div>`),
  "pt-soulset": (b) => { ptFind(PT.sel).soul = b.dataset.v; closeModal(); PT.dirty = true; PAGES.partners.main(); toast(`灵魂换成“${b.dataset.v}”，记得保存`); },
  "pt-mcpadd": () => openModal(`<h3>添加 MCP 服务器</h3><p class="muted">接入后，服务器提供的工具会出现在这个伙伴的工具列表里。</p>
    <div class="fld"><label>名称 <b>*</b></label><input class="inp" placeholder="比如 geogebra"></div>
    <div class="fld"><label>连接方式</label><select class="inp"><option>HTTP（Streamable）</option><option>SSE</option><option>本地命令（stdio）</option></select></div>
    <div class="fld"><label>地址或命令</label><input class="inp" placeholder="https://mcp.example.com/mcp"></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="pt-mcpok">连接</button></div>`),
  "pt-mcpok": () => { closeModal(); PT_MCP.push({ n: "geogebra", d: "函数作图", st: "load" }); PAGES.partners.main(); setTimeout(() => { PT_MCP[PT_MCP.length - 1].st = "ok"; if (PT.tab === "cfg") PAGES.partners.main(); toast("geogebra 已连接"); }, 1300); },
  "pt-mcpretry": (b) => { const m = PT_MCP[+b.dataset.i]; m.st = "load"; PAGES.partners.main(); setTimeout(() => { m.st = "ok"; if (PT.tab === "cfg") PAGES.partners.main(); toast(`${m.n} 已重新连接`); }, 1300); },
  "pt-chan": (b) => { PT.chan = b.dataset.k; PAGES.partners.main(); },
  "pt-chanref": () => toast("状态正常：监听运行中"),
  "pt-unbind": () => {
    const c = ptCh()[PT.chan];
    confirmBox(`解绑${c.n}？`, `解绑后在${c.n}里发给它的消息不会再有回复。已有的会话记录会保留在这里。`, "解绑", () => { c.st = "off"; PAGES.partners.main(); toast(`已解绑${c.n}`); });
  },
  "pt-scan": () => { ptCh()[PT.chan].st = "wait"; PAGES.partners.main(); },
  "pt-scancancel": () => { ptCh()[PT.chan].st = "off"; PAGES.partners.main(); },
  "pt-scanok": () => {
    const k = PT.chan, c = ptCh()[k];
    c.st = "ing"; PAGES.partners.main();
    setTimeout(() => { c.st = "ok"; c.acct = c.acct || "一诺（已绑定的账号）"; if (PT.tab === "chan") PAGES.partners.main(); toast(`${c.n}已连接`); }, 1500);
  },
  "pt-fssave": () => {
    if (!document.getElementById("pt-fs-id").value.trim()) { toast("请填写 App ID", false); return; }
    const c = ptCh().feishu; c.st = "ing"; PAGES.partners.main();
    setTimeout(() => { c.st = "fail"; if (PT.tab === "chan") PAGES.partners.main(); toast("连接失败：凭证无效，请检查 App Secret", false); }, 1400);
  },
  "pt-cvgo": () => { PT.tab = "chat"; PAGES.partners.main(); toast("已打开这段频道对话，回复会同步发回频道"); },
  "pt-cvdel": (b) => confirmBox("删除这段会话？", "只删除这里的归档记录，聊天软件里的消息不受影响。", "删除", () => { document.getElementById("pt-cv-" + b.dataset.i).remove(); toast("会话已删除"); }),
  "pt-older": (b) => { b.innerHTML = '<span class="spin" style="width:12px;height:12px"></span>加载中…'; setTimeout(() => { b.outerHTML = '<div class="muted small" style="padding:6px 10px">没有更早的会话了</div>'; }, 800); },

  /* 向导 */
  "pt-wiz": () => { PT.wiz = { step: 0, name: "", desc: "", face: "pt-new1", lang: "跟随我的提问", soulMode: "lib", soul: "耐心陪练", clone: "", cloneSt: "", own: "", kbs: [0] }; ptWiz(); },
  "pt-wstep": (b) => { const i = +b.dataset.i; if (i > PT.wiz.step) return; PT.wiz.step = i; ptWiz(); },
  "pt-wprev": () => { PT.wiz.step -= 1; ptWiz(); },
  "pt-wnext": () => {
    const w = PT.wiz;
    if (w.step === 0 && !w.name.trim()) { toast("先给伙伴起个名字", false); document.getElementById("pt-w-name").focus(); return; }
    if (w.step === 1 && w.soulMode === "clone" && w.cloneSt !== "ok") { toast("先点“提炼人格”，或换成从灵魂库选", false); return; }
    w.step += 1; ptWiz();
  },
  "pt-wface": (b) => { PT.wiz.face = b.dataset.f; ptWiz(); },
  "pt-wsoulmode": (b) => { PT.wiz.soulMode = b.dataset.k; ptWiz(); },
  "pt-wsoul": (b) => { PT.wiz.soul = b.dataset.v; ptWiz(); },
  "pt-wclone": () => {
    const w = PT.wiz;
    w.clone = document.getElementById("pt-w-clone").value;
    if (!w.clone.trim()) { toast("先描述一下这个人的说话方式", false); return; }
    w.cloneSt = "ing"; ptWiz();
    setTimeout(() => { if (PT.wiz === w) { w.cloneSt = "ok"; if (w.step === 1) ptWiz(); } }, 1300);
  },
  "pt-wkb": (b) => { const i = +b.dataset.i, k = PT.wiz.kbs; if (b.checked) k.push(i); else k.splice(k.indexOf(i), 1); },
  "pt-wdone": (b) => {
    const w = PT.wiz;
    const run = document.getElementById("pt-w-run").checked;
    b.innerHTML = '<span class="spin" style="border-color:var(--text);border-top-color:var(--card)"></span>正在创建…';
    setTimeout(() => {
      const id = "n" + Date.now();
      PT.partners.push({ id, face: w.face, n: w.name.trim(), d: w.desc || "新伙伴", run, lang: w.lang, model: "DeepSeek-V3", fb: "Qwen2.5-72B-Instruct", soul: w.soulMode === "lib" ? w.soul : w.soulMode === "clone" ? "启发型老师" : "自定义", tools: ["kb", "search", "code", "quiz"], kbs: w.kbs.slice(), ws: "考研 2027", sync: true });
      PT_MSGS[id] = [];
      PT.kind = "p"; PT.sel = id; PT.tab = "chat"; PT.wiz = null;
      closeModal(); PAGES.partners.list(); PAGES.partners.main(); toast(`${w.name} 已创建${run ? "并开始运行" : ""}`);
    }, 1100);
  },

  /* 群组 */
  "pt-newgrp": () => { PT.grp = { n: "", mem: ["ada"], mode: "par" }; ptGrp(); },
  "pt-gedit": () => { const g = PT.groups.find((x) => x.id === PT.sel); PT.grp = { n: g.n, mem: g.mem.slice(), mode: g.mode, edit: g.id }; ptGrp(); },
  "pt-gpick": (b) => {
    const m = PT.grp.mem, id = b.dataset.id;
    if (m.includes(id)) m.splice(m.indexOf(id), 1);
    else if (m.length >= 4) { toast("一个群组最多 4 位伙伴", false); return; }
    else m.push(id);
    ptGrp();
  },
  "pt-gm": (b) => { PT.grp.mode = b.dataset.k; ptGrp(); },
  "pt-gok": () => {
    const g = PT.grp;
    if (g.edit) { PT.groups.find((x) => x.id === g.edit).mem = g.mem.slice(); closeModal(); PAGES.partners.list(); PAGES.partners.main(); toast("成员已更新"); return; }
    if (!g.n.trim()) { toast("给群组起个名字", false); return; }
    const id = "g" + Date.now();
    PT.groups.push({ id, n: g.n.trim(), mem: g.mem.slice(), mode: g.mode });
    PT_GMSGS[id] = [];
    PT.kind = "g"; PT.sel = id; closeModal(); PAGES.partners.list(); PAGES.partners.main(); toast("群组已创建");
  },
  "pt-gmode": (b) => { PT.groups.find((x) => x.id === PT.sel).mode = b.dataset.k; PAGES.partners.list(); PAGES.partners.main(); toast(`讨论方式改为“${PT_MODE[b.dataset.k][0]}”，下一个问题起生效`); },
  "pt-gdel": () => {
    const g = PT.groups.find((x) => x.id === PT.sel);
    confirmBox(`解散“${g.n}”？`, "只删除群组和群组对话，伙伴本身不受影响。", "解散", () => {
      PT.groups = PT.groups.filter((x) => x.id !== g.id);
      PT.kind = "p"; PT.sel = PT.partners[0].id; PAGES.partners.list(); PAGES.partners.main(); toast("群组已解散");
    });
  },
  "pt-gsend": () => {
    const inp = document.getElementById("pt-gin");
    const t = inp.value.trim();
    if (!t) { toast("先写个问题", false); return; }
    HANDLERS["pt-gquick"]({ dataset: { v: t } });
  },
  "pt-gquick": (b) => {
    const g = PT.groups.find((x) => x.id === PT.sel);
    const list = PT_GMSGS[g.id];
    const t = b.dataset.v;
    const mem = g.mem.map(ptFind).filter((p) => p.run);
    list.push({ me: 1, t });
    if (!mem.length) { list.push({ sum: 1, t: "群里的伙伴都已停止，没有人回答。先在左边开始至少一位伙伴。" }); PAGES.partners.main(); return; }
    const lines = {
      par: (p, i) => [`${p.n} 的看法`, ["先说结论：看题目给的条件，再决定用哪条定理。", "我更关心边界情况，条件不满足时结论可能不成立。", "给一个例子最好记，我放一道真题里的用法。"][i % 3]],
      seq: (p, i) => [i ? "补充" : "先答", ["先从定义讲起，把适用条件列清楚。", "补一点前面没说到的：考试里常在这一步漏写条件。", "再补一个反例，方便你记住。"][i % 3]],
      debate: (p, i) => [i ? "第 1 轮 · 反驳" : "第 1 轮 · 立论", ["我的立场：先把适用条件说清楚，再谈方法。", "我不同意只背结论，边界情况才是失分点。", "两位都漏了一种情况：题目条件本身可能不够。"][i % 3]],
    }[g.mode];
    const ids = mem.map((p, i) => { list.push({ who: p.id, r: lines(p, i)[0], wait: 1 }); return list.length - 1; });
    PAGES.partners.main();
    const fill = (k) => { const m = list[ids[k]]; m.t = lines(mem[k], k)[1]; m.wait = 0; };
    const done = () => { if (g.mode === "debate") list.push({ sum: 1, t: "<b>讨论结论</b>\n先确认适用条件，再看边界情况；写解答时把条件放在第一步。" }); };
    const redraw = () => { if (PT.kind === "g" && PT.sel === g.id) PAGES.partners.main(); };
    if (g.mode === "par") setTimeout(() => { ids.forEach((_, k) => fill(k)); redraw(); }, 1000);
    else ids.forEach((_, k) => setTimeout(() => { fill(k); if (k === ids.length - 1) done(); redraw(); }, 900 * (k + 1)));
  },
});

const PT_CSS = `
#pg-partners .pt-list{width:256px}
.pt-new{width:100%;margin-bottom:4px}
.pt-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--ok);flex:none;font-style:normal}
.pt-dot.off{background:#A29D90}
.pt-st{display:flex;align-items:center;gap:5px}
.pt-stack{display:inline-flex;flex:none;min-width:40px}
.pt-stack .av{margin-left:-10px;border-radius:50%;box-shadow:0 0 0 2px var(--bg)}
.pt-stack .av:first-child{margin-left:0}
.pt-stack.lg{width:auto}
.pt-stack.lg .av{margin-left:-12px}
.pt-stack.lg .av:first-child{margin-left:0}
#pg-partners .bhead .stages{margin:0 auto}
.pt-chat{flex:1}
.pt-msgs{padding:22px 48px 10px;gap:18px}
.pt-msgs .m-me{max-width:520px}
.pt-gm{padding-left:max(48px,calc((100% - 900px)/2));padding-right:max(48px,calc((100% - 900px)/2))}
.pt-gm .m-bot .tx{line-height:1.7}
.pt-side{flex:none;width:320px}
.pt-side .prof .nm{font-size:22px}
.pt-kv{display:flex;gap:12px;padding:11px 2px;border-bottom:1px solid var(--line2);font-size:13.5px}
.pt-kv .ic{width:28px;height:28px;border-radius:8px;background:var(--hover);display:grid;place-items:center;color:var(--text);flex:none}
.pt-offbar{margin:0 12px 0}
.composer.pt-dis{background:var(--soft)}
.pt-center{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;height:100%}
.pt-empty{margin:auto;text-align:center;max-width:460px;display:flex;flex-direction:column;align-items:center}
.pt-cfg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;max-width:1100px}
.pt-box{padding:18px 20px}
.pt-box h4{margin:0 0 12px;font-size:15px}
.pt-faces{display:flex;gap:8px;flex-wrap:wrap}
.pt-face{border-radius:50%;padding:3px;border:2px solid transparent;display:grid}
.pt-face.on{border-color:var(--ink)}
.pt-cfg .inp:disabled,.pt-cfg .ta:disabled{background:var(--soft);color:var(--text);cursor:not-allowed}
.pt-face[disabled]{cursor:not-allowed;opacity:.8}
.pt-tools{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.pt-tool{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line2);border-radius:10px;padding:8px 10px;cursor:pointer;font-size:13.5px}
.pt-tool b{font-weight:600}
.pt-tool input{margin-top:3px}
.pt-runrow{display:flex;align-items:center;gap:16px;padding:12px 0;border-bottom:1px solid var(--line2)}
.pt-runrow:last-child{border-bottom:0}
.pt-bigic{width:52px;height:52px;border-radius:16px;background:var(--hover);display:grid;place-items:center;color:var(--text)}
.pt-bigic.ok{background:var(--okbg);color:var(--ok);width:44px;height:44px;border-radius:12px}
.pt-cic{width:30px;height:30px;border-radius:8px;background:var(--hover);display:grid;place-items:center;color:var(--text);flex:none}
.pt-chanok{border:1px solid var(--goodline);background:var(--okbg);border-radius:14px;padding:14px 16px;margin-bottom:6px}
.pt-qrwrap{display:flex;gap:36px;align-items:flex-start;padding:20px 8px}
.pt-qr{position:relative;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--card);flex:none}
.pt-qr.dim svg{opacity:.18}
.pt-qrmask{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600}
.pt-ol{padding-left:18px;margin:10px 0 16px;line-height:1.9}
.pt-steps{margin:16px 0 18px;flex-wrap:wrap}
.pt-wbody{min-height:360px}
.pt-souls{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pt-soul{display:flex;flex-direction:column;gap:4px;text-align:left;border:1px solid var(--line);border-radius:14px;padding:14px 16px;background:var(--inset)}
.pt-soul:hover{border-color:var(--strong)}
.pt-soul.on{border-color:var(--ink);background:var(--card);box-shadow:inset 0 0 0 1px var(--ink)}
.pt-soul b{font-weight:600;font-size:15px}
.pt-pick{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pt-pk{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:12px;padding:8px 10px}
.pt-pk b{font-weight:600}
.pt-pk.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.pt-sum{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--goodline);background:var(--okbg);color:var(--ok);border-radius:14px;padding:12px 16px;margin-left:40px}
.pt-sum svg{margin-top:3px;color:var(--ok)}
.pt-sum .tx{white-space:pre-wrap;line-height:1.7}
`;
