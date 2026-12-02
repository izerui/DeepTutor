"use strict";
/* ===== 设置：按“个人 / 模型与服务 / 学习与对话 / 功能与集成 / 系统 / 已归档”分组；学习者只看到 9 个分区 ===== */
Object.assign(P, {
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.1-.9-1.5-.9-2.5 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15.5" cy="7.5" r="1.2"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/>',
  archive: '<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.4"/>',
  pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
  bulb: '<path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v1.5h5V16c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  term: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M7 10l3 2.5L7 15M12.5 15.5H17"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>',
  db: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8"/>',
  swap: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
  brain: '<path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5.2A3 3 0 0 0 7 17.5a2.5 2.5 0 0 0 5 .5V6a2 2 0 0 0-3-1.5zM15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5.2 3 3 0 0 1-3 4.8 2.5 2.5 0 0 1-5 .5"/>',
});

const ST = { view: "learner", sec: "general", q: "", theme: "snow", font: "标准" };
const ADMIN_ONLY = ["workspace", "migrate", "providers", "llm", "bgmodel", "embed", "search", "voice", "mmgen", "attach", "videolearn", "memory", "skills", "videoexp", "agents", "kb", "network", "status"];

/* [键, 名称, 分组, 图标, 搜索关键词] */
const ST_SECS = [
  ["general", "常规", "个人", "globe", "语言 时区 快捷键 回复语言"],
  ["workspace", "工作区", "个人", "folder", "目录 默认 学习空间"],
  ["migrate", "数据迁移", "个人", "swap", "导出 导入 备份 旧版本"],
  ["appearance", "外观", "个人", "palette", "字号 公式字体 紧凑"],
  ["usage", "用量统计", "个人", "chart", "tokens 额度 上限 AI 用量"],
  ["providers", "提供方", "模型与服务", "key", "API Key 密钥 OpenAI DeepSeek Ollama 连接"],
  ["llm", "语言模型", "模型与服务", "cpu", "默认模型 推理强度 测试"],
  ["bgmodel", "后台任务模型", "模型与服务", "layers", "标题 摘要 记忆整理"],
  ["embed", "嵌入模型", "模型与服务", "grid", "向量 索引 维度"],
  ["search", "搜索", "模型与服务", "search", "网页搜索 Tavily SearXNG"],
  ["voice", "语音", "模型与服务", "mic", "朗读 语音识别 TTS"],
  ["mmgen", "多模态生成", "模型与服务", "image", "图片 视频 生成"],
  ["starter", "起始建议", "学习与对话", "bulb", "建议 提示 主页"],
  ["attach", "附件", "学习与对话", "clip", "文件 大小 OCR 类型"],
  ["videolearn", "视频学习", "学习与对话", "video", "视频 字幕 转写"],
  ["profile", "学习档案", "学习与对话", "user", "目标 水平 偏好"],
  ["progress", "学习进度", "学习与对话", "target", "复习 间隔重复 掌握"],
  ["memory", "记忆", "学习与对话", "brain", "记住 长期记忆"],
  ["tools", "工具", "功能与集成", "tool", "搜索 代码 绘图 开关"],
  ["skills", "能力", "功能与集成", "sparkle", "技能 skill 安装"],
  ["videoexp", "视频讲解", "功能与集成", "play", "Manim 动画 讲解视频"],
  ["agents", "本机智能体", "功能与集成", "term", "Claude Code Codex Gemini CLI"],
  ["kb", "知识库", "功能与集成", "book", "分块 检索 重排 索引"],
  ["network", "网络", "系统", "globe", "代理 超时 局域网 多用户"],
  ["status", "运行状态", "系统", "pulse", "健康 服务 延迟"],
  ["about", "关于", "系统", "info", "版本 更新 许可"],
  ["archived", "已归档的聊天", "已归档", "archive", "归档 恢复 删除"],
];
const ST_GROUPS = ["个人", "模型与服务", "学习与对话", "功能与集成", "系统", "已归档"];

/* ---------- 小部件 ---------- */
const stRow = (t, d, ctl) => `<div class="st-row"><div class="st-rl"><div class="st-rt">${t}</div>${d ? `<div class="st-rd">${d}</div>` : ""}</div><div class="st-rc">${ctl}</div></div>`;
const stCard = (h, body, extra = "") => `<div class="card st-card">${h ? `<div class="st-ch"><h3>${h}</h3>${extra}</div>` : ""}${body}</div>`;
const stTg = (on, label, dis) => `<button class="st-tg${on ? " on" : ""}" data-a="st-tg" data-m="${label}" aria-pressed="${on ? "true" : "false"}"${dis ? " disabled" : ""}><i></i></button>`;
const stSel = (opts, cur, w = 240) => `<select class="inp st-sel" style="width:${w}px">${opts.map((o) => `<option${o === cur ? " selected" : ""}>${o}</option>`).join("")}</select>`;
const stTest = (r, okMsg, failMsg, lab = "测试连接") => `<button class="btn sm ghost" data-a="st-test" data-r="${r}" data-ok="${okMsg || "连接成功"}" data-fail="${failMsg || "连接失败"}">${ic("refresh", 14)}${lab}</button><span class="st-res"></span>`;
const stHead = (t, d, extra = "") => `<div class="ph"><div><h1>${t}</h1>${d ? `<div class="muted">${d}</div>` : ""}</div>${extra ? `<div class="row" style="margin-left:auto">${extra}</div>` : ""}</div>`;
const stAdminNote = () => `<div class="st-note">${ic("shield", 15)}<span>仅管理员可见。这里的设置对本机所有账号生效。</span></div>`;

const ST_LANGS = ["简体中文", "繁體中文", "English", "日本語", "한국어", "Español", "Français", "Deutsch", "Русский", "Português", "Italiano", "العربية", "Tiếng Việt"];
const ST_THEMES = [
  { k: "snow", n: "浅色 Snow", d: "暖灰白底，默认", bg: "#F7F6F2", card: "#FFFFFF", ink: "#1B1B1A", sub: "#B9B4A8", btn: "#1C1C1C" },
  { k: "cream", n: "奶油 Cream", d: "米黄纸感，长时间阅读", bg: "#F1E9DA", card: "#FBF6EC", ink: "#2E2619", sub: "#C9B99A", btn: "#3A2F1E" },
  { k: "dark", n: "深色 Dark", d: "夜间学习，降低眩光", bg: "#1D1C1A", card: "#2A2926", ink: "#ECE8DF", sub: "#5E5A52", btn: "#ECE8DF" },
  { k: "glass", n: "Glass", d: "半透明卡片，柔和渐变", bg: "linear-gradient(135deg,#D9E2EA,#EAE3EF)", card: "rgba(255,255,255,.62)", ink: "#1E2128", sub: "#AEB4C0", btn: "#1E2128" },
];

