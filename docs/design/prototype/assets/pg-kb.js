"use strict";
/* ===== 知识中心：知识库 / 知识引擎、外部知识源、新建知识库、知识库详情 ===== */
const KB = { tab: "kb", open: null, dtab: "docs", q: "", engine: "LightRAG", link: "new", mode: "标准", files: [] };

Object.assign(P, {
  db: '<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
  server: '<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 7.5h.5M8 16.5h.5"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.5 1.5A3.3 3.3 0 0 1 17.5 18z"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/><path d="M12 8v4l3 2"/>',
  move: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
});

const KBS = [
  { id: "tongji", n: "高等数学 · 同济七版（上册）", ws: "考研 2027", docs: 3, size: "412 页 · 86 MB", eng: "LightRAG", st: "ok", def: true, pub: false, upd: "11 月 20 日", emb: "text-embedding-v3 · 1024 维", chunks: "1,862", ver: 3, c: "#F2B49B" },
  { id: "zhenti", n: "考研数学真题 2010–2024", ws: "考研 2027", docs: 15, size: "15 套 · 42 MB", eng: "PageIndex", st: "ok", pub: false, upd: "11 月 18 日", emb: "不需要嵌入（目录树推理）", chunks: "—", ver: 2, c: "var(--warnline)" },
  { id: "waikan", n: "考研英语外刊精读", ws: "考研 2027", docs: 24, size: "24 篇 · 9 MB", eng: "LightRAG", st: "run", pct: 62, pub: false, upd: "正在更新", emb: "text-embedding-v3 · 1024 维", chunks: "612", ver: 1, c: "#B8DCD6" },
  { id: "xiandai", n: "线代讲义扫描版", ws: "考研 2027", docs: 2, size: "2 份 · 130 MB", eng: "WeKnora", st: "fail", err: "第 2 份 PDF 的文字识别超时（服务器 kb.xinghe.edu 无响应）", pub: false, upd: "今天 09:12", emb: "bge-m3 · 1024 维", chunks: "—", ver: 1, c: "#C9DDBD" },
  { id: "bio", n: "高中生物必修一 · 人教版", ws: "全局共享", docs: 1, size: "126 页", eng: "IMA", st: "ok", ro: true, pub: true, upd: "11 月 2 日", emb: "由 IMA 云端管理", chunks: "—", ver: 1, c: "#E3C59D" },
];

const KB_ENGINES = [
  { g: "本地", ic: "laptop", d: "在这台电脑上运行，资料不离开本机", items: [
    { n: "LightRAG", d: "知识图谱＋向量混合检索，适合教材、讲义这类概念多、互相引用的资料", st: "ok", note: "已就绪 · 默认引擎 · 3 个知识库在用" },
    { n: "PageIndex", d: "按目录树逐层推理找页码，不切块、不做嵌入，适合长 PDF 和真题汇编", st: "ok", note: "已就绪 · 1 个知识库在用" },
  ] },
  { g: "服务器", ic: "server", d: "部署在学校或自己的服务器上，多台设备共用", items: [
    { n: "WeKnora", d: "支持扫描件文字识别和表格解析的文档理解引擎", st: "warn", note: "已连接 kb.xinghe.edu · 最近一次请求超时", admin: true },
  ] },
  { g: "云端", ic: "cloud", d: "由第三方托管，需要登录对应账号", items: [
    { n: "IMA", d: "腾讯 ima 知识库：把你在 ima 里整理的资料接进来检索", st: "off", note: "未连接" },
  ] },
];

const KB_DOCS = {
  tongji: [
    { f: "教材", items: [["同济高等数学第七版 上册.pdf", "PDF", "78 MB", "ok", "11 月 20 日"], ["上册 课后习题答案.pdf", "PDF", "6.8 MB", "ok", "11 月 20 日"]] },
    { f: "我的笔记", items: [["第 2 章 导数（来自笔记）", "笔记", "18 KB", "ok", "今天 10:42"]] },
  ],
};

function kbOf(id) { return KBS.find((k) => k.id === id); }
function kbStat(k) {
  if (k.st === "ok") return `<span class="tag ok">${ic("check", 12)}已索引</span>`;
  if (k.st === "run") return `<span class="tag warn"><span class="spin" style="width:11px;height:11px;border-width:1.5px"></span>索引中 ${k.pct}%</span>`;
  return `<span class="tag bad">${ic("warn", 12)}失败</span>`;
}