const ST_DATA = {
  providers: [
    { n: "DeepSeek", t: "OpenAI 兼容", url: "https://api.deepseek.com/v1", key: "sk-••••••••3f9a", st: "ok", r: "ok" },
    { n: "通义千问", t: "OpenAI 兼容", url: "https://dashscope.aliyuncs.com/compatible-mode/v1", key: "sk-••••••••c21e", st: "ok", r: "ok" },
    { n: "Anthropic", t: "Anthropic", url: "https://api.anthropic.com", key: "sk-ant-••••••••7d0b", st: "ok", r: "ok" },
    { n: "Ollama（本机）", t: "Ollama", url: "http://localhost:11434", key: "无需密钥", st: "bad", r: "fail" },
    { n: "OpenAI", t: "OpenAI", url: "https://api.openai.com/v1", key: "", st: "none", r: "fail" },
  ],
  models: [
    { n: "deepseek-chat", p: "DeepSeek", ctx: "64K", use: ["聊天", "出题"], eff: "—" },
    { n: "deepseek-reasoner", p: "DeepSeek", ctx: "64K", use: ["解题", "研究"], eff: "中" },
    { n: "qwen-plus", p: "通义千问", ctx: "128K", use: ["阅读", "书籍"], eff: "—" },
    { n: "claude-sonnet", p: "Anthropic", ctx: "200K", use: ["可视化", "研究"], eff: "高" },
    { n: "qwen2.5:14b", p: "Ollama（本机）", ctx: "32K", use: ["离线备用"], eff: "—", off: true },
  ],
  defModel: "deepseek-chat",
  archived: [
    { k: "calc", t: "第 2 章极限题型总结", s: "高等数学", at: "11-24 归档" },
    { k: "eng", t: "考研英语作文模板讨论", s: "考研英语", at: "11-20 归档" },
    { k: "linear", t: "矩阵秩的几种求法", s: "线性代数", at: "11-12 归档" },
    { k: "partner", t: "国庆假期复习安排", s: "没有科目", at: "10-08 归档" },
  ],
  memories: ["目标院校是 985 工科，考数学一和英语一", "更喜欢先看例题再看定理", "晚上 9 点后学习效率最高", "洛必达法则的适用条件容易忘", "不喜欢太长的段落，希望分点讲"],
  starters: ["帮我复习今天到期的题", "用一道例题讲讲隐函数求导", "这篇英语阅读的长难句怎么拆", "按考纲给我排一周复习计划"],
  agents: [
    ["Claude Code", "ok", "/usr/local/bin/claude", true], ["Codex", "ok", "/opt/homebrew/bin/codex", true], ["Gemini CLI", "login", "/opt/homebrew/bin/gemini", false],
    ["Qwen Code", "ok", "~/.npm-global/bin/qwen", false], ["Cursor Agent", "none", "", false], ["OpenCode", "ok", "/opt/homebrew/bin/opencode", false],
    ["Kimi CLI", "none", "", false], ["Aider", "ok", "~/.local/bin/aider", false], ["GitHub Copilot CLI", "login", "/opt/homebrew/bin/copilot", false],
    ["Goose", "none", "", false], ["Cline", "none", "", false],
  ],
};

/* ---------- 各分区内容 ---------- */
const ST_RENDER = {
  general: () => stHead("常规", "界面语言、时区和基本操作习惯。改动自动保存。") +
    stCard("语言与地区",
      stRow("界面语言", "共 13 种语言，切换后立即生效", stSel(ST_LANGS, "简体中文")) +
      stRow("导师回复语言", "默认跟随界面语言；学英语时可以单独设成 English", stSel(["跟随界面语言", ...ST_LANGS], "跟随界面语言")) +
      stRow("时区", "影响到期复习、日历提醒和用量统计的每日重置时间", stSel(["跟随系统（Asia/Shanghai，UTC+8）", "Asia/Hong_Kong（UTC+8）", "Asia/Tokyo（UTC+9）", "Europe/London（UTC+0）", "America/New_York（UTC−5）"], "跟随系统（Asia/Shanghai，UTC+8）", 300)) +
      stRow("日期格式", "", stSel(["2026-12-01", "2026/12/01", "12月1日"], "2026-12-01"))) +
    stCard("输入与通知",
      stRow("发送消息", "", `<div class="seg"><button class="on" data-a="st-seg">Enter 发送</button><button data-a="st-seg">⌘ Enter 发送</button></div>`) +
      stRow("学习提醒", "到期复习和日历事件在浏览器里提醒", stTg(true, "学习提醒")) +
      stRow("回答完成提示音", "长任务（研究、出书）完成时响一声", stTg(false, "回答完成提示音"))),

  workspace: () => stHead("工作区", "每个工作区是磁盘上的一个目录，存放该空间的科目、资料和对话。", `<button class="btn" data-a="st-wsnew">${ic("plus", 15)}新建工作区</button>`) + stAdminNote() +
    stCard("", `<table class="tb"><thead><tr><th>名称</th><th>目录</th><th>大小</th><th>状态</th><th></th></tr></thead><tbody>
      ${[["考研 2027", "~/DeepTutor/workspaces/kaoyan-2027", "1.8 GB", "ok", true], ["高一下学期", "~/DeepTutor/workspaces/g1-spring", "420 MB", "ok", false], ["英语兴趣班", "/Volumes/学习盘/english-club", "—", "bad", false]].map((w, i) => `<tr><td style="font-weight:600">${w[0]}${w[4] ? ' <span class="tag dark">默认</span>' : ""}</td><td class="muted st-mono">${w[2] === "—" ? w[1] : w[1]}</td><td class="muted">${w[2]}</td>
        <td id="st-ws-${i}">${w[3] === "ok" ? '<span class="tag ok">可用</span>' : '<span class="tag bad">目录不可用</span>'}</td>
        <td style="text-align:right;white-space:nowrap">${w[3] === "bad" ? `<button class="btn sm ghost" data-a="st-wsretry" data-i="${i}">重试</button> ` : ""}${w[4] ? "" : `<button class="btn sm ghost" data-a="toast" data-m="已设为默认工作区">设为默认</button> <button class="btn sm danger" data-a="st-wsdel" data-n="${w[0]}">删除</button>`}</td></tr>`).join("")}
      </tbody></table>`) +
    `<div class="st-help">${ic("warn", 15)}<span>“英语兴趣班”所在的移动硬盘没有挂载。书籍和知识库的回填会延后，注册信息保留，插上硬盘后点“重试”即可恢复。</span></div>`,

  migrate: () => stHead("数据迁移", "导出整台机器的数据做备份，或从旧版本、另一台机器迁过来。") + stAdminNote() +
    stCard("导出", stRow("导出全部数据", "包含所有账号、工作区、知识库索引和设置；API 密钥会单独加密", `<div id="st-exp"><button class="btn sm" data-a="st-export">${ic("download", 14)}开始导出</button></div>`)) +
    stCard("导入", `<div class="st-drop" data-a="st-import">${ic("upload", 22)}<div>把导出的 .dtbackup 文件拖到这里，或点击选择</div><div class="muted small">导入会合并到现有数据，同名工作区会询问是否覆盖</div></div>`) +
    stCard("从旧版本迁移", stRow("检测到 v1.6.x 的数据目录", "~/.deeptutor（3 个工作区，2,140 条对话）", `<div id="st-mig"><button class="btn sm ghost" data-a="st-migrate">开始迁移</button></div>`)),

  appearance: () => stHead("外观", "字号和密度只影响你自己的账号。界面统一使用暖纸色主题，不提供主题切换。") +
    stCard("文字",
      stRow("字号", "影响对话、阅读和笔记正文", `<div class="seg">${["小", "标准", "大", "特大"].map((f) => `<button class="${f === ST.font ? "on" : ""}" data-a="st-font" data-f="${f}">${f}</button>`).join("")}</div>`) +
      `<div class="st-preview" id="st-fprev" style="font-size:${{ 小: 13, 标准: 15, 大: 17, 特大: 19 }[ST.font]}px"><b>预览</b>　隐函数 F(x, y) = 0 两边对 x 求导时，要把 y 看成 x 的函数，所以 y² 的导数是 2y·y′。</div>` +
      stRow("公式字体", "", stSel(["跟随正文", "Latin Modern（教材风格）"], "跟随正文")) +
      stRow("紧凑模式", "减小列表和消息间距，一屏显示更多内容", stTg(false, "紧凑模式"))),

  usage: () => {
    const days = [22, 41, 35, 0, 58, 47, 63, 29, 44, 71, 52, 36, 60, 38];
    const lab = ["11-18", "11-19", "11-20", "11-21", "11-22", "11-23", "11-24", "11-25", "11-26", "11-27", "11-28", "11-29", "11-30", "今天"];
    return stHead("用量统计", "按每天的 AI 用量上限计算，每天 0 点（Asia/Shanghai）重置。") +
      `<div class="grid2" style="grid-template-columns:1.3fr 1fr 1fr;margin-bottom:16px">
        <div class="stat"><div class="row" style="justify-content:space-between"><span class="muted small">今天 AI 用量</span><span class="muted small">上限 200,000 tokens</span></div><div class="n">38%</div><div class="st-bar"><i style="width:38%"></i></div><div class="muted small" style="margin-top:6px">已用 76,420 tokens，还能用约 123,500</div></div>
        <div class="stat"><div class="muted small">近 14 天日均</div><div class="n">42%</div><div class="muted small">最高 71%（11-27）</div></div>
        <div class="stat"><div class="muted small">本月累计</div><div class="n">1.21M</div><div class="muted small">tokens · 约 2,340 次请求</div></div></div>` +
      stCard("近 14 天", `<div class="st-chart">${days.map((v, i) => `<div class="st-col"><span class="st-cv">${v}%</span><i style="height:${Math.max(v * 1.7, 3)}px" class="${i === 13 ? "now" : ""}"></i><span class="st-cl">${lab[i]}</span></div>`).join("")}<div class="st-cap" style="bottom:${100 * 1.7 + 26}px"><span>上限 100%</span></div></div>`) +
      stCard("今天用在哪儿", `<table class="tb"><thead><tr><th>功能</th><th>请求</th><th>tokens</th><th style="width:220px">占比</th></tr></thead><tbody>${[["聊天", 41, "32,100", 42], ["练习（出题、判分）", 26, "18,300", 24], ["沉浸阅读", 12, "14,500", 19], ["精通之路", 8, "8,020", 10], ["后台任务（标题、记忆）", 19, "3,500", 5]].map((r) => `<tr><td>${r[0]}</td><td class="muted">${r[1]}</td><td>${r[2]}</td><td><div class="row"><div class="prog" style="width:140px"><i style="width:${r[3]}%"></i></div><span class="muted small">${r[3]}%</span></div></td></tr>`).join("")}</tbody></table>`);
  },

  providers: () => stHead("提供方", "模型从哪里来。密钥只保存在本机，加密存储。", `<button class="btn" data-a="st-addprov">${ic("plus", 15)}添加提供方</button>`) + stAdminNote() +
    ST_DATA.providers.map((p, i) => `<div class="card st-prov"><div class="st-pi">${ic(p.t === "Ollama" ? "term" : "key", 18)}</div>
      <div style="flex:1;min-width:0"><div class="row" style="gap:8px"><b style="font-size:15px">${p.n}</b><span class="tag line">${p.t}</span>${p.st === "ok" ? '<span class="tag ok">已连接</span>' : p.st === "bad" ? '<span class="tag bad">连接失败</span>' : '<span class="tag">未配置</span>'}</div>
      <div class="muted small st-mono" style="margin-top:4px">${p.url}　·　${p.key || "未填写 API Key"}</div>${p.st === "bad" ? '<div class="small" style="color:var(--bad);margin-top:4px">上次测试：连接被拒绝（localhost:11434），请确认 Ollama 已启动</div>' : ""}</div>
      <div class="row">${p.key ? stTest(p.r, `${p.n} 连接成功，延迟 ${180 + i * 70} ms`, p.st === "none" ? "未填写 API Key" : "连接被拒绝：localhost:11434") : `<button class="btn sm" data-a="st-addprov" data-n="${p.n}">填写密钥</button>`}<button class="ibtn" data-a="st-addprov" data-n="${p.n}">${ic("edit", 15)}</button></div></div>`).join(""),

  llm: () => stHead("语言模型", "学习者在聊天里能选的模型。默认模型用于新对话。", `<button class="btn ghost" data-a="st-addmodel">${ic("plus", 15)}添加模型</button>`) + stAdminNote() +
    stCard("", `<table class="tb"><thead><tr><th>默认</th><th>模型</th><th>提供方</th><th>上下文</th><th>适合</th><th>推理强度</th><th>启用</th><th></th></tr></thead><tbody>
      ${ST_DATA.models.map((m) => `<tr${m.off ? ' class="st-dim"' : ""}><td><button class="st-rad${m.n === ST_DATA.defModel ? " on" : ""}" data-a="st-defmodel" data-n="${m.n}" ${m.off ? "disabled" : ""} aria-label="设为默认"></button></td><td class="st-mono" style="font-weight:600">${m.n}</td><td class="muted">${m.p}</td><td class="muted">${m.ctx}</td>
        <td style="white-space:nowrap">${m.use.map((u) => `<span class="tag line">${u}</span>`).join(" ")}</td><td>${m.eff === "—" ? '<span class="muted">不支持</span>' : stSel(["低", "中", "高"], m.eff, 76)}</td><td>${stTg(!m.off, m.n)}</td>
        <td style="text-align:right;white-space:nowrap">${stTest(m.off ? "fail" : "ok", `${m.n} 可用，首字 0.${4 + m.ctx.length} 秒`, "Ollama 未启动，模型不可用", "测试")}</td></tr>`).join("")}
    </tbody></table>`) +
    `<div class="st-help">${ic("info", 15)}<span>停用的模型不会出现在聊天的模型下拉里。学习者能用哪些模型，也可以在“管理 › 模型和设置”里调整。</span></div>`,

  bgmodel: () => stHead("后台任务模型", "不在对话里、学习者看不到的小任务用这个模型，选便宜快的即可。") + stAdminNote() +
    stCard("", stRow("跟随默认语言模型", "关闭后可以单独指定", stTg(false, "跟随默认语言模型")) +
      stRow("模型", "", stSel(ST_DATA.models.filter((m) => !m.off).map((m) => m.n), "qwen-plus")) +
      stRow("用于", "", `<div class="chips" style="justify-content:flex-end;margin:0">${["对话标题", "会话摘要", "记忆整理", "知识库索引摘要", "错题归因"].map((c) => `<span class="tag ok">${ic("check", 12)}${c}</span>`).join("")}</div>`) +
      stRow("并发任务数", "同时跑的后台任务上限", `<input class="inp" style="width:90px" value="3">`) +
      stRow("", "", stTest("ok", "qwen-plus 可用，延迟 210 ms"))),

  embed: () => stHead("嵌入模型", "知识库建索引和检索时用的向量模型。") + stAdminNote() +
    stCard("", stRow("模型", "", stSel(["text-embedding-v3（通义千问）", "bge-m3（Ollama 本机）", "text-embedding-3-small（OpenAI）"], "text-embedding-v3（通义千问）", 300)) +
      stRow("向量维度", "", `<input class="inp" style="width:110px" value="1024">`) +
      stRow("批大小", "每次请求送多少段文本", `<input class="inp" style="width:110px" value="32">`) +
      stRow("", "", stTest("ok", "嵌入可用：1024 维，单批 0.6 秒"))) +
    `<div class="st-help warn">${ic("warn", 15)}<span>切换嵌入模型后，已有的 6 个知识库需要重建索引才能检索。</span><button class="btn sm ghost" style="margin-left:auto" data-a="st-reindex">重建全部索引</button></div>`,

  search: () => stHead("搜索", "导师和“研究”模式联网查资料时用的搜索服务。") + stAdminNote() +
    stCard("", stRow("搜索服务", "", stSel(["Tavily", "Bing 网页搜索", "SearXNG（自建）", "不启用联网搜索"], "Tavily")) +
      stRow("API Key", "", `<input class="inp st-mono" style="width:300px" value="tvly-••••••••••••92ab">`) +
      stRow("每次返回结果数", "", `<input class="inp" style="width:90px" value="8">`) +
      stRow("安全搜索", "过滤不适合学习场景的结果", stTg(true, "安全搜索")) +
      stRow("", "", stTest("ok", "搜索可用：返回 8 条结果，1.1 秒"))),

  voice: () => stHead("语音", "朗读回答、口语练习和语音输入。") + stAdminNote() +
    stCard("语音合成（朗读）", stRow("声音", "", stSel(["温和女声 · 普通话", "沉稳男声 · 普通话", "British English · Female", "American English · Male"], "温和女声 · 普通话")) +
      stRow("语速", "", `<div class="row"><input type="range" min="0.6" max="1.6" step="0.1" value="1" id="st-rate" style="width:180px"><span class="muted" id="st-ratev">1.0×</span></div>`) +
      stRow("", "", `<button class="btn sm ghost" data-a="st-play">${ic("volume", 14)}试听</button>`)) +
    stCard("语音识别（输入）", stRow("识别模型", "", stSel(["paraformer-v2（通义）", "whisper-large-v3（本机）"], "paraformer-v2（通义）")) +
      stRow("说完自动发送", "", stTg(false, "说完自动发送")) + stRow("", "", stTest("ok", "语音识别可用"))),

  mmgen: () => stHead("多模态生成", "可视化模式和书籍配图用到的图片、视频生成。") + stAdminNote() +
    stCard("", stRow("图片生成", "", stSel(["wanx2.1-t2i（通义万相）", "gpt-image-1（OpenAI）", "不启用"], "wanx2.1-t2i（通义万相）", 280)) +
      stRow("视频生成", "生成慢、费用高，默认关闭", stSel(["不启用", "wanx2.1-t2v（通义万相）"], "不启用", 280)) +
      stRow("每位学习者每天最多生成", "", `<div class="row"><input class="inp" style="width:90px" value="20"><span class="muted">张图片</span></div>`) +
      stRow("", "", stTest("ok", "图片生成可用：1 张 1024×1024，6.2 秒"))),

  starter: () => stHead("起始建议", "新对话空白页上的几条建议，点一下就发送。") +
    stCard("", stRow("根据学习档案自动生成", "按你的科目、到期复习和最近卡住的地方生成", stTg(true, "自动生成起始建议")) +
      stRow("显示条数", "", stSel(["3 条", "4 条", "6 条"], "4 条", 110))) +
    stCard("我自己的建议", `<div class="lst" id="st-starters" style="margin:0">${ST_DATA.starters.map((s, i) => `<div class="li">${ic("bulb", 15)}<span style="flex:1">${s}</span><button class="ibtn" data-a="st-mv" data-i="${i}" data-d="-1" aria-label="上移" ${i === 0 ? "disabled" : ""}>${ic("up", 14)}</button><button class="ibtn" data-a="st-delstarter" data-i="${i}" aria-label="删除">${ic("trash", 14)}</button></div>`).join("") || '<div class="li muted">还没有自己的建议</div>'}</div>
      <div class="row" style="margin-top:10px"><input class="inp" id="st-newst" placeholder="比如：抽 5 道线代选择题考考我"><button class="btn sm" data-a="st-addstarter">添加</button></div>`),

  attach: () => stHead("附件", "聊天、笔记和阅读里上传的文件。") + stAdminNote() +
    stCard("", stRow("允许的类型", "", `<div class="chips" style="justify-content:flex-end;margin:0">${["PDF", "Word", "PPT", "图片", "Markdown", "音频", "代码文件"].map((c, i) => `<button class="chip${i < 5 ? " st-chon" : ""}" data-a="st-chip">${c}</button>`).join("")}</div>`) +
      stRow("单个文件大小上限", "", `<div class="row"><input class="inp" style="width:90px" value="50"><span class="muted">MB</span></div>`) +
      stRow("图片自动识别文字（OCR）", "拍的题目照片会先转成文字和公式", stTg(true, "图片 OCR")) +
      stRow("附件保留时间", "超过时间的附件只保留文字提取结果", stSel(["永久", "180 天", "30 天"], "180 天", 120))),

  videolearn: () => stHead("视频学习", "把网课视频链接或本地视频变成可以提问的学习资料。") + stAdminNote() +
    stCard("", stRow("允许导入视频链接", "支持常见视频网站的公开视频", stTg(true, "视频链接导入")) +
      stRow("字幕转写模型", "视频没有字幕时自动转写", stSel(["paraformer-v2（通义）", "whisper-large-v3（本机）"], "paraformer-v2（通义）")) +
      stRow("单个视频最长", "", stSel(["60 分钟", "120 分钟", "180 分钟"], "120 分钟", 120)) +
      stRow("自动生成章节和随堂题", "", stTg(true, "自动生成章节和随堂题"))),

  profile: () => stHead("学习档案", "导师了解你的方式。导师在对话中会更新它，你随时可以改。") +
    (ST.view === "admin" ? `<div class="st-note">${ic("info", 15)}<span>学习档案仅学习者账号有。管理员在这里看到的是示意内容。</span></div>` : "") +
    stCard("基本情况", stRow("学习目标", "", `<input class="inp" style="width:340px" value="2027 考研，数学一 + 英语一，目标 120 / 75">`) +
      stRow("当前水平", "", `<input class="inp" style="width:340px" value="高数基础一般，线代刚开始，英语阅读较弱">`) +
      stRow("每天可用时间", "", stSel(["1 小时以内", "1–3 小时", "3–5 小时", "5 小时以上"], "3–5 小时", 160)) +
      stRow("讲解偏好", "", `<div class="seg"><button class="on" data-a="st-seg">先例题后定理</button><button data-a="st-seg">先定理后例题</button></div>`)) +
    stCard("导师记下的", `<div class="lst" style="margin:0">${[["容易卡住", "隐函数求导时忘记 y 是 x 的函数", "11-30"], ["已掌握", "两个重要极限、无穷小比较", "11-28"], ["习惯", "晚上 9 点后学习，喜欢分点讲", "11-21"]].map((r) => `<div class="li"><span class="tag line">${r[0]}</span><span style="flex:1">${r[1]}</span><span class="muted small">${r[2]}</span><button class="ibtn" data-a="st-rmli" aria-label="删除">${ic("x", 14)}</button></div>`).join("")}</div>`) +
    stCard("", stRow("允许导师自动更新档案", "关闭后导师只读不写", stTg(true, "允许导师更新档案")) +
      stRow("清空学习档案", "导师会重新从零了解你；学习记录和错题不受影响", `<button class="btn sm danger" data-a="st-clear" data-t="学习档案">清空</button>`)),

  progress: () => stHead("学习进度", "到期复习、掌握判定和进度显示。") +
    stCard("复习", stRow("每天复习提醒", "", `<input class="inp" type="time" style="width:120px" value="20:30">`) +
      stRow("目标记忆保持率", "越高复习越频繁；考研建议 90%", stSel(["85%", "90%", "95%"], "90%", 100)) +
      stRow("每天新题上限", "", `<input class="inp" style="width:90px" value="20">`) +
      stRow("错题连对几次算结案", "", stSel(["2 次", "3 次", "4 次"], "3 次", 100))) +
    stCard("显示", stRow("在主页显示各科掌握度", "", stTg(true, "显示掌握度")) +
      stRow("在顶栏显示到期题数", "", stTg(true, "显示到期题数"))) +
    stCard("重置", stRow("重置某一科的进度", "清空掌握度和复习计划，题目和错题保留", `<div class="row">${stSel(SUBJECTS.map((s) => s.n), "线性代数", 130)}<button class="btn sm danger" data-a="st-clear" data-t="线性代数的学习进度">重置</button></div>`)),

  memory: () => stHead("记忆", "导师跨对话记住的事。学习者可以在“学习空间 › 记忆”里查看自己的。") + stAdminNote() +
    stCard("", stRow("启用长期记忆", "", stTg(true, "长期记忆")) +
      stRow("自动整理", "每天用后台任务模型合并重复、删除过期的记忆", stTg(true, "自动整理记忆")) +
      stRow("单个账号最多保留", "", `<div class="row"><input class="inp" style="width:90px" value="200"><span class="muted">条</span></div>`)) +
    stCard("示例：陈一诺的记忆（5 条）", `<div class="lst" style="margin:0" id="st-mem">${ST_DATA.memories.map((m) => `<div class="li">${ic("brain", 15)}<span style="flex:1">${m}</span><button class="ibtn" data-a="st-rmli" aria-label="删除">${ic("trash", 14)}</button></div>`).join("")}</div>`, `<button class="btn sm danger" data-a="st-clear" data-t="所有账号的记忆">全部清空</button>`),

  tools: () => {
    const admin = ST.view === "admin";
    const tools = [["globe", "网页搜索", "联网查资料、给出处", true, false], ["brace", "代码执行", "在沙箱里跑 Python，验算和画图", true, false], ["book", "知识库检索", "从你上传的资料里找答案", true, false], ["file", "论文检索", "查学术论文摘要", false, false], ["chart", "可视化", "画函数图像、示意图、交互页面", true, false], ["play", "数学动画", "生成讲解动画（较慢）", false, true], ["flag", "出题", "按知识点出题并判分", true, false], ["image", "图片识题", "拍照识别题目和公式", true, false], ["term", "本机智能体", "调用 Claude Code、Codex 完成编程任务", false, true]];
    return stHead("工具", admin ? "开关对所有账号生效；关掉的工具学习者看到“已锁定”。" : "导师在对话里可以用的工具。锁定的工具需要管理员开通。") +
      stCard("", tools.map((t) => {
        const locked = !admin && t[4];
        return `<div class="st-row"><div class="st-ti">${ic(t[0], 17)}</div><div class="st-rl"><div class="st-rt">${t[1]}${locked ? ' <span class="tag">' + ic("lock", 12) + "已锁定</span>" : ""}</div><div class="st-rd">${locked ? "已锁定——请联系管理员开通" : t[2]}</div></div><div class="st-rc">${admin ? `<label class="ad-sw small"><input type="checkbox" ${t[4] ? "" : "checked"} data-a="st-open" data-m="${t[1]}"><span>对学习者开放</span></label>` : ""}${stTg(t[3] && !locked, t[1], locked)}</div></div>`;
      }).join(""));
  },

  skills: () => stHead("能力", "给导师装上额外的能力包（Skill），比如某本教材的讲法、某类题的解法。", `<button class="btn ghost" data-a="st-install">${ic("upload", 15)}上传能力包</button><button class="btn" data-a="go" data-p="market">从学习市场安装</button>`) + stAdminNote() +
    stCard("", ST_SKILLS().map((s) => `<div class="st-row"><div class="st-ti">${ic("sparkle", 17)}</div><div class="st-rl"><div class="st-rt">${s[0]} <span class="muted small">v${s[1]}</span></div><div class="st-rd">${s[2]} · 来自 ${s[3]}</div></div><div class="st-rc">${s[5] ? '<span class="tag warn">有更新</span><button class="btn sm ghost" data-a="st-upd">更新</button>' : ""}${stTg(s[4], s[0])}</div></div>`).join("")),

  videoexp: () => stHead("视频讲解", "导师用 Manim 生成带配音的讲解动画。") + stAdminNote() +
    stCard("运行环境", `<div class="lst" style="margin:0" id="st-envs">${[["Manim Community", "v0.18.1", "ok"], ["FFmpeg", "6.1", "ok"], ["LaTeX（公式渲染）", "未找到", "bad"]].map((e) => `<div class="li"><span class="chk ${e[2] === "ok" ? "ok" : "bad"}">${ic(e[2] === "ok" ? "check" : "x", 12, 2.4)}</span><span style="flex:1">${e[0]}</span><span class="muted st-mono">${e[1]}</span>${e[2] === "bad" ? '<button class="btn sm ghost" data-a="toast" data-m="已复制安装命令：brew install --cask mactex-no-gui">安装说明</button>' : ""}</div>`).join("")}</div><div style="margin-top:10px" id="st-envchk"><button class="btn sm ghost" data-a="st-envchk">${ic("refresh", 14)}重新检测</button></div>`) +
    stCard("生成", stRow("画质", "", `<div class="seg"><button data-a="st-seg">480p 快速</button><button class="on" data-a="st-seg">720p</button><button data-a="st-seg">1080p</button></div>`) +
      stRow("配音", "", stSel(["温和女声 · 普通话", "沉稳男声 · 普通话", "不配音，只出字幕"], "温和女声 · 普通话")) +
      stRow("同时渲染", "", `<div class="row"><input class="inp" style="width:80px" value="2"><span class="muted">个视频</span></div>`) +
      stRow("缓存目录", "", `<span class="muted st-mono">~/DeepTutor/cache/manim（2.3 GB）</span><button class="btn sm ghost" data-a="st-clear" data-t="视频讲解缓存">清理</button>`)),

  agents: () => stHead("本机智能体", "导师可以把编程类任务交给本机安装的命令行智能体。共支持 11 种。", `<div id="st-scan"><button class="btn ghost" data-a="st-scan">${ic("refresh", 15)}重新扫描</button></div>`) + stAdminNote() +
    stCard("", `<table class="tb"><thead><tr><th>智能体</th><th>状态</th><th>路径</th><th>允许导师调用</th></tr></thead><tbody>${ST_DATA.agents.map((a) => `<tr${a[1] === "none" ? ' class="st-dim"' : ""}><td style="font-weight:600">${a[0]}</td><td>${a[1] === "ok" ? '<span class="tag ok">已检测到</span>' : a[1] === "login" ? '<span class="tag warn">需要登录</span>' : '<span class="tag">未安装</span>'}</td><td class="muted st-mono">${a[2] || "—"}</td><td>${a[1] === "none" ? '<button class="btn sm ghost" data-a="toast" data-m="已打开安装说明">安装说明</button>' : a[1] === "login" ? `<button class="btn sm ghost" data-a="toast" data-m="请在终端运行 ${a[0].split(" ")[0].toLowerCase()} login">去登录</button>` : stTg(a[3], a[0])}</td></tr>`).join("")}</tbody></table>`) +
    `<div class="st-help">${ic("shield", 15)}<span>智能体只能在工作区目录里读写文件，每次执行命令前都会在对话里请你确认。</span></div>`,

  kb: () => stHead("知识库", "上传资料怎么切分、检索。改动对新建的索引生效。", `<button class="btn ghost" data-a="go" data-p="kb">打开知识库</button>`) + stAdminNote() +
    stCard("索引", stRow("索引摘要模型", "给每段资料写摘要，便于检索", stSel(["跟随后台任务模型（qwen-plus）", "deepseek-chat", "qwen2.5:14b（本机）"], "跟随后台任务模型（qwen-plus）", 300)) +
      stRow("分块大小", "", `<div class="row"><input class="inp" style="width:90px" value="800"><span class="muted">字</span></div>`) +
      stRow("分块重叠", "", `<div class="row"><input class="inp" style="width:90px" value="120"><span class="muted">字</span></div>`) +
      stRow("解析扫描版 PDF", "先 OCR 再切分，速度较慢", stTg(true, "解析扫描版 PDF"))) +
    stCard("检索", stRow("每次取回段落数", "", `<input class="inp" style="width:90px" value="6">`) +
      stRow("重排模型", "", stSel(["gte-rerank（通义）", "bge-reranker-v2（本机）", "不重排"], "gte-rerank（通义）")) +
      stRow("回答必须带出处", "", stTg(true, "回答必须带出处"))),

  network: () => stHead("网络", "代理、超时和访问方式。") + stAdminNote() +
    stCard("", stRow("HTTP 代理", "访问模型和搜索服务时使用", `<input class="inp st-mono" style="width:300px" placeholder="http://127.0.0.1:7890">`) +
      stRow("不走代理的地址", "", `<input class="inp st-mono" style="width:300px" value="localhost, 127.0.0.1, *.xinghe.edu">`) +
      stRow("请求超时", "", `<div class="row"><input class="inp" style="width:90px" value="120"><span class="muted">秒</span></div>`) +
      stRow("允许局域网访问", "同一网络的手机和平板可以打开 http://192.168.1.23:3782", stTg(true, "允许局域网访问")) +
      stRow("多用户模式", "关闭后变为单人本机使用，不需要登录", stTg(true, "多用户模式")) +
      stRow("", "", stTest("ok", "网络正常：模型提供方 4/5 可达"))),

  status: () => stHead("运行状态", "各项服务是否正常。每 30 秒自动刷新。", `<div id="st-ref"><button class="btn ghost" data-a="st-refresh">${ic("refresh", 15)}立即刷新</button></div>`) + stAdminNote() +
    `<div class="grid2" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px">${[["6 / 8", "服务正常"], ["1", "降级"], ["1", "离线"], ["14 天 6 小时", "已连续运行"]].map((s) => `<div class="stat"><div class="n">${s[0]}</div><div class="muted small">${s[1]}</div></div>`).join("")}</div>` +
    stCard("", `<table class="tb" id="st-health"><thead><tr><th>服务</th><th>状态</th><th>延迟</th><th>说明</th></tr></thead><tbody>${[["后端 API", "ok", "12 ms", "v1.7.3 · 端口 8001"], ["数据库", "ok", "3 ms", "SQLite · 412 MB"], ["向量库", "ok", "18 ms", "6 个知识库，8.4 万段"], ["后台任务队列", "warn", "—", "积压 14 个任务（知识库回填延后）"], ["嵌入服务", "ok", "540 ms", "text-embedding-v3"], ["语言模型提供方", "ok", "320 ms", "4 / 5 可用"], ["搜索", "ok", "1.1 s", "Tavily"], ["Manim 渲染器", "bad", "—", "缺少 LaTeX，公式无法渲染"]].map((r) => `<tr><td style="font-weight:600">${r[0]}</td><td>${r[1] === "ok" ? '<span class="tag ok">正常</span>' : r[1] === "warn" ? '<span class="tag warn">降级</span>' : '<span class="tag bad">离线</span>'}</td><td class="muted">${r[2]}</td><td class="muted">${r[3]}</td></tr>`).join("")}</tbody></table>`),

  about: () => stHead("关于") +
    `<div class="card st-about">${av("tutor", 64)}<div style="flex:1"><div class="serif" style="font-size:26px">DeepTutor</div><div class="muted">版本 v1.7.3 · 2026-11-28 构建 · Apache-2.0</div></div><div id="st-upd" class="row"><button class="btn" data-a="st-check">检查更新</button></div></div>` +
    stCard("", stRow("自动检查更新", "每天启动时检查一次", stTg(true, "自动检查更新")) +
      stRow("更新日志", "v1.7.3：港大块式笔记本、Anki 导出和日历；导入题目的课程归属修复", `<button class="btn sm ghost" data-a="st-log">查看</button>`) +
      stRow("开源许可", "", `<button class="btn sm ghost" data-a="toast" data-m="原型：打开第三方许可列表">查看</button>`) +
      stRow("反馈问题", "附带运行状态和最近日志（不含对话内容）", `<button class="btn sm ghost" data-a="st-feedback">反馈</button>`)),

  archived: () => {
    const list = ST_DATA.archived;
    return stHead("已归档的聊天", "归档的对话不出现在会话列表里，可以恢复。", list.length ? `<button class="btn ghost" data-a="st-delall">全部删除</button>` : "") +
      (list.length ? `<div style="position:relative;width:320px;margin-bottom:14px"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" style="padding-left:36px" placeholder="搜索已归档的聊天" id="st-arq"></div>` +
      stCard("", `<div id="st-arlist">${list.map((a, i) => `<div class="st-row st-ar" data-t="${a.t}">${av(a.k, 34)}<div class="st-rl"><div class="st-rt">${a.t}</div><div class="st-rd">${a.s} · ${a.at}</div></div><div class="st-rc"><button class="btn sm ghost" data-a="st-restore" data-i="${i}">恢复</button><button class="btn sm danger" data-a="st-delar" data-i="${i}">删除</button></div></div>`).join("")}</div>`)
      : `<div class="card st-empty">${ic("archive", 30)}<div style="font-weight:600;margin-top:10px">没有已归档的聊天</div><div class="muted">在会话菜单里选“归档”，对话会收到这里。</div><button class="btn ghost sm" style="margin-top:14px" data-a="go" data-p="chat">去聊天</button></div>`);
  },
};
function ST_SKILLS() {
  return [["考研数学解题套路", "2.1.0", "按题型给出标准解题步骤", "学习市场 · 数学教研组", true, false], ["英语长难句拆解", "1.4.2", "主干、从句、插入语逐层拆", "学习市场 · 外语组 刘老师", true, true], ["错题归因", "1.0.3", "判断是概念、计算还是审题错误", "内置", true, false], ["Anki 卡片导出", "0.9.0", "把错题和笔记导出为 Anki 卡组", "内置", false, false], ["论文精读", "1.2.0", "按“问题—方法—结论”读论文", "上传的能力包", false, false]];
}