PAGES.kb = {
  render(el) {
    this.css();
    el.innerHTML = `${topnav("kb")}<div class="bwrap" style="position:relative"><main class="main kb-main" id="kb-main"></main></div>`;
    this.main();
  },

  main() {
    const box = document.getElementById("kb-main");
    if (KB.open) return this.detail(box);
    const q = KB.q.trim();
    const list = KBS.filter((k) => !q || k.n.includes(q) || k.eng.toLowerCase().includes(q.toLowerCase()));
    box.innerHTML = `<div class="kb-w">
      <div class="ph"><div><h1>知识中心</h1><div class="muted">上传资料、建好索引，导师回答时会检索它们并带上出处。</div></div>
        <div class="row" style="margin-left:auto"><button class="btn" data-a="kb-new">${ic("plus", 15)}新建知识库</button></div></div>
      <div class="row" style="margin-bottom:18px"><div class="seg">${[["kb", "知识库"], ["eng", "知识引擎"]].map((t) => `<button class="${KB.tab === t[0] ? "on" : ""}" data-a="kb-tab" data-k="${t[0]}">${t[1]}</button>`).join("")}</div>
        ${KB.tab === "kb" ? `<div style="position:relative;width:280px;margin-left:auto"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" id="kb-q" style="padding-left:36px" placeholder="搜索知识库或引擎" value="${KB.q}"></div>` : ""}</div>
      ${KB.tab === "kb" ? `
        <div class="kb-grid">${list.length ? list.map((k) => this.card(k)).join("") + `<button class="kb-addt" data-a="kb-new">${ic("plus", 22)}<b style="font-weight:600;color:var(--ink)">新建知识库</b><span class="small">上传教材、讲义、真题</span></button>` : `<div class="kb-empty">${ic("search", 24)}<div style="font-weight:600;margin-top:6px">没有匹配“${q}”的知识库</div><button class="btn sm ghost" style="margin-top:10px" data-a="kb-clearq">清空搜索</button></div>`}</div>
        <div class="kb-h2"><h2>外部知识源</h2><span class="muted">把其他软件里的资料直接接进来检索，不用重新上传</span></div>
        <div class="kb-ext">
          <div class="card kb-src" id="kb-mn"><div class="kb-ico" style="background:#DCE8F8">${ic("layers", 20)}</div><div style="flex:1"><div class="row" style="gap:8px"><b>MarginNote 4</b><span class="tag">未连接</span></div><div class="muted">读取本机 MarginNote 4 的学习集：摘录、脑图和卡片都能被检索</div></div><button class="btn sm" data-a="kb-mn">连接</button></div>
          <div class="card kb-src"><div class="kb-ico" style="background:var(--hover)">${ic("globe", 20)}</div><div style="flex:1"><div class="row" style="gap:8px"><b>Kiwix / ZIM</b><span class="tag ok">已挂载 1 个</span></div><div class="muted">离线百科：中文维基百科 · 数学与自然科学子集（ZIM，2.1 GB）</div></div><button class="btn sm ghost" data-a="kb-zim">添加 ZIM 文件</button></div>
        </div>` : this.engines()}
    </div>`;
    const i = document.getElementById("kb-q");
    if (i) i.addEventListener("input", () => { KB.q = i.value; const p = i.selectionStart; this.main(); const n = document.getElementById("kb-q"); n.focus(); n.setSelectionRange(p, p); });
  },

  card(k) {
    return `<div class="card kb-card ${k.fresh ? "rise" : ""}" id="kb-c-${k.id}">
      <button class="kb-cbody" data-a="kb-open" data-id="${k.id}">
        <div class="row" style="gap:12px;align-items:flex-start"><div class="kb-ico" style="background:${k.c}">${ic("db", 20)}</div>
          <div style="flex:1;min-width:0"><div class="kb-n">${k.n}</div><div class="muted small">${k.ws} · ${k.docs} 份文档 · ${k.size}</div></div></div>
        <div class="row" style="gap:6px;margin-top:14px;flex-wrap:wrap"><span class="tag line">${k.eng}</span>${kbStat(k)}${k.def ? '<span class="tag dark">默认</span>' : ""}${k.ro ? '<span class="tag">来自学习市场 · 只读</span>' : ""}<span class="tag">${k.pub ? "公开" : "私有"}</span></div>
      </button>
      <div class="kb-cfoot">${k.st === "run" ? `<div class="prog" style="flex:1"><i style="width:${k.pct}%"></i></div><span class="muted small">还剩约 ${Math.max(1, Math.round((100 - k.pct) / 12))} 分钟</span>`
        : k.st === "fail" ? `<span class="small kb-err" title="${k.err}">${k.err}</span><button class="btn sm ghost" style="margin-left:auto" data-a="kb-retry" data-id="${k.id}">${ic("refresh", 14)}重试</button>`
        : `<span class="muted small">更新于 ${k.upd}</span><button class="ibtn" style="margin-left:auto" data-a="kb-open" data-id="${k.id}">打开${ic("chev", 14)}</button>`}</div>
    </div>`;
  },

  engines() {
    return `<div class="banner info">${ic("cpu", 16)}<span>新建知识库时选一个引擎；同一个工作区里可以混用。服务器引擎由管理员配置，你可以直接用。</span></div>
      ${KB_ENGINES.map((g) => `<div class="kb-h2"><h2 class="row" style="gap:8px">${ic(g.ic, 20)}${g.g}</h2><span class="muted">${g.d}</span></div>
      <div class="kb-ext">${g.items.map((e) => `<div class="card kb-src" id="kb-e-${e.n}"><div class="kb-ico" style="background:var(--hover)">${ic(g.ic, 20)}</div>
        <div style="flex:1;min-width:0"><div class="row" style="gap:8px"><b>${e.n}</b><span class="tag ${e.st === "ok" ? "ok" : e.st === "warn" ? "warn" : ""}">${e.st === "ok" ? "已就绪" : e.st === "warn" ? "连接不稳定" : "未连接"}</span>${e.admin ? `<span class="tag line">${ic("lock", 11)}管理员配置</span>` : ""}</div>
          <div class="muted">${e.d}</div><div class="small muted" style="margin-top:4px">${e.note}</div></div>
        ${e.st === "off" ? `<button class="btn sm" data-a="kb-ima">连接 IMA</button>` : e.admin ? `<button class="btn sm ghost" data-a="kb-ping" data-n="${e.n}">测试连接</button>` : `<button class="btn sm ghost" data-a="kb-engcfg" data-n="${e.n}">设置</button>`}</div>`).join("")}</div>`).join("")}`;
  },

  detail(box) {
    const k = kbOf(KB.open);
    const tabs = [["docs", "文档"], ["ver", "索引版本"], ["hist", "更新历史"], ["log", "任务日志"], ["ov", "概览"]];
    box.innerHTML = `<div class="kb-w">
      <button class="ibtn" style="margin:-6px 0 8px -10px" data-a="kb-back">${ic("back", 15)}知识中心</button>
      <div class="ph" style="align-items:center"><div class="kb-ico lg" style="background:${k.c}">${ic("db", 24)}</div>
        <div style="min-width:0"><h1 style="font-size:26px">${k.n}</h1><div class="row" style="gap:6px;margin-top:6px"><span class="tag line">${k.eng}</span>${kbStat(k)}${k.def ? '<span class="tag dark">默认</span>' : ""}${k.ro ? '<span class="tag">来自学习市场 · 只读</span>' : ""}<span class="muted small">${k.ws} · ${k.docs} 份文档</span></div></div>
        <div class="row" style="margin-left:auto">${k.ro ? `<button class="btn dis" disabled title="只读知识库不能添加文档">${ic("lock", 15)}只读</button>` : `<button class="btn ghost" data-a="kb-adddoc">${ic("plus", 15)}添加文档</button><button class="btn" data-a="kb-upload">${ic("upload", 15)}上传</button>`}</div></div>
      ${k.st === "run" ? `<div class="banner warn"><span class="spin"></span><span style="flex:1">正在索引：已处理 ${Math.round(k.docs * k.pct / 100)} / ${k.docs} 份文档。索引期间可以照常检索已完成的部分。</span><div class="prog" style="width:200px"><i id="kb-dprog" style="width:${k.pct}%"></i></div></div>` : ""}
      ${k.st === "fail" ? `<div class="banner" style="background:var(--badbg);color:var(--bad)">${ic("warn", 16)}<span style="flex:1">索引失败：${k.err}</span><button class="btn sm ghost" data-a="kb-retry" data-id="${k.id}">${ic("refresh", 14)}重试</button><button class="btn sm ghost" data-a="kb-dtab" data-k="log">看任务日志</button></div>` : ""}
      <div class="tabs">${tabs.map((t) => `<button class="${KB.dtab === t[0] ? "on" : ""}" data-a="kb-dtab" data-k="${t[0]}">${t[1]}</button>`).join("")}</div>
      <div id="kb-dbody">${this.dbody(k)}</div>
    </div>`;
  },

  dbody(k) {
    const t = KB.dtab;
    if (t === "docs") {
      const groups = KB_DOCS[k.id] || [{ f: "", items: Array.from({ length: Math.min(k.docs, 5) }, (_, i) => [k.id === "zhenti" ? `${2024 - i} 年考研数学一真题及解析.pdf` : k.id === "waikan" ? ["The Economist · 城市热岛.html", "Nature 新闻 · 植物感知.html", "Guardian · 远程办公的代价.html", "Scientific American · 睡眠与记忆.pdf", "The Atlantic · 慢阅读.html"][i] : k.id === "xiandai" ? ["线代讲义 第1–3章 扫描.pdf", "线代讲义 第4–6章 扫描.pdf"][i] : "高中生物必修一 分子与细胞.pdf", k.id === "waikan" && i !== 3 ? "网页" : "PDF", ["2.8 MB", "3.1 MB", "640 KB", "1.2 MB", "2.4 MB"][i], k.id === "waikan" ? (i < 3 ? "ok" : i === 3 ? "run" : "wait") : k.id === "xiandai" ? (i ? "fail" : "ok") : "ok", k.upd]) }];
      const st = { ok: '<span class="tag ok">已索引</span>', run: '<span class="tag warn"><span class="spin" style="width:11px;height:11px;border-width:1.5px"></span>索引中</span>', wait: '<span class="tag">排队中</span>', fail: '<span class="tag bad">失败</span>' };
      return `<div class="row" style="margin-bottom:12px"><div style="position:relative;width:260px"><span class="hm-sic">${ic("search", 15)}</span><input class="inp" style="height:36px;padding-left:34px" placeholder="搜索文档"></div>
          ${k.ro ? "" : `<button class="btn sm ghost" data-a="kb-folder">${ic("folder", 14)}新建文件夹</button>`}<span class="muted small" style="margin-left:auto">${k.docs > 5 && !KB_DOCS[k.id] ? `显示前 5 份，共 ${k.docs} 份` : ""}</span></div>
        <div class="card" style="overflow:hidden"><table class="tb"><thead><tr><th>名称</th><th>类型</th><th>大小</th><th>状态</th><th>更新时间</th><th></th></tr></thead><tbody id="kb-docs">
        ${groups.map((g, gi) => `${g.f ? `<tr class="click kb-frow" data-a="kb-fold" data-g="${gi}"><td colspan="6"><span class="row" style="gap:8px">${ic("down", 14)}${ic("folder", 16)}<b style="font-weight:600">${g.f}</b><span class="muted small">${g.items.length} 份</span></span></td></tr>` : ""}
          ${g.items.map((d) => `<tr class="kb-g${gi}"><td><span class="row" style="gap:8px;${g.f ? "padding-left:24px" : ""}">${ic(d[1] === "笔记" ? "note" : d[1] === "网页" ? "globe" : "file", 16)}${d[0]}</span></td><td class="muted">${d[1]}</td><td class="muted">${d[2]}</td><td>${st[d[3]]}${d[3] === "fail" ? ` <button class="link small" data-a="kb-retry" data-id="${k.id}">重试</button>` : ""}</td><td class="muted">${d[4]}</td>
            <td style="text-align:right">${k.ro ? "" : `<button class="ibtn" data-a="kb-docmenu" data-n="${d[0]}" aria-label="更多">${ic("dots", 16)}</button>`}</td></tr>`).join("")}`).join("")}
        </tbody></table></div>
        ${k.ro ? '<div class="muted small" style="margin-top:10px">这个知识库来自学习市场，由作者维护，你只能检索，不能改动。</div>' : `<div class="kb-drop" data-a="kb-upload">${ic("upload", 20)}<span>把 PDF、Word、Markdown、网页存档拖到这里，或点击上传</span></div>`}`;
    }
    if (t === "ver") {
      const vs = [[k.ver, "当前", `${k.eng} · 标准模式 · 分块 1200 / 重叠 100`, k.upd, "ok"]];
      if (k.ver > 1) vs.push([k.ver - 1, "", `${k.eng} · 快速模式 · 分块 800 / 重叠 80`, "11 月 9 日", ""]);
      if (k.ver > 2) vs.push([k.ver - 2, "", `${k.eng} · 快速模式 · 分块 800 / 重叠 80`, "10 月 30 日", ""]);
      return `<div class="row" style="margin-bottom:10px"><span class="muted">每次重建索引都会留一个版本，可以切回去对比检索效果。</span>${k.ro ? "" : `<button class="btn sm" style="margin-left:auto" data-a="kb-rebuild">${ic("refresh", 14)}重建索引</button>`}</div>
        <div class="card" style="padding:4px 18px" id="kb-vers">${vs.map((v) => `<div class="ver"><span class="v">v${v[0]}</span><span style="flex:1">${v[2]}<br><span class="muted small">建于 ${v[3]}</span></span>${v[1] ? '<span class="tag ok">当前使用</span>' : k.ro ? "" : `<button class="btn sm ghost" data-a="kb-usever" data-v="${v[0]}">切换到此版本</button>`}</div>`).join("")}</div>`;
    }
    if (t === "hist") {
      const h = k.st === "fail" ? [["今天 09:12", "上传 2 份扫描件，开始索引", "bad", "第 2 份识别失败"], ["今天 09:10", "新建知识库", "", ""]]
        : [[k.upd, "添加 1 份笔记《第 2 章 导数》，增量索引 34 个分块", "ok", ""], ["11 月 20 日", "重建索引 v3：改为标准模式", "ok", ""], ["11 月 9 日", "上传《上册 课后习题答案.pdf》", "ok", ""], ["10 月 30 日", "新建知识库，上传教材", "ok", ""]];
      return `<div class="card" style="padding:18px 22px"><div class="pr-tl" style="margin:0">${h.map((r) => `<div class="pr-ti ${r[2]}"><span></span><div><b>${r[1]}</b><div class="muted small">${r[0]}${r[3] ? " · " + r[3] : ""}</div></div></div>`).join("")}</div></div>`;
    }
    if (t === "log") {
      const lines = k.st === "fail"
        ? ['<span class="c">09:10:02</span> 任务开始：索引 2 份文档（WeKnora）', '<span class="c">09:10:40</span> <span class="s">完成</span> 线代讲义 第1–3章 扫描.pdf · 识别 88 页 · 412 个分块', '<span class="c">09:11:02</span> 开始识别 线代讲义 第4–6章 扫描.pdf', '<span class="c">09:12:02</span> <span class="k">错误</span> OCR 请求超时（60 s），服务器 kb.xinghe.edu 无响应', '<span class="c">09:12:02</span> 任务失败，已索引的部分可以照常检索']
        : k.st === "run"
          ? ['<span class="c">10:31:05</span> 任务开始：增量索引 24 份文档（LightRAG · 标准模式）', '<span class="c">10:31:20</span> 抽取实体与关系 … 15 / 24', '<span class="c">10:33:48</span> <span class="s">完成</span> Guardian · 远程办公的代价.html · 56 个分块']
          : ['<span class="c">11-20 21:04</span> 任务开始：重建索引 v3（LightRAG · 标准模式）', '<span class="c">11-20 21:06</span> 切块 1,862 个，分块 1200 / 重叠 100', '<span class="c">11-20 21:19</span> 抽取实体 4,210 个、关系 7,906 条', '<span class="c">11-20 21:22</span> <span class="s">完成</span> 用时 18 分 06 秒'];
      return `<div class="row" style="margin-bottom:10px"><span class="muted">${k.st === "run" ? "任务运行中，日志实时刷新" : "最近一次任务"}</span><button class="btn sm ghost" style="margin-left:auto" data-a="toast" data-m="已复制日志">${ic("copy", 14)}复制</button></div>
        <pre class="code" id="kb-log" style="min-height:220px">${lines.join("\n")}${k.st === "run" ? '\n<span class="c">…</span>' : ""}</pre>`;
    }
    return `<div class="grid2" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px">${[[k.docs, "文档"], [k.chunks, "分块"], [k.eng === "LightRAG" ? "4,210" : "—", "实体"], [k.size.split("·").pop().trim(), "占用"]].map((s) => `<div class="stat"><div class="n">${s[0]}</div><div class="muted small">${s[1]}</div></div>`).join("")}</div>
      <div class="card kb-ov">
        <div class="kb-ovr"><span class="muted">RAG 提供商</span><b>${k.eng}</b><span class="muted small">${k.eng === "LightRAG" ? "本地 · 混合检索" : k.eng === "PageIndex" ? "本地 · 目录树推理" : k.eng === "IMA" ? "云端" : "服务器"}</span></div>
        <div class="kb-ovr"><span class="muted">嵌入模型</span><b>${k.emb}</b>${k.ro ? "" : '<button class="ibtn" style="margin-left:auto" data-a="toast" data-m="更换嵌入模型需要重建索引，原型不展开">更换</button>'}</div>
        <div class="kb-ovr"><span class="muted">存储工作区</span><b>${k.ws}</b>${k.ro ? "" : `<button class="btn sm ghost" style="margin-left:auto" data-a="kb-move">${ic("move", 14)}移动</button>`}</div>
        <div class="kb-ovr"><span class="muted">默认知识库</span><b>${k.def ? "是：新对话默认检索它" : "否"}</b>${k.def ? '<span class="tag dark" style="margin-left:auto">默认</span>' : `<button class="btn sm ghost" style="margin-left:auto" data-a="kb-def">设为默认</button>`}</div>
        <div class="kb-ovr"><span class="muted">可见范围</span><b>${k.pub ? "公开：其他学习者可以检索" : "私有：只有你能用"}</b>${k.ro ? "" : `<div class="seg" style="margin-left:auto"><button class="${k.pub ? "" : "on"}" data-a="kb-pub" data-v="0">私有</button><button class="${k.pub ? "on" : ""}" data-a="kb-pub" data-v="1">公开</button></div>`}</div>
      </div>
      <div class="card kb-danger"><div style="flex:1"><b>删除知识库</b><div class="muted">文档、索引和所有版本都会删除，引用它的对话和精通之路会失去这份资料。</div></div><button class="btn danger" data-a="kb-del" ${k.ro ? "disabled" : ""}>${ic("trash", 15)}${k.ro ? "从我的资料里移除" : "删除"}</button></div>`;
  },

  newModal() {
    const engs = [["LightRAG", "本地 · 图谱＋向量混合", ""], ["PageIndex", "本地 · 目录树推理，长 PDF", ""], ["WeKnora", "服务器 · 能识别扫描件", ""], ["IMA", "云端 · 需先连接账号", "dis"]];
    openModal(`<h3>新建知识库</h3><p class="muted">建好后导师就能检索它；参数以后在“索引版本”里重建也能改。</p>
      <div class="grid2">
        <div class="fld"><label>名称 <b>*</b></label><input class="inp" id="kb-nn" placeholder="例：project-papers"><span class="small kb-ferr" id="kb-nerr" hidden>名称不能为空</span></div>
        <div class="fld"><label>存储工作区</label><select class="inp" id="kb-nws"><option>考研 2027</option><option>高一下学期</option><option>英语兴趣班</option></select></div>
      </div>
      <div class="fld"><label>创建方式</label><div class="seg" style="width:fit-content">${[["new", "新建索引"], ["link", "关联已有索引"]].map((x) => `<button class="${KB.link === x[0] ? "on" : ""}" data-a="kb-link" data-k="${x[0]}">${x[1]}</button>`).join("")}</div>
        <div id="kb-linkbox">${KB.link === "link" ? `<select class="inp" style="margin-top:8px"><option>~/DeepTutor/rag/lightrag/thesis-refs（LightRAG，312 MB）</option><option>WeKnora · 学校服务器 · math-lecture</option></select><div class="muted small" style="margin-top:4px">关联已有索引不会重新切块，下面的分块参数沿用原索引。</div>` : ""}</div></div>
      <div class="fld"><label>索引引擎</label><div class="kb-engs">${engs.map((e) => `<button class="kb-eng ${KB.engine === e[0] ? "on" : ""} ${e[2]}" data-a="kb-eng" data-k="${e[0]}" ${e[2] ? 'title="先在“知识引擎”里连接 IMA"' : ""}><b>${e[0]}</b><span class="muted small">${e[1]}</span></button>`).join("")}</div></div>
      <div class="grid2">
        <div class="fld"><label>检索模式</label><select class="inp"><option>混合（推荐）</option><option>本地：只看相近片段</option><option>全局：看整体关系</option><option>朴素：只做向量检索</option></select></div>
        <div class="fld"><label>索引模式</label><div class="seg" style="width:fit-content">${["快速", "标准"].map((m) => `<button class="${KB.mode === m ? "on" : ""}" data-a="kb-mode" data-k="${m}">${m}</button>`).join("")}</div><span class="muted small">${KB.mode === "快速" ? "只做向量，几分钟建好" : "额外抽取实体关系，更准但更慢"}</span></div>
      </div>
      <div class="grid2" style="grid-template-columns:repeat(3,1fr)" ${KB.link === "link" ? 'aria-disabled="true"' : ""}>
        <div class="fld"><label>分块大小（字符）</label><input class="inp" type="number" value="1200" ${KB.link === "link" ? "disabled" : ""}></div>
        <div class="fld"><label>分块重叠</label><input class="inp" type="number" value="100" ${KB.link === "link" ? "disabled" : ""}></div>
        <div class="fld"><label>每次查询返回结果数</label><input class="inp" type="number" value="5"></div>
      </div>
      <div class="grid2">
        <div class="fld"><label>索引模型</label><select class="inp"><option>跟随系统：后台任务模型</option><option>qwen-plus</option><option>deepseek-chat</option></select></div>
        <div class="fld"><label>推理强度</label><select class="inp"><option>继承基础模型</option><option>自动</option><option>最小</option><option>低</option><option>中等</option><option>高</option><option>超高</option><option>最高</option></select></div>
      </div>
      <div class="fld"><label>初始文档</label><div class="kb-drop" style="margin:0" data-a="kb-pick">${ic("upload", 20)}<span>拖入文件，或点击选择（PDF、Word、Markdown、网页存档）</span></div><div id="kb-files">${this.files()}</div></div>
      <div class="mfoot"><span class="muted small" style="margin-right:auto">可以先建空库，之后再上传</span><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="kb-create">创建并开始索引</button></div>`, true);
  },
  files() {
    return KB.files.length ? `<div class="lst" style="margin-top:8px">${KB.files.map((f, i) => `<div class="li">${ic("file", 15)}<span style="flex:1">${f[0]}</span><span class="muted small">${f[1]}</span><button class="ibtn" data-a="kb-rmfile" data-i="${i}" aria-label="移除">${ic("x", 14)}</button></div>`).join("")}</div>` : "";
  },

  css() {
    if (document.getElementById("kb-css")) return;
    const s = document.createElement("style");
    s.id = "kb-css";
    s.textContent = `
.kb-main{padding:28px var(--page-gutter) 60px}
.kb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
.kb-card{display:flex;flex-direction:column;overflow:hidden;transition:box-shadow .2s}
.kb-card:hover{box-shadow:0 10px 30px rgba(60,50,30,.07)}
.kb-cbody{text-align:left;padding:18px 18px 14px;flex:1}
.kb-n{font-family:var(--serif);font-weight:700;font-size:17px;line-height:1.35;margin-bottom:2px}
.kb-ico{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;color:#3C3A35;flex:none}
.kb-ico.lg{width:56px;height:56px;border-radius:16px}
.kb-cfoot{display:flex;align-items:center;gap:10px;min-height:50px;padding:0 14px 0 18px;border-top:1px solid var(--line2);background:var(--inset)}
.kb-err{color:var(--bad);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
.kb-addt{border:1.5px dashed var(--strong);border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--sub);min-height:160px;background:transparent}
.kb-addt:hover{border-color:var(--strong);color:var(--ink);background:var(--inset)}
.kb-empty{grid-column:1/-1;border:1px dashed var(--line);border-radius:18px;padding:36px;text-align:center;color:var(--sub);background:var(--inset)}
.kb-h2{display:flex;align-items:baseline;gap:14px;margin:30px 0 12px}
.kb-h2 h2{font-family:var(--serif);font-size:22px;margin:0}
.kb-ext{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.kb-src{display:flex;align-items:center;gap:14px;padding:16px 18px}
.kb-src b{font-weight:600;font-size:15px}
.kb-drop{display:flex;align-items:center;justify-content:center;gap:10px;border:1.5px dashed var(--strong);border-radius:14px;padding:18px;color:var(--sub);background:var(--inset);margin-top:14px;cursor:pointer}
.kb-drop:hover{border-color:var(--strong);color:var(--ink)}
.kb-frow td{background:var(--inset)}
.kb-ov{padding:4px 20px;margin-bottom:16px}
.kb-ovr{display:flex;align-items:center;gap:16px;min-height:58px;border-bottom:1px solid var(--line2)}
.kb-ovr:last-child{border-bottom:0}.kb-ovr>span:first-child{width:96px;flex:none}.kb-ovr b{font-weight:600}
.kb-danger{display:flex;align-items:center;gap:16px;padding:16px 20px;border-color:var(--badline)}
.kb-danger b{font-weight:600}
.kb-engs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.kb-eng{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--inset)}
.kb-eng b{font-weight:600}.kb-eng:hover{border-color:var(--strong)}
.kb-eng.on{border-color:var(--ink);background:var(--card);box-shadow:inset 0 0 0 1px var(--ink)}
.kb-eng.dis{opacity:.6;cursor:not-allowed}
.kb-ferr{color:var(--bad)}
.inp.err{border-color:var(--bad);box-shadow:0 0 0 3px var(--badbg)}
.inp:disabled{background:var(--inset);color:var(--sub)}
.kb-mn{display:flex;gap:10px;align-items:center}
`;
    document.head.appendChild(s);
  },
};

function kbTick(id, step = 9) {
  const k = kbOf(id);
  clearInterval(k.timer);
  k.timer = setInterval(() => {
    k.pct = Math.min(100, k.pct + step);
    if (k.pct >= 100) { clearInterval(k.timer); k.st = "ok"; k.upd = "刚刚"; k.chunks = k.chunks === "—" ? "938" : k.chunks; toast(`“${k.n}”索引完成`); PAGES.kb.main(); return; }
    if (!KB.open) {
      const c = document.getElementById("kb-c-" + id);
      if (c) c.outerHTML = PAGES.kb.card(k);
    } else if (KB.open === id) {
      const p = document.getElementById("kb-dprog"); if (p) p.style.width = k.pct + "%";
      const log = document.getElementById("kb-log");
      if (log) log.insertAdjacentHTML("beforeend", `\n<span class="c">${new Date().toTimeString().slice(0, 8)}</span> 抽取实体与关系 … ${k.pct}%`);
    }
  }, step === 1 ? 2500 : 900);
}

Object.assign(HANDLERS, {
  "kb-tab": (b) => { KB.tab = b.dataset.k; PAGES.kb.main(); },
  "kb-clearq": () => { KB.q = ""; PAGES.kb.main(); },
  "kb-open": (b) => { KB.open = b.dataset.id; KB.dtab = kbOf(KB.open).st === "fail" ? "log" : "docs"; PAGES.kb.main(); },
  "kb-back": () => { KB.open = null; PAGES.kb.main(); },
  "kb-dtab": (b) => { KB.dtab = b.dataset.k; PAGES.kb.main(); },
  "kb-retry": (b) => {
    const k = kbOf(b.dataset.id);
    k.st = "run"; k.pct = 8; delete k.err;
    toast(`已重新提交“${k.n}”的索引任务`);
    PAGES.kb.main(); kbTick(k.id);
  },
  "kb-fold": (b) => { const g = b.dataset.g; const rows = document.querySelectorAll(".kb-g" + g); const hide = rows[0] && rows[0].style.display !== "none"; rows.forEach((r) => { r.style.display = hide ? "none" : ""; }); b.querySelector("svg").style.transform = hide ? "rotate(-90deg)" : ""; },
  "kb-docmenu": (b) => openModal(`<h3>${b.dataset.n}</h3><div class="more-grid" style="grid-template-columns:1fr">
      <button class="more-it" data-a="kb-reidx">${ic("refresh", 18)}<span><b>重新索引这份文档</b><br><span class="muted small">只处理这一份，不影响其他文档</span></span></button>
      <button class="more-it" data-a="kb-tofolder">${ic("folder", 18)}<span><b>移到文件夹</b><br><span class="muted small">教材 / 我的笔记 / 新建文件夹</span></span></button>
      <button class="more-it" data-a="kb-deldoc" data-n="${b.dataset.n}" style="color:var(--bad)">${ic("trash", 18)}<span><b>从知识库删除</b><br><span class="muted small">它的分块会从索引里移除</span></span></button></div>
      <div class="mfoot"><button class="btn ghost" data-a="close">关闭</button></div>`),
  "kb-reidx": () => { closeModal(); toast("已加入索引队列"); },
  "kb-tofolder": () => openModal(`<h3>移到文件夹</h3><div class="lst">${["教材", "我的笔记", "真题"].map((f, i) => `<label class="li"><input type="radio" name="kbf" ${i ? "" : "checked"}>${ic("folder", 15)}${f}</label>`).join("")}</div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="kb-mvok">移动</button></div>`),
  "kb-mvok": () => { closeModal(); toast("已移动"); },
  "kb-deldoc": (b) => confirmBox(`删除“${b.dataset.n}”？`, "这份文档和它的分块会从知识库里移除；导师之后检索不到它。原文件不受影响。", "删除", () => toast("文档已删除，索引正在更新")),
  "kb-folder": () => openModal(`<h3>新建文件夹</h3><div class="fld"><label>文件夹名称</label><input class="inp" id="kb-fn" placeholder="比如：真题"></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="kb-folderok">创建</button></div>`),
  "kb-folderok": () => {
    const v = document.getElementById("kb-fn").value.trim();
    if (!v) { toast("请填写名称", false); return; }
    closeModal();
    document.getElementById("kb-docs").insertAdjacentHTML("beforeend", `<tr class="kb-frow rise"><td colspan="6"><span class="row" style="gap:8px">${ic("down", 14)}${ic("folder", 16)}<b style="font-weight:600">${v.replace(/</g, "&lt;")}</b><span class="muted small">空文件夹，把文档拖进来</span></span></td></tr>`);
    toast("文件夹已创建");
  },
  "kb-upload": () => openModal(`<h3>上传文档</h3><p class="muted">上传后自动增量索引，不用重建整个知识库。</p>
    <div class="kb-drop" style="margin:0 0 12px" data-a="kb-upgo">${ic("upload", 20)}<span>拖入文件，或点击选择</span></div>
    <div id="kb-up"></div>
    <div class="fld"><label>放进文件夹</label><select class="inp"><option>根目录</option><option>教材</option><option>我的笔记</option></select></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">关闭</button><button class="btn" data-a="kb-upgo">上传示例文件</button></div>`),
  "kb-upgo": () => {
    const box = document.getElementById("kb-up");
    box.innerHTML = `<div class="lst"><div class="li">${ic("file", 15)}<span style="flex:1">第3章 微分中值定理 讲义.pdf</span><div class="prog" style="width:110px"><i id="kb-upp" style="width:10%"></i></div></div><div class="li">${ic("file", 15)}<span style="flex:1">加密的习题册.pdf</span><span class="tag bad">无法读取：文件有密码</span></div></div>`;
    let p = 10; const t = setInterval(() => { p += 30; const i = document.getElementById("kb-upp"); if (!i) { clearInterval(t); return; } i.style.width = Math.min(p, 100) + "%"; if (p >= 100) { clearInterval(t); i.parentElement.outerHTML = '<span class="tag warn">已上传 · 排队索引</span>'; toast("1 份已上传并开始索引，1 份失败"); } }, 400);
  },
  "kb-adddoc": () => openModal(`<h3>添加文档</h3><p class="muted">从 DeepTutor 里已有的内容添加，不用重新上传。</p>
    <div class="more-grid">${[["note", "从笔记", "选块式笔记里的页面"], ["folder", "从收藏夹", "整个收藏夹或几条记录"], ["book", "从书籍", "你生成的书的章节"], ["globe", "网页链接", "粘贴网址，抓取正文"]].map((x) => `<button class="more-it" data-a="kb-addsrc" data-m="${x[1]}">${ic(x[0], 18)}<span><b>${x[1]}</b><br><span class="muted small">${x[2]}</span></span></button>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button></div>`),
  "kb-addsrc": (b) => openModal(`<h3>${b.dataset.m}</h3>${b.dataset.m === "网页链接" ? '<div class="fld"><label>网址</label><input class="inp" placeholder="https://"></div>' : `<div class="lst">${(b.dataset.m === "从笔记" ? ["第 2 章 导数", "第 3 章 微分中值定理", "错题复盘：求导法则"] : b.dataset.m === "从收藏夹" ? ["高数聊天精选（18 条）", "英语长难句（9 条）"] : ["线性代数：从几何看矩阵 · 第 1 章", "极限与连续 · 我的书"]).map((x, i) => `<label class="li"><input type="checkbox" ${i ? "" : "checked"}>${x}</label>`).join("")}</div>`}
    <div class="mfoot"><button class="btn ghost" data-a="kb-adddoc">返回</button><button class="btn" data-a="kb-addok">添加</button></div>`),
  "kb-addok": () => { closeModal(); toast("已添加，正在增量索引"); },
  "kb-rebuild": () => confirmBox("重建索引？", "按当前参数重新切块、抽取实体，生成新版本 v" + (kbOf(KB.open).ver + 1) + "。重建期间旧版本照常可用，完成后自动切换。", "开始重建", () => {
    const k = kbOf(KB.open);
    document.getElementById("kb-vers").insertAdjacentHTML("afterbegin", `<div class="ver rise"><span class="v">v${k.ver + 1}</span><span style="flex:1">${k.eng} · 标准模式 · 分块 1200 / 重叠 100<br><span class="muted small">正在建…</span></span><span class="tag warn"><span class="spin" style="width:11px;height:11px;border-width:1.5px"></span>重建中</span></div>`);
    toast("已开始重建索引");
    setTimeout(() => { k.ver += 1; k.upd = "刚刚"; if (KB.open === k.id && KB.dtab === "ver") PAGES.kb.main(); toast(`v${k.ver} 已建好并启用`); }, 2600);
  }, false),
  "kb-usever": (b) => confirmBox(`切换到 v${b.dataset.v}？`, "导师之后会用这个版本的索引检索。当前版本保留，可以随时切回。", "切换", () => toast(`已切换到 v${b.dataset.v}`), false),
  "kb-move": () => openModal(`<h3>移动到其他工作区</h3><p class="muted">移动后，原工作区里引用它的对话不再自动检索它。</p><div class="lst">${["考研 2027", "高一下学期", "英语兴趣班", "全局共享（所有工作区可用）"].map((w, i) => `<label class="li"><input type="radio" name="kbw" ${i ? "" : "checked"}>${ic("folder", 15)}${w}${i ? "" : '<span class="muted small" style="margin-left:auto">当前</span>'}</label>`).join("")}</div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="kb-moveok">移动</button></div>`),
  "kb-moveok": () => {
    const sel = [...document.querySelectorAll("input[name=kbw]")].findIndex((x) => x.checked);
    const k = kbOf(KB.open);
    k.ws = ["考研 2027", "高一下学期", "英语兴趣班", "全局共享"][sel];
    closeModal(); PAGES.kb.main(); toast(`已移动到“${k.ws}”`);
  },
  "kb-def": () => { KBS.forEach((x) => { x.def = x.id === KB.open; }); PAGES.kb.main(); toast("已设为默认知识库，新对话会默认检索它"); },
  "kb-pub": (b) => {
    const k = kbOf(KB.open); const v = b.dataset.v === "1";
    if (v === k.pub) return;
    if (v) confirmBox("设为公开？", "同一站点的其他学习者可以检索这个知识库（不能修改）。资料里如果有个人笔记，请先确认。", "设为公开", () => { k.pub = true; PAGES.kb.main(); toast("已设为公开"); }, false);
    else { k.pub = false; PAGES.kb.main(); toast("已设为私有"); }
  },
  "kb-del": () => {
    const k = kbOf(KB.open);
    confirmBox(k.ro ? `从我的资料里移除“${k.n}”？` : `删除“${k.n}”？`, k.ro ? "只是从你的列表里移除，作者的知识库不受影响，之后还能从学习市场重新添加。" : `${k.docs} 份文档、全部 ${k.ver} 个索引版本都会删除，不能恢复。`, k.ro ? "移除" : "删除知识库", () => {
      KBS.splice(KBS.indexOf(k), 1); KB.open = null; PAGES.kb.main(); toast(k.ro ? "已移除" : "知识库已删除");
    });
  },
  "kb-new": () => { KB.files = []; KB.link = "new"; KB.engine = "LightRAG"; KB.mode = "标准"; PAGES.kb.newModal(); },
  "kb-link": (b) => { KB.link = b.dataset.k; const n = document.getElementById("kb-nn").value; PAGES.kb.newModal(); document.getElementById("kb-nn").value = n; },
  "kb-eng": (b) => { if (b.classList.contains("dis")) { toast("先在“知识引擎”里连接 IMA", false); return; } KB.engine = b.dataset.k; document.querySelectorAll(".kb-eng").forEach((x) => x.classList.toggle("on", x === b)); },
  "kb-mode": (b) => { KB.mode = b.dataset.k; const n = document.getElementById("kb-nn").value; PAGES.kb.newModal(); document.getElementById("kb-nn").value = n; },
  "kb-pick": () => { KB.files.push(...[["第3章 微分中值定理 讲义.pdf", "4.2 MB"], ["中值定理 例题精选.docx", "860 KB"]].slice(0, KB.files.length ? 1 : 2)); document.getElementById("kb-files").innerHTML = PAGES.kb.files(); },
  "kb-rmfile": (b) => { KB.files.splice(+b.dataset.i, 1); document.getElementById("kb-files").innerHTML = PAGES.kb.files(); },
  "kb-create": () => {
    const i = document.getElementById("kb-nn"); const v = i.value.trim();
    const err = document.getElementById("kb-nerr");
    if (!v) { i.classList.add("err"); err.hidden = false; err.textContent = "名称不能为空"; i.focus(); return; }
    if (KBS.some((k) => k.n === v)) { i.classList.add("err"); err.hidden = false; err.textContent = "已经有同名的知识库"; return; }
    const id = "n" + Date.now();
    const n = KB.files.length;
    KBS.unshift({ id, n: v, ws: document.getElementById("kb-nws").value, docs: n, size: n ? `${n} 份 · 5 MB` : "空", eng: KB.engine, st: n ? "run" : "ok", pct: 6, pub: false, upd: "刚刚", emb: KB.engine === "PageIndex" ? "不需要嵌入（目录树推理）" : "text-embedding-v3 · 1024 维", chunks: "—", ver: 1, c: "#C8C2E8", fresh: true });
    closeModal(); KB.tab = "kb"; KB.q = ""; PAGES.kb.main();
    kbOf(id).fresh = false;
    toast(n ? `已创建“${v}”，开始索引 ${n} 份文档` : `已创建空知识库“${v}”`);
    if (n) kbTick(id);
  },
  "kb-mn": () => openModal(`<h3>连接 MarginNote 4</h3><p class="muted">DeepTutor 会只读地访问本机 MarginNote 4 的数据库，不会改动你的学习集。</p>
    <div class="lst">${[["高等数学 强化", "摘录 326 · 脑图 12"], ["线性代数 基础", "摘录 140 · 脑图 6"], ["考研英语 阅读", "摘录 88"]].map((x, i) => `<label class="li"><input type="checkbox" ${i < 2 ? "checked" : ""}>${x[0]}<span class="muted small" style="margin-left:auto">${x[1]}</span></label>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="kb-mnok">连接所选学习集</button></div>`),
  "kb-mnok": () => {
    closeModal();
    const c = document.getElementById("kb-mn");
    c.querySelector(".tag").outerHTML = '<span class="tag warn"><span class="spin" style="width:11px;height:11px;border-width:1.5px"></span>同步中</span>';
    c.querySelector(".btn").outerHTML = '<button class="btn sm dis" disabled>同步中</button>';
    setTimeout(() => { const c2 = document.getElementById("kb-mn"); if (!c2) return; c2.querySelector(".tag").outerHTML = '<span class="tag ok">已连接 · 2 个学习集</span>'; c2.querySelector(".btn").outerHTML = '<button class="btn sm ghost" data-a="kb-mn">管理</button>'; toast("MarginNote 4 已连接，466 条摘录可检索"); }, 1600);
  },
  "kb-zim": () => openModal(`<h3>添加 ZIM 文件</h3><p class="muted">Kiwix 的离线百科包，挂载后不联网也能检索。</p>
    <div class="lst"><div class="li">${ic("globe", 15)}中文维基百科 · 数学与自然科学子集<span class="muted small" style="margin-left:auto">2.1 GB · 已挂载</span><button class="ibtn" data-a="kb-zimrm">卸载</button></div></div>
    <div class="fld"><label>ZIM 文件路径</label><input class="inp" placeholder="/Users/chenyinuo/Downloads/xxx.zim"></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="kb-zimok">挂载</button></div>`),
  "kb-zimrm": () => confirmBox("卸载这个 ZIM 文件？", "只是不再检索它，文件本身不会删除。", "卸载", () => toast("已卸载")),
  "kb-zimok": () => { closeModal(); toast("正在读取 ZIM 索引…"); setTimeout(() => toast("挂载失败：找不到这个文件，请检查路径", false), 1200); },
  "kb-ima": (b) => { b.outerHTML = '<button class="btn sm dis" disabled><span class="spin" style="width:12px;height:12px"></span>等待授权</button>'; setTimeout(() => { const c = document.getElementById("kb-e-IMA"); if (!c) return; c.querySelector(".tag").outerHTML = '<span class="tag ok">已就绪</span>'; c.querySelector(".small").textContent = "已连接 · 账号 chen***@xinghe.edu · 3 个 ima 知识库可选"; c.querySelector(".btn").outerHTML = '<button class="btn sm ghost" data-a="kb-engcfg" data-n="IMA">设置</button>'; KB_ENGINES[2].items[0].st = "ok"; toast("IMA 已连接"); }, 1500); },
  "kb-ping": (b) => { b.innerHTML = '<span class="spin" style="width:12px;height:12px"></span>测试中'; setTimeout(() => { b.textContent = "测试连接"; toast("WeKnora 响应 2.8 秒，偏慢；如果持续超时请联系管理员", false); }, 1200); },
  "kb-engcfg": (b) => openModal(`<h3>${b.dataset.n} 设置</h3><p class="muted">这里改的是新建知识库时的默认值，已有知识库不受影响。</p>
    <div class="grid2"><div class="fld"><label>默认检索模式</label><select class="inp"><option>混合（推荐）</option><option>本地</option><option>全局</option><option>朴素</option></select></div><div class="fld"><label>默认索引模式</label><select class="inp"><option>标准</option><option>快速</option></select></div></div>
    <div class="fld"><label>存储位置</label><input class="inp" value="~/DeepTutor/rag/${b.dataset.n.toLowerCase()}" disabled></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="kb-engok">保存</button></div>`),
  "kb-engok": () => { closeModal(); toast("已保存"); },
});

window.addEventListener("DOMContentLoaded", () => { if (document.body.dataset.page === "kb") kbTick("waikan", 1); });