/* ---------- 页面 ---------- */
function stVisible() {
  return ST_SECS.filter((s) => ST.view === "admin" || !ADMIN_ONLY.includes(s[0]));
}

PAGES.settings = {
  render(el) {
    if (!document.getElementById("st-style")) {
      const st = document.createElement("style");
      st.id = "st-style";
      st.textContent = ST_CSS;
      document.head.appendChild(st);
    }
    if (!stVisible().some((s) => s[0] === ST.sec)) ST.sec = "general";
    el.innerHTML = `${topnav("", { admin: ST.view === "admin" })}
    <div class="st-proto"><span>原型开关（不属于产品）</span><div class="seg"><button class="${ST.view === "learner" ? "on" : ""}" data-a="st-view" data-v="learner">以学习者查看</button><button class="${ST.view === "admin" ? "on" : ""}" data-a="st-view" data-v="admin">以管理员查看</button></div><span class="muted">${ST.view === "admin" ? "管理员看到全部 27 个分区" : "学习者只看到 9 个分区"}</span></div>
    <div class="bwrap">
      <aside class="side st-side">
        <div class="st-sh"><span class="serif" style="font-size:22px">设置</span></div>
        <div style="position:relative;margin:0 4px 8px"><span class="hm-sic" style="top:9px">${ic("search", 15)}</span><input class="inp" id="st-q" style="height:34px;padding-left:34px" placeholder="搜索设置" value="${ST.q}"></div>
        <div id="st-nav"></div>
      </aside>
      <main class="main st-main" id="st-main"></main>
    </div>`;
    document.getElementById("st-q").addEventListener("input", (e) => { ST.q = e.target.value.trim(); this.nav(); });
    this.nav();
    this.main();
  },
  nav() {
    const q = ST.q.toLowerCase();
    const vis = stVisible().filter((s) => !q || (s[1] + s[4]).toLowerCase().includes(q));
    const box = document.getElementById("st-nav");
    box.innerHTML = vis.length ? ST_GROUPS.map((g) => {
      const items = vis.filter((s) => s[2] === g);
      if (!items.length) return "";
      return `<div class="g">${g}</div>${items.map((s) => `<button class="${s[0] === ST.sec ? "on" : ""}" data-a="st-sec" data-k="${s[0]}">${ic(s[3], 16)}<span style="flex:1">${s[1]}</span>${ST.view === "admin" && ADMIN_ONLY.includes(s[0]) ? `<span class="st-adm" title="仅管理员">${ic("shield", 13)}</span>` : ""}</button>`).join("")}`;
    }).join("") : `<div class="st-none">没有匹配“${ST.q}”的设置</div>`;
  },
  main() {
    const box = document.getElementById("st-main");
    box.innerHTML = `<div class="st-wrap rise">${ST_RENDER[ST.sec]()}</div>`;
    box.scrollTop = 0;
    const r = document.getElementById("st-rate");
    if (r) r.addEventListener("input", () => { document.getElementById("st-ratev").textContent = Number(r.value).toFixed(1) + "×"; });
    const aq = document.getElementById("st-arq");
    if (aq) aq.addEventListener("input", () => document.querySelectorAll(".st-ar").forEach((x) => { x.style.display = x.dataset.t.includes(aq.value.trim()) ? "" : "none"; }));
  },
};

document.addEventListener("change", (e) => {
  if (e.target.closest("#st-main") && e.target.matches("select, input:not([type=checkbox]):not(#st-newst):not(#st-arq)")) toast("已保存");
});

function stBusy(b, label, ms, done) {
  const host = b.parentElement;
  const keep = b.outerHTML;
  b.outerHTML = `<span class="st-busy"><span class="spin"></span>${label}</span>`;
  setTimeout(() => done(host, keep), ms);
}

Object.assign(HANDLERS, {
  "st-view": (b) => { ST.view = b.dataset.v; PAGES.settings.render(document.getElementById("pg-settings")); toast(ST.view === "admin" ? "已切换为管理员视角" : "已切换为学习者视角"); },
  "st-sec": (b) => { ST.sec = b.dataset.k; PAGES.settings.nav(); PAGES.settings.main(); },
  "st-tg": (b) => {
    if (b.disabled) return;
    const on = !b.classList.contains("on");
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    toast(`${b.dataset.m}：已${on ? "开启" : "关闭"}`);
  },
  "st-open": (b) => toast(`${b.dataset.m}：${b.checked ? "已对学习者开放" : "学习者看到“已锁定”"}`),
  "st-seg": (b) => { b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); toast("已保存"); },
  "st-chip": (b) => { b.classList.toggle("st-chon"); toast("已保存"); },
  "st-test": (b) => {
    const host = b.parentElement;
    const res = host.querySelector(".st-res");
    res.innerHTML = '<span class="st-busy"><span class="spin"></span>测试中…</span>';
    b.disabled = true;
    setTimeout(() => {
      b.disabled = false;
      const ok = b.dataset.r === "ok";
      res.innerHTML = `<span class="tag ${ok ? "ok" : "bad"}">${ic(ok ? "check" : "warn", 12)}${ok ? "成功" : "失败"}</span>`;
      toast(ok ? b.dataset.ok : b.dataset.fail, ok);
    }, 1200);
  },
  "st-theme": (b) => { ST.theme = b.dataset.k; PAGES.settings.main(); toast(`已切换到 ${ST_THEMES.find((t) => t.k === ST.theme).n}（原型只预览色块）`); },
  "st-font": (b) => {
    ST.font = b.dataset.f;
    b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    document.getElementById("st-fprev").style.fontSize = { 小: 13, 标准: 15, 大: 17, 特大: 19 }[ST.font] + "px";
  },
  "st-defmodel": (b) => { ST_DATA.defModel = b.dataset.n; PAGES.settings.main(); toast(`默认模型改为 ${b.dataset.n}，新对话生效`); },
  "st-addprov": (b) => openModal(`<h3>${b.dataset.n ? "编辑 " + b.dataset.n : "添加提供方"}</h3><p class="muted">支持 OpenAI 兼容接口、Anthropic、Ollama 等。</p>
    <div class="fld"><label>类型</label><select class="inp"><option>OpenAI 兼容</option><option>Anthropic</option><option>Ollama</option><option>Azure OpenAI</option></select></div>
    <div class="fld"><label>名称 <b>*</b></label><input class="inp" value="${b.dataset.n || ""}" placeholder="比如：学校网关"></div>
    <div class="fld"><label>Base URL <b>*</b></label><input class="inp st-mono" placeholder="https://"></div>
    <div class="fld"><label>API Key</label><input class="inp st-mono" type="password" placeholder="sk-…"></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="st-provok">保存并测试</button></div>`),
  "st-provok": () => { closeModal(); toast("已保存，连接成功"); },
  "st-addmodel": () => openModal(`<h3>添加模型</h3><div class="fld"><label>提供方</label><select class="inp">${ST_DATA.providers.map((p) => `<option>${p.n}</option>`).join("")}</select></div><div class="fld"><label>模型名 <b>*</b></label><input class="inp st-mono" placeholder="比如 qwen-max"></div><div class="fld"><label>显示名</label><input class="inp" placeholder="学习者在下拉里看到的名字"></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="st-provok">添加</button></div>`),
  "st-reindex": () => confirmBox("重建全部索引？", "6 个知识库会用新的嵌入模型重新建索引，预计 25 分钟。期间检索结果可能不完整。", "开始重建", () => toast("已加入后台任务队列"), false),
  "st-play": (b) => stBusy(b, "正在朗读：隐函数两边对 x 求导…", 1800, (h, k) => { h.innerHTML = k; }),
  "st-wsnew": () => openModal(`<h3>新建工作区</h3><div class="fld"><label>名称 <b>*</b></label><input class="inp" placeholder="比如：考研复试"></div><div class="fld"><label>目录</label><input class="inp st-mono" value="~/DeepTutor/workspaces/"></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="st-provok">创建</button></div>`),
  "st-wsretry": (b) => { const td = document.getElementById("st-ws-" + b.dataset.i); td.innerHTML = '<span class="st-busy"><span class="spin"></span>检查中…</span>'; setTimeout(() => { td.innerHTML = '<span class="tag bad">目录不可用</span>'; toast("仍然找不到 /Volumes/学习盘，请先挂载硬盘", false); }, 1200); },
  "st-wsdel": (b) => confirmBox(`删除工作区“${b.dataset.n}”？`, "工作区里的科目、资料、对话和知识库会一并删除，不能恢复。磁盘目录保留。", "删除", () => toast(`已删除“${b.dataset.n}”`)),
  "st-export": (b) => {
    const box = document.getElementById("st-exp");
    box.innerHTML = '<div class="row"><div class="prog"><i style="width:0%" id="st-expp"></i></div><span class="muted small" id="st-expt">打包中 0%</span></div>';
    let p = 0;
    const t = setInterval(() => {
      p += 20;
      document.getElementById("st-expp").style.width = p + "%";
      document.getElementById("st-expt").textContent = "打包中 " + p + "%";
      if (p >= 100) { clearInterval(t); box.innerHTML = `<button class="btn sm ok" data-a="toast" data-m="已下载 deeptutor-2026-12-01.dtbackup（2.3 GB）">${ic("download", 14)}下载备份（2.3 GB）</button>`; toast("导出完成"); }
    }, 350);
  },
  "st-import": () => toast("原型：打开文件选择器"),
  "st-migrate": () => {
    const box = document.getElementById("st-mig");
    box.innerHTML = '<span class="st-busy"><span class="spin"></span>迁移对话 1,204 / 2,140…</span>';
    setTimeout(() => { box.innerHTML = `<span class="tag ok">${ic("check", 12)}已迁移 3 个工作区</span>`; toast("迁移完成，旧目录保留未删除"); }, 1800);
  },
  "st-mv": (b) => { const i = +b.dataset.i; const a = ST_DATA.starters; [a[i - 1], a[i]] = [a[i], a[i - 1]]; PAGES.settings.main(); },
  "st-delstarter": (b) => { ST_DATA.starters.splice(+b.dataset.i, 1); PAGES.settings.main(); toast("已删除"); },
  "st-addstarter": () => {
    const v = document.getElementById("st-newst").value.trim();
    if (!v) { toast("先写一句建议", false); return; }
    ST_DATA.starters.push(v); PAGES.settings.main(); toast("已添加");
  },
  "st-rmli": (b) => { b.closest(".li").remove(); toast("已删除"); },
  "st-clear": (b) => confirmBox(`清空${b.dataset.t}？`, "这个操作不能撤销。", "清空", () => toast(`已清空${b.dataset.t}`)),
  "st-install": () => openModal(`<h3>上传能力包</h3><p class="muted">能力包是一个包含 SKILL.md 的 zip 文件。</p><div class="st-drop" data-a="toast" data-m="原型：打开文件选择器">${ic("upload", 22)}<div>拖 zip 到这里</div></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="st-provok">安装</button></div>`),
  "st-upd": (b) => stBusy(b, "更新中…", 1200, (h) => { h.querySelector(".tag.warn")?.remove(); h.querySelector(".st-busy")?.remove(); toast("已更新到 v1.5.0"); }),
  "st-envchk": (b) => stBusy(b, "检测中…", 1300, (h, k) => { h.innerHTML = k; toast("LaTeX 仍未找到，公式会显示为纯文本", false); }),
  "st-scan": (b) => stBusy(b, "扫描中…", 1400, (h, k) => { h.innerHTML = k; toast("扫描完成：检测到 7 个，其中 2 个需要登录"); }),
  "st-refresh": (b) => stBusy(b, "刷新中…", 1100, (h, k) => { h.innerHTML = k; toast("已刷新，状态无变化"); }),
  "st-check": (b) => stBusy(b, "正在检查…", 1400, (h) => { h.innerHTML = `<span class="tag ok">${ic("check", 12)}已是最新版本</span><button class="btn sm ghost" data-a="st-check">再查一次</button>`; }),
  "st-log": () => openModal(`<h3>更新日志</h3><div class="st-log"><b>v1.7.3</b><span class="muted small">2026-11-28</span><ul><li>迁入港大块式笔记本、Anki 导出和日历</li><li>修复导入题目的课程归属，纳入课程题库与练习统计</li><li>工作区目录不可用时延后书籍与知识库回填</li></ul><b>v1.7.2</b><span class="muted small">2026-11-14</span><ul><li>学习市场空作者列表不再报错</li><li>精通之路新增“只看未掌握”</li></ul></div><div class="mfoot"><button class="btn" data-a="close">关闭</button></div>`, true),
  "st-feedback": () => openModal(`<h3>反馈问题</h3><div class="fld"><label>描述 <b>*</b></label><textarea class="ta" rows="4" placeholder="比如：上传扫描版 PDF 后一直显示“索引中”"></textarea></div><label class="ad-sw"><input type="checkbox" checked><span>附带运行状态和最近 200 行日志</span></label><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="st-fbok">发送</button></div>`),
  "st-fbok": () => { closeModal(); toast("已发送，谢谢反馈"); },
  "st-restore": (b) => { const a = ST_DATA.archived.splice(+b.dataset.i, 1)[0]; PAGES.settings.main(); toast(`已恢复“${a.t}”到会话列表`); },
  "st-delar": (b) => { const a = ST_DATA.archived[+b.dataset.i]; confirmBox(`删除“${a.t}”？`, "对话和里面的附件会被永久删除，不能恢复。", "删除", () => { ST_DATA.archived.splice(ST_DATA.archived.indexOf(a), 1); PAGES.settings.main(); toast("已删除"); }); },
  "st-delall": () => confirmBox("删除全部已归档的聊天？", `${ST_DATA.archived.length} 个对话会被永久删除，不能恢复。`, "全部删除", () => { ST_DATA.archived.length = 0; PAGES.settings.main(); toast("已全部删除"); }),
});

const ST_CSS = `
.st-proto{height:44px;flex:none;display:flex;align-items:center;gap:14px;padding:0 28px;background:#FFFBF1;border-bottom:1px dashed #D9BE84;font-size:13px;color:#85570F}
.st-proto .seg{background:#F3E7CC}
.st-side{overflow:auto;width:240px;padding-top:14px;padding-bottom:64px}
.st-side button{height:36px}
.st-sh{padding:2px 12px 12px}
.st-adm{color:#8F8A7E;display:flex}
.st-none{padding:16px 12px;color:var(--sub)}
.st-main{padding:28px 40px 60px}
.st-wrap{max-width:980px}
.st-mono{white-space:nowrap}
.st-card{padding:4px 22px;margin-bottom:16px}
.st-ch{display:flex;align-items:center;gap:10px;padding:16px 0 6px}
.st-ch h3{margin:0;font-size:15px;flex:1}
.st-card .tb{margin:6px 0}
.st-card>.tb:first-child{margin-top:8px}
.st-row{display:flex;align-items:center;gap:16px;padding:14px 0;border-bottom:1px solid var(--line2);min-height:62px}
.st-card .st-row:last-child{border-bottom:0}
.st-rl{flex:1;min-width:0}
.st-rt{font-weight:600}
.st-rd{color:var(--sub);font-size:13px;margin-top:2px}
.st-rc{display:flex;align-items:center;gap:10px;flex:none;max-width:60%}
.st-ti{width:34px;height:34px;border-radius:10px;background:#F1EFEA;display:grid;place-items:center;color:#4D4A43;flex:none}
.st-tg{width:42px;height:24px;border-radius:12px;background:#D6D2C8;position:relative;transition:background .2s;flex:none}
.st-tg i{position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2);transition:left .2s}
.st-tg.on{background:var(--ok)}
.st-tg.on i{left:21px}
.st-tg[disabled]{opacity:.5;cursor:not-allowed}
.st-rad{width:18px;height:18px;border-radius:50%;border:1.5px solid #B5B0A4;display:block}
.st-rad.on{border:5px solid var(--ink)}
.st-rad[disabled]{opacity:.4;cursor:not-allowed}
.st-dim td{color:#8C887E}
.st-mono{font-family:var(--mono);font-size:12.5px}
#st-rate{accent-color:var(--ink)}
.st-res{display:inline-flex;min-width:0}
.st-busy{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--sub);white-space:nowrap}
.st-note{display:flex;align-items:center;gap:8px;font-size:13px;color:#4D4A43;background:#F2F1EC;border-radius:12px;padding:9px 14px;margin-bottom:16px}
.st-help{display:flex;align-items:center;gap:10px;font-size:13.5px;color:#4D4A43;background:#F2F1EC;border-radius:12px;padding:12px 16px;margin-bottom:16px}
.st-help.warn{background:var(--warnbg);color:var(--warnt)}
.st-prov{display:flex;align-items:center;gap:14px;padding:16px 20px;margin-bottom:10px}
.st-pi{width:40px;height:40px;border-radius:12px;background:#F1EFEA;display:grid;place-items:center;flex:none}
.st-themes{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:6px 0 18px}
.st-theme{border:1px solid var(--line);border-radius:14px;padding:10px;text-align:left;background:#fff}
.st-theme:hover{border-color:#BDB8AC}
.st-theme.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.st-tp{height:96px;border-radius:10px;padding:14px;border:1px solid rgba(0,0,0,.06)}
.st-tpc{height:100%;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px;position:relative;border:1px solid rgba(0,0,0,.06);backdrop-filter:blur(6px)}
.st-tpc i{height:6px;border-radius:3px;display:block}
.st-tpc b{position:absolute;right:10px;bottom:9px;width:34px;height:12px;border-radius:6px}
.st-tn{display:flex;align-items:center;justify-content:space-between;font-weight:600;margin:10px 2px 2px}
.st-preview{background:var(--inset);border:1px solid var(--line2);border-radius:12px;padding:14px 16px;margin:2px 0 6px;line-height:1.7}
.st-bar{height:8px;border-radius:4px;background:#ECEAE3;overflow:hidden;margin-top:8px}
.st-bar i{display:block;height:100%;background:var(--ok)}
.st-chart{position:relative;display:flex;align-items:flex-end;gap:10px;height:240px;padding:18px 0 4px;border-bottom:0}
.st-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px}
.st-col i{display:block;width:100%;max-width:34px;background:#CADBCF;border-radius:6px 6px 2px 2px}
.st-col i.now{background:var(--ok)}
.st-cv{font-size:12px;color:var(--sub)}
.st-cl{font-size:12px;color:var(--sub);white-space:nowrap}
.st-cap{position:absolute;left:0;right:0;border-top:1px dashed #C9C4B8}
.st-cap span{position:absolute;right:0;top:-20px;font-size:12px;color:var(--sub)}
.st-drop{border:1.5px dashed #C9C4B8;border-radius:14px;padding:26px;margin:14px 0 18px;display:flex;flex-direction:column;align-items:center;gap:6px;color:#4D4A43;cursor:pointer;text-align:center}
.st-drop:hover{background:var(--inset)}
.chip.st-chon{border-color:var(--ink);background:#fff;box-shadow:inset 0 0 0 1px var(--ink);font-weight:600}
.st-about{display:flex;align-items:center;gap:18px;padding:22px 24px;margin-bottom:16px}
.st-empty{padding:48px;text-align:center;display:flex;flex-direction:column;align-items:center;color:#4D4A43}
.st-log ul{margin:4px 0 14px;padding-left:20px;line-height:1.8}
.st-log b{margin-right:8px}
`;
