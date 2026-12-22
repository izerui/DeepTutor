"use strict";
/* ===== 7 管理 · 账号：用户管理、上架审核（账号只有管理员和学习者，作者是对内容的身份） ===== */
const ADM = { tab: "users", filter: "全部", rtab: "pending", onlyMiss: false, tagSel: [], merged: null, defModel: "deepseek-chat", open: { "0": true, "0.0": true } };

const REVIEW = [
  { k: "calc", n: "考研数学一 · 强化 60 讲", type: "课程", by: "liuqing", at: "11-30 20:12", cat: "考研 › 数学", note: "" },
  { k: "eng", n: "英语一完形填空 20 篇", type: "练习集", by: "luojing", at: "11-29 18:40", cat: "待补分类", note: "缺学科" },
  { k: "linear", n: "线性代数：从几何看矩阵（第 2 版）", type: "书籍", by: "wangyiming", at: "11-28 09:05", cat: "大学 › 数学", note: "更新" },
];

/* 已上架 / 举报 */
const LIVE = [
  { k: "eng", n: "英语一阅读真题 2010–2024", type: "练习集", by: "luojing", at: "2026-09-02", users: "8,420 人加入", cat: "考研 › 英语 › 英语一" },
  { k: "calc", n: "高数每日一题 · 12 月", type: "练习集", by: "liuqing", at: "2026-11-30", users: "1,203 人加入", cat: "考研 › 数学 › 数学一" },
  { k: "linear", n: "线性代数：从几何看矩阵", type: "书籍", by: "wangyiming", at: "2026-06-18", users: "3,960 人阅读", cat: "大学 › 数学 › 线性代数" },
  { k: "bio", n: "高一生物 · 细胞的结构", type: "精通之路", by: "liqiang", at: "2026-10-11", users: "612 人加入", cat: "高中 › 生物" },
];
const REPORTS = [
  { k: "calc", n: "考研数学冲刺押题 30 套", type: "练习集", by: "sunmo", why: "内容有误", count: 3, at: "11-30 22:41", detail: "第 7 套第 12 题答案给的是 e²，按题意应该是 e⁻²；解析也跳步。", st: "open" },
  { k: "eng", n: "英语作文万能句型", type: "课程", by: "gaoyan", why: "疑似抄袭", count: 1, at: "11-29 10:05", detail: "第 3 课的范文和某本已出版教辅几乎一样，没有注明出处。", st: "open" },
  { k: "partner", n: "考研时间规划伙伴", type: "伙伴", by: "songdi", why: "与描述不符", count: 1, at: "11-21 16:30", detail: "说能按考纲排计划，实际只会回复固定模板。", st: "rejected", res: "" },
];

/* 分类：学段 › 学科 › 二级学科 */
const CATALOG = [
  { zh: "考研", en: "Postgraduate Exam", n: 86, kids: [
    { zh: "数学", en: "Mathematics", n: 34, kids: [{ zh: "数学一", en: "Math I", n: 18 }, { zh: "数学二", en: "Math II", n: 9 }, { zh: "数学三", en: "Math III", n: 7 }] },
    { zh: "英语", en: "English", n: 31, kids: [{ zh: "英语一", en: "English I", n: 22 }, { zh: "英语二", en: "English II", n: 9 }] },
    { zh: "政治", en: "Politics", n: 12, kids: [] },
    { zh: "计算机专业课", en: "Computer Science (408)", n: 9, kids: [] },
  ]},
  { zh: "大学", en: "University", n: 41, kids: [
    { zh: "数学", en: "Mathematics", n: 23, kids: [{ zh: "高等数学", en: "Calculus", n: 11 }, { zh: "线性代数", en: "Linear Algebra", n: 8 }, { zh: "概率论与数理统计", en: "Probability & Statistics", n: 4 }] },
    { zh: "物理", en: "Physics", n: 10, kids: [] },
    { zh: "计算机", en: "Computer Science", n: 8, kids: [] },
  ]},
  { zh: "高中", en: "High School", n: 57, kids: [
    { zh: "数学", en: "Mathematics", n: 21, kids: [] }, { zh: "生物", en: "Biology", n: 14, kids: [] }, { zh: "物理", en: "Physics", n: 12, kids: [] }, { zh: "英语", en: "English", n: 10, kids: [] },
  ]},
  { zh: "初中", en: "Middle School", n: 3, hidden: true, kids: [{ zh: "数学", en: "Mathematics", n: 3, kids: [] }] },
];
let TAGS = [
  { n: "真题", c: 42 }, { n: "历年真题", c: 17 }, { n: "考研真题", c: 9 }, { n: "强化", c: 23 }, { n: "冲刺", c: 15 },
  { n: "长难句", c: 11 }, { n: "错题本", c: 8 }, { n: "零基础", c: 19 }, { n: "入门", c: 12 }, { n: "可视化", c: 6 },
];
const MODELS_ADM = [
  { n: "deepseek-chat", p: "DeepSeek", use: ["聊天", "出题"], on: true },
  { n: "deepseek-reasoner", p: "DeepSeek", use: ["解题", "研究"], on: true },
  { n: "qwen-plus", p: "通义千问", use: ["阅读", "书籍"], on: true },
  { n: "claude-sonnet", p: "Anthropic", use: ["可视化", "研究"], on: false },
  { n: "qwen2.5:14b", p: "Ollama（本机）", use: ["离线备用"], on: false, bad: true },
];
const AD_LV = ["学段", "学科", "二级学科"];
function adNode(path) { const ix = path.split(".").map(Number); let arr = CATALOG, node = null; ix.forEach((i, d) => { node = arr[i]; if (d < ix.length - 1) arr = node.kids; }); return { node, arr, i: ix[ix.length - 1] }; }
function adTree(list, pre, depth) {
  return list.map((c, i) => {
    const path = pre === "" ? String(i) : pre + "." + i;
    const hasKids = depth < 2;
    const open = ADM.open[path];
    return `<div class="ad-node${c.hidden ? " ad-hid" : ""}" style="padding-left:${14 + depth * 26}px">
      ${hasKids && c.kids && c.kids.length ? `<button class="ad-tw${open ? " open" : ""}" data-a="ad-catopen" data-path="${path}" aria-label="展开">${ic("chev", 14)}</button>` : '<span class="ad-tw"></span>'}
      <span class="tag line" style="flex:none">${AD_LV[depth]}</span>
      <span style="flex:1;min-width:0"><b style="font-weight:600">${c.zh}</b><span class="muted small" style="margin-left:8px">${c.en}</span>${c.hidden ? '<span class="tag" style="margin-left:8px">已隐藏</span>' : ""}</span>
      <span class="muted small" style="width:70px">${c.n} 项</span>
      <span class="ad-ops">
        <button class="ibtn" data-a="ad-catmv" data-path="${path}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="上移">${ic("up", 14)}</button>
        <button class="ibtn" data-a="ad-catmv" data-path="${path}" data-d="1" ${i === list.length - 1 ? "disabled" : ""} aria-label="下移" style="transform:rotate(180deg)">${ic("up", 14)}</button>
        <button class="ibtn" data-a="ad-cathide" data-path="${path}">${c.hidden ? "显示" : "隐藏"}</button>
        <button class="ibtn" data-a="ad-catedit" data-path="${path}" aria-label="编辑">${ic("edit", 14)}</button>
        ${hasKids ? `<button class="ibtn" data-a="ad-catadd" data-path="${path}">${ic("plus", 14)}${AD_LV[depth + 1]}</button>` : '<span style="width:76px"></span>'}
      </span></div>${hasKids && open && c.kids ? adTree(c.kids, path, depth + 1) : ""}`;
  }).join("");
}
function adCatOptions(cur) {
  const out = [];
  CATALOG.forEach((a) => a.kids.forEach((b) => { if (b.kids && b.kids.length) b.kids.forEach((c) => out.push(`${a.zh} › ${b.zh} › ${c.zh}`)); else out.push(`${a.zh} › ${b.zh}`); }));
  return out.map((o) => `<option${o === cur ? " selected" : ""}>${o}</option>`).join("");
}

PAGES.admin = {
  render(el) {
    if (!document.getElementById("ad-style")) {
      const st = document.createElement("style");
      st.id = "ad-style";
      st.textContent = AD_CSS;
      document.head.appendChild(st);
    }
    el.innerHTML = `${topnav("admin", { admin: true })}
    <div class="bwrap" style="position:relative">
      <aside class="side">
        <div class="g">管理</div>
        ${[["users", "users", "用户管理", ""], ["review", "flag", "上架审核", String(REVIEW.length)], ["catalog", "grid", "分类和标签", ""], ["quota", "chart", "AI 用量上限", ""], ["models", "cpu", "模型和设置", ""]].map((t) => `<button class="${t[0] === ADM.tab ? "on" : ""}" data-a="ad-tab" data-k="${t[0]}">${ic(t[1], 16)}<span style="flex:1">${t[2]}</span>${t[3] ? `<span class="tag warn">${t[3]}</span>` : ""}</button>`).join("")}
      </aside>
      <main class="main" id="ad-main"></main>
    </div>`;
    this.main();
  },

  main() {
    const box = document.getElementById("ad-main");
    if (ADM.tab === "users") {
      const rows = ACCOUNTS.filter((a) => ADM.filter === "全部" || a[1] === ADM.filter);
      box.innerHTML = `<div class="ph"><div><h1>用户管理</h1><div class="muted">12 个账号，1 位管理员。“作者”不是账号类型：谁上架了内容，谁就是那份内容的作者。</div></div>
        <div class="row" style="margin-left:auto"><button class="btn ghost" data-a="ad-import">${ic("upload", 15)}导入用户</button><button class="btn" data-a="ad-add">${ic("plus", 15)}添加用户</button></div></div>
        <div class="row" style="margin-bottom:14px">
          <div style="position:relative;width:300px"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" style="padding-left:36px" placeholder="搜索用户"></div>
          <div class="seg" id="ad-seg">${["全部", "管理员", "学习者"].map((f) => `<button class="${f === ADM.filter ? "on" : ""}" data-a="ad-filter" data-f="${f}">${f}</button>`).join("")}</div>
          <label class="ad-sw" style="margin-left:auto"><input type="checkbox" checked data-a="ad-reg"><span>开放注册</span></label>
        </div>
        <div class="card" style="overflow:hidden"><table class="tb accounts"><thead><tr><th>用户名</th><th>角色</th><th>注册时间</th><th>学习空间</th><th>作为作者</th><th></th></tr></thead><tbody>
          ${rows.map((a) => `<tr class="click" data-a="ad-user" data-u="${a[0]}"><td><div class="row" style="gap:10px"><span class="ad-av">${a[0][0].toUpperCase()}</span>${a[0]}${a[4] === "你自己" ? '<span class="tag line">你自己</span>' : ""}${a[4] === "已停用" ? '<span class="tag bad">已停用</span>' : ""}</div></td>
            <td>${a[1] === "管理员" ? '<span class="tag dark">管理员</span>' : "学习者"}</td><td class="muted">${a[2]}</td><td>${a[3]}</td><td class="muted">${a[4] && a[4] !== "你自己" && a[4] !== "已停用" ? a[4] : "—"}</td><td style="text-align:right">${ic("chev", 16)}</td></tr>`).join("")}
        </tbody></table></div>`;
    } else if (ADM.tab === "review") {
      const pend = REVIEW.filter((r) => !ADM.onlyMiss || r.cat === "待补分类");
      const openRep = REPORTS.filter((r) => r.st === "open").length;
      box.innerHTML = `<div class="ph"><div><h1>上架审核</h1><div class="muted">采纳后出现在学习市场；驳回必须写原因，作者会看到。</div></div></div>
        <div class="row" style="margin-bottom:14px"><div class="seg">${[["pending", `待审核 ${REVIEW.length}`], ["live", `已上架 ${LIVE.length}`], ["reports", `举报 ${openRep}`]].map((t) => `<button class="${ADM.rtab === t[0] ? "on" : ""}" data-a="ad-rtab" data-k="${t[0]}">${t[1]}</button>`).join("")}</div>
        ${ADM.rtab === "pending" ? `<label class="ad-sw" style="margin-left:auto"><input type="checkbox" data-a="ad-onlymiss" ${ADM.onlyMiss ? "checked" : ""}><span>只看待补分类的</span></label>` : ""}</div>
        <div id="ad-rev">${ADM.rtab === "pending" ? (pend.length ? pend.map((r) => { const i = REVIEW.indexOf(r); return `<div class="card ad-rv" id="ad-rv-${i}">${av(r.k, 44)}
          <div style="flex:1;min-width:0"><div class="row" style="gap:8px"><b style="font-weight:600;font-size:15px">${r.n}</b><span class="tag line">${r.type}</span>${r.note === "更新" ? '<span class="tag">更新版本</span>' : ""}</div>
          <div class="muted small" style="margin-top:3px">作者 ${r.by} · 提交于 ${r.at} · 分类：<span class="${r.cat === "待补分类" ? "ad-miss" : ""}">${r.cat}</span></div></div>
          <button class="btn sm ghost" data-a="toast" data-m="原型：预览内容">预览</button>${r.cat === "待补分类" ? `<button class="btn sm ghost" data-a="ad-recat" data-src="review" data-i="${i}">补分类</button>` : ""}<button class="btn sm ghost" data-a="ad-reject" data-i="${i}">驳回</button><button class="btn sm" data-a="ad-accept" data-i="${i}">采纳</button></div>`; }).join("") : '<div class="card ad-empty">没有待补分类的提交</div>')
          : ADM.rtab === "live" ? LIVE.map((r, i) => `<div class="card ad-rv${r.off ? " ad-done" : ""}">${av(r.k, 44)}
            <div style="flex:1;min-width:0"><div class="row" style="gap:8px"><b style="font-weight:600;font-size:15px">${r.n}</b><span class="tag line">${r.type}</span>${r.off ? '<span class="tag bad">已撤回</span>' : ""}</div>
            <div class="muted small" style="margin-top:3px">作者 ${r.by} · 上架于 ${r.at} · ${r.users} · 分类：${r.cat}</div></div>
            ${r.off ? `<button class="btn sm ghost" data-a="ad-relist" data-i="${i}">重新上架</button>` : `<button class="btn sm ghost" data-a="go" data-p="market-detail">在市场查看</button><button class="btn sm ghost" data-a="ad-recat" data-src="live" data-i="${i}">改分类</button><button class="btn sm danger" data-a="ad-withdraw" data-i="${i}">撤回</button>`}</div>`).join("")
          : REPORTS.map((r, i) => `<div class="card ad-rv${r.st !== "open" ? " ad-done" : ""}" style="align-items:flex-start">${av(r.k, 44)}
            <div style="flex:1;min-width:0"><div class="row" style="gap:8px"><b style="font-weight:600;font-size:15px">${r.n}</b><span class="tag line">${r.type}</span><span class="tag warn">${r.why}</span>${r.count > 1 ? `<span class="muted small">${r.count} 人举报</span>` : ""}</div>
            <div class="ad-quote">${r.detail}</div><div class="muted small">作者 ${r.by} · 最近举报 ${r.at}</div></div>
            <div class="row" style="flex:none">${r.st === "open" ? `<button class="btn sm ghost" data-a="ad-repno" data-i="${i}">驳回举报</button><button class="btn sm" data-a="ad-repok" data-i="${i}">处理</button>` : `<span class="tag ${r.st === "done" ? "ok" : ""}">${r.st === "done" ? ic("check", 13) + r.res : "举报不成立"}</span>`}</div></div>`).join("")}</div>`;
    } else if (ADM.tab === "quota") {
      box.innerHTML = `<div class="ph"><div><h1>AI 用量上限</h1><div class="muted">按学习者每天计算，用完当天不能再发起需要模型的请求。</div></div></div>
        <div class="card" style="padding:22px;max-width:640px"><div class="fld"><label>每位学习者每天</label><div class="row"><input class="inp" value="200000" style="width:200px"><span class="muted">tokens</span><button class="btn sm" data-a="toast" data-m="已保存，明天零点起按新上限计算">保存</button></div></div>
        <div class="muted small">留空表示不限。单个用户可以在用户详情里单独设置。</div></div>`;
    } else if (ADM.tab === "catalog") {
      box.innerHTML = `<div class="ph"><div><h1>分类和标签</h1><div class="muted">学习市场按“学段 › 学科 › 二级学科”浏览。隐藏的分类不出现在市场筛选里，已有内容不受影响。</div></div>
        <div class="row" style="margin-left:auto"><button class="btn" data-a="ad-catadd" data-path="">${ic("plus", 15)}添加学段</button></div></div>
        <div class="ad-catgrid">
          <div class="card ad-tree"><div class="ad-th"><span style="flex:1">中文名 / 英文名</span><span style="width:70px">内容</span><span style="width:228px;text-align:right">操作</span></div>${adTree(CATALOG, "", 0)}</div>
          <div class="card ad-tags"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0;font-size:16px">标签</h3><button class="btn sm" data-a="ad-merge" ${ADM.tagSel.length < 2 ? "disabled" : ""}>合并所选${ADM.tagSel.length ? ` (${ADM.tagSel.length})` : ""}</button></div>
            <div class="muted small" style="margin-bottom:10px">作者上架时自己填的标签。意思相同的可以合并，内容上的标签会一起改。</div>
            ${ADM.merged ? `<div class="ad-undo">${ic("check", 14)}<span style="flex:1">已把 ${ADM.merged.from.map((t) => `“${t.n}”`).join("、")} 合并到“${ADM.merged.to}”</span><button class="btn sm ghost" data-a="ad-unmerge">撤销合并</button></div>` : ""}
            <div class="ad-taglist">${TAGS.map((t) => `<label class="ad-tag${ADM.tagSel.includes(t.n) ? " on" : ""}"><input type="checkbox" data-a="ad-tagsel" data-n="${t.n}" ${ADM.tagSel.includes(t.n) ? "checked" : ""}><span style="flex:1">${t.n}</span><span class="muted small">${t.c} 项内容</span></label>`).join("")}</div>
          </div>
        </div>`;
    } else {
      const on = MODELS_ADM.filter((m) => m.on).length;
      box.innerHTML = `<div class="ph"><div><h1>模型和设置</h1><div class="muted">决定学习者在聊天里能选哪些模型。模型的密钥、地址在设置里配置。</div></div>
        <div class="row" style="margin-left:auto"><button class="btn ghost" data-a="go" data-p="settings">${ic("cpu", 15)}去设置 › 语言模型</button></div></div>
        <div class="grid2" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px">
          <div class="stat"><div class="muted small">学习者可用</div><div class="n">${on} / ${MODELS_ADM.length}</div></div>
          <div class="stat"><div class="muted small">默认模型</div><div class="n" style="font-size:20px;font-family:var(--mono)">${ADM.defModel}</div></div>
          <div class="stat"><div class="muted small">今天学习者调用</div><div class="n">2,814</div><div class="muted small">次 · 平均每人 23 次</div></div>
        </div>
        <div class="card" style="overflow:hidden;margin-bottom:16px"><table class="tb"><thead><tr><th>默认</th><th>模型</th><th>提供方</th><th>适合</th><th>状态</th><th>对学习者开放</th></tr></thead><tbody>
          ${MODELS_ADM.map((m) => `<tr${m.bad ? ' class="ad-dimrow"' : ""}><td><button class="ad-rad${m.n === ADM.defModel ? " on" : ""}" data-a="ad-defm" data-n="${m.n}" ${!m.on || m.bad ? "disabled" : ""} aria-label="设为默认"></button></td><td style="font-family:var(--mono);font-size:13px;font-weight:600">${m.n}</td><td class="muted">${m.p}</td><td>${m.use.map((u) => `<span class="tag line">${u}</span>`).join(" ")}</td>
            <td>${m.bad ? '<span class="tag bad">不可用</span>' : '<span class="tag ok">正常</span>'}</td><td><label class="ad-sw"><input type="checkbox" data-a="ad-mon" data-n="${m.n}" ${m.on ? "checked" : ""} ${m.n === ADM.defModel ? "disabled" : ""}><span>${m.n === ADM.defModel ? "默认模型必须开放" : m.on ? "开放" : "不开放"}</span></label></td></tr>`).join("")}
        </tbody></table></div>
        <div class="card" style="padding:4px 22px">
          ${[["学习者可以自己切换模型", "关闭后学习者只能用默认模型", true], ["学习者可以调推理强度", "推理强度高更准但更慢、更费用量", false], ["新注册的学习者默认开放全部工具", "工具开关在“设置 › 工具”", true]].map((r) => `<div class="ad-setrow"><div style="flex:1"><div style="font-weight:600">${r[0]}</div><div class="muted small">${r[1]}</div></div><label class="ad-sw"><input type="checkbox" ${r[2] ? "checked" : ""} data-a="ad-opt" data-m="${r[0]}"><span>${r[2] ? "开" : "关"}</span></label></div>`).join("")}
          <div class="ad-setrow"><div style="flex:1"><div style="font-weight:600">每天 AI 用量上限</div><div class="muted small">当前每位学习者 200,000 tokens</div></div><button class="btn sm ghost" data-a="ad-tab" data-k="quota">去调整</button></div>
          <div class="ad-setrow"><div style="flex:1"><div style="font-weight:600">提供方、嵌入、搜索、语音等</div><div class="muted small">在设置里配置，对本机所有账号生效</div></div><button class="btn sm ghost" data-a="go" data-p="settings">打开设置</button></div>
        </div>`;
    }
  },
};

Object.assign(HANDLERS, {
  "ad-tab": (b) => {
    ADM.tab = b.dataset.k;
    document.querySelectorAll("#pg-admin .side button").forEach((x) => x.classList.toggle("on", x.dataset.k === ADM.tab));
    closeDrawer(document.getElementById("pg-admin"));
    PAGES.admin.main();
  },
  "ad-filter": (b) => { ADM.filter = b.dataset.f; PAGES.admin.main(); },
  "ad-reg": (b) => toast(b.checked ? "已开放注册" : "已关闭注册，只能由管理员添加或导入"),
  "ad-user": (b) => {
    document.querySelectorAll("#pg-admin tr.click").forEach((x) => x.classList.toggle("sel", x === b));
    const a = ACCOUNTS.find((x) => x[0] === b.dataset.u);
    const admin = a[1] === "管理员";
    openDrawer(document.querySelector("#pg-admin .bwrap"), `<div class="dh"><span class="ad-av lg">${a[0][0].toUpperCase()}</span><div><div style="font-weight:600;font-size:16px">${a[0]}</div><div class="muted small">${a[1]} · 注册于 ${a[2]}</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
      <div class="db">
        <div class="grid2" style="margin-bottom:12px"><div class="stat"><div class="muted small">学习空间</div><div class="n">${a[3]}</div></div><div class="stat"><div class="muted small">今天 AI 用量</div><div class="n">38%</div></div></div>
        <div class="dsec"><h4>角色</h4><div class="row" style="justify-content:space-between"><span>${a[1]}</span><button class="btn sm ghost" data-a="ad-role" data-u="${a[0]}">${admin ? "改为学习者" : "提升为管理员"}</button></div></div>
        <div class="dsec"><h4>作为作者</h4><div class="muted">${a[4] && a[4] !== "你自己" && a[4] !== "已停用" ? a[4] + "。作者能只读查看自己内容的学习报告。" : "还没有上架内容。"}</div></div>
        <div class="dsec"><h4>每天 AI 用量上限</h4><div class="row"><input class="inp" placeholder="跟随全局：200000 tokens"><button class="btn sm" data-a="toast" data-m="已保存">保存</button></div></div>
        <div class="dsec"><h4>重置密码</h4><div class="muted" style="margin-bottom:8px">生成一次性密码，旧密码立即失效。</div><button class="btn sm ghost" data-a="ad-pw">生成一次性密码</button></div>
        <div class="dsec"><h4>删除账号</h4><div class="muted" style="margin-bottom:8px">账号下的学习空间、对话和资料一并删除，不能恢复。</div><button class="btn sm danger" data-a="ad-del" data-u="${a[0]}" ${a[4] === "你自己" ? "disabled" : ""}>删除</button></div>
      </div>`);
  },
  "ad-role": (b) => openModal(`<h3>${b.textContent}？</h3><p class="muted">${b.dataset.u} 的角色会立即改变，下次刷新页面生效。</p><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ad-roleok">改角色</button></div>`),
  "ad-roleok": () => { closeModal(); toast("角色已更新"); },
  "ad-pw": (b) => { b.outerHTML = `<div class="keybox" style="margin:6px 0 0">k7Q-29fz-Wm4p<button class="ibtn" style="color:var(--contrast);margin-left:auto" data-a="toast" data-m="已复制">${ic("copy", 14)}</button></div>`; },
  "ad-del": (b) => openModal(`<h3>删除 ${b.dataset.u}？</h3><p class="muted">账号下的学习空间、对话和资料会一并删除，不能恢复。</p><div class="fld"><label>输入用户名确认</label><input class="inp" placeholder="${b.dataset.u}"></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn danger" data-a="close">删除</button></div>`),
  "ad-add": () => openModal(`<h3>添加用户</h3><div class="fld"><label>用户名 <b>*</b></label><input class="inp" placeholder="比如 zhangsan@xinghe.edu"></div><div class="fld"><label>角色</label><select class="inp"><option>学习者</option><option>管理员</option></select></div><div class="fld"><label>初始密码</label><input class="inp" value="自动生成一次性密码"></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">添加</button></div>`),
  "ad-import": () => openModal(`<h3>导入用户</h3><p class="muted">CSV 每行一个用户：用户名、角色、初始密码（可空）。</p><div class="rd-drop">${ic("upload", 22)}<div>拖 CSV 到这里</div></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">导入</button></div>`),
  "ad-accept": (b) => {
    const c = document.getElementById("ad-rv-" + b.dataset.i);
    c.classList.add("ad-done");
    c.querySelectorAll(".btn").forEach((x) => x.remove());
    c.insertAdjacentHTML("beforeend", `<span class="tag ok">${ic("check", 13)}已上架</span>`);
    toast("已采纳，出现在学习市场");
  },
  "ad-reject": (b) => openModal(`<h3>驳回上架</h3><p class="muted">作者会看到原因，修改后可以重新提交。</p><div class="fld"><label>原因 <b>*</b></label><textarea class="ta" rows="3" id="ad-why" placeholder="比如：缺少学科分类；第 3 课的视频无法播放"></textarea></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn danger" data-a="ad-rejok" data-i="${b.dataset.i}">驳回</button></div>`),
  "ad-rejok": (b) => {
    if (!document.getElementById("ad-why").value.trim()) { toast("驳回必须写原因", false); return; }
    closeModal();
    const c = document.getElementById("ad-rv-" + b.dataset.i);
    c.classList.add("ad-done");
    c.querySelectorAll(".btn").forEach((x) => x.remove());
    c.insertAdjacentHTML("beforeend", '<span class="tag bad">已驳回</span>');
    toast("已驳回，作者会收到原因");
  },
});

Object.assign(HANDLERS, {
  "ad-rtab": (b) => { ADM.rtab = b.dataset.k; PAGES.admin.main(); },
  "ad-onlymiss": (b) => { ADM.onlyMiss = b.checked; PAGES.admin.main(); },
  "ad-recat": (b) => {
    const r = (b.dataset.src === "live" ? LIVE : REVIEW)[+b.dataset.i];
    openModal(`<h3>${b.dataset.src === "live" ? "改分类" : "补分类"}</h3><p class="muted">《${r.n}》在学习市场里的位置。作者会收到通知。</p><div class="fld"><label>分类 <b>*</b></label><select class="inp" id="ad-catsel">${adCatOptions(r.cat)}</select></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ad-recatok" data-src="${b.dataset.src}" data-i="${b.dataset.i}">保存</button></div>`);
  },
  "ad-recatok": (b) => {
    const r = (b.dataset.src === "live" ? LIVE : REVIEW)[+b.dataset.i];
    r.cat = document.getElementById("ad-catsel").value;
    closeModal(); PAGES.admin.main(); toast(`已改为 ${r.cat}`);
  },
  "ad-withdraw": (b) => {
    const r = LIVE[+b.dataset.i];
    openModal(`<h3>撤回《${r.n}》？</h3><p class="muted">撤回后从学习市场下架，已加入的学习者还能继续用，但新的人搜不到。作者会看到原因。</p><div class="fld"><label>原因 <b>*</b></label><textarea class="ta" rows="3" id="ad-wwhy" placeholder="比如：多位学习者举报答案有误，修正后可以重新提交"></textarea></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn danger" data-a="ad-withdrawok" data-i="${b.dataset.i}">撤回</button></div>`);
  },
  "ad-withdrawok": (b) => {
    if (!document.getElementById("ad-wwhy").value.trim()) { toast("撤回必须写原因", false); return; }
    LIVE[+b.dataset.i].off = true; closeModal(); PAGES.admin.main(); toast("已撤回，作者会收到原因");
  },
  "ad-relist": (b) => { LIVE[+b.dataset.i].off = false; PAGES.admin.main(); toast("已重新上架"); },
  "ad-repok": (b) => {
    const r = REPORTS[+b.dataset.i];
    openModal(`<h3>处理举报</h3><p class="muted">《${r.n}》· ${r.why} · ${r.count} 人举报</p><div class="ad-quote" style="margin:10px 0 14px">${r.detail}</div>
      <div class="fld"><label>处理方式</label>${["下架内容，通知作者修改后重新提交", "保留上架，通知作者修正这处问题", "保留上架，在内容页标注“有学习者反馈问题”"].map((o, i) => `<label class="radio${i === 1 ? " on" : ""}" data-a="ad-radio"><span class="dot"></span><span>${o}</span></label>`).join("")}</div>
      <div class="fld"><label>给作者的说明</label><textarea class="ta" rows="2" placeholder="可选"></textarea></div>
      <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ad-repokok" data-i="${b.dataset.i}">按这个处理</button></div>`);
  },
  "ad-radio": (b) => b.parentElement.querySelectorAll(".radio").forEach((x) => x.classList.toggle("on", x === b)),
  "ad-repokok": (b) => {
    const r = REPORTS[+b.dataset.i];
    const pick = document.querySelector("#modal .radio.on span:last-child").textContent;
    r.st = "done"; r.res = pick.startsWith("下架") ? "已下架" : pick.includes("标注") ? "已标注" : "已通知作者";
    closeModal(); PAGES.admin.main(); toast("已处理，举报人会收到结果");
  },
  "ad-repno": (b) => {
    const r = REPORTS[+b.dataset.i];
    confirmBox("驳回这条举报？", `《${r.n}》保持上架，举报人会收到“举报不成立”的通知。`, "驳回举报", () => { r.st = "rejected"; PAGES.admin.main(); toast("已驳回举报"); }, false);
  },
  "ad-catopen": (b) => { ADM.open[b.dataset.path] = !ADM.open[b.dataset.path]; PAGES.admin.main(); },
  "ad-catmv": (b) => {
    const { arr, i } = adNode(b.dataset.path);
    const j = i + +b.dataset.d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    PAGES.admin.main(); toast("排序已保存，市场里同步生效");
  },
  "ad-cathide": (b) => {
    const { node } = adNode(b.dataset.path);
    node.hidden = !node.hidden; PAGES.admin.main();
    toast(node.hidden ? `已隐藏“${node.zh}”，市场筛选里不再显示` : `“${node.zh}”已重新显示`);
  },
  "ad-catedit": (b) => {
    const { node } = adNode(b.dataset.path);
    openModal(`<h3>编辑${AD_LV[b.dataset.path.split(".").length - 1]}</h3><div class="grid2"><div class="fld"><label>中文名 <b>*</b></label><input class="inp" id="ad-czh" value="${node.zh}"></div><div class="fld"><label>英文名 <b>*</b></label><input class="inp" id="ad-cen" value="${node.en}"></div></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ad-catsave" data-path="${b.dataset.path}">保存</button></div>`);
  },
  "ad-catsave": (b) => {
    const zh = document.getElementById("ad-czh").value.trim(), en = document.getElementById("ad-cen").value.trim();
    if (!zh || !en) { toast("中英文名都要填", false); return; }
    const { node } = adNode(b.dataset.path);
    node.zh = zh; node.en = en; closeModal(); PAGES.admin.main(); toast("已保存");
  },
  "ad-catadd": (b) => {
    const path = b.dataset.path;
    const depth = path === "" ? 0 : path.split(".").length;
    const parent = path === "" ? null : adNode(path).node;
    openModal(`<h3>添加${AD_LV[depth]}</h3>${parent ? `<p class="muted">加在“${parent.zh}”下面</p>` : ""}<div class="grid2"><div class="fld"><label>中文名 <b>*</b></label><input class="inp" id="ad-czh" placeholder="${["比如：小学", "比如：化学", "比如：有机化学"][depth]}"></div><div class="fld"><label>英文名 <b>*</b></label><input class="inp" id="ad-cen" placeholder="${["Primary School", "Chemistry", "Organic Chemistry"][depth]}"></div></div><label class="ad-sw"><input type="checkbox" id="ad-chid"><span>先隐藏，整理好内容再显示</span></label><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ad-catnew" data-path="${path}">添加</button></div>`);
  },
  "ad-catnew": (b) => {
    const zh = document.getElementById("ad-czh").value.trim(), en = document.getElementById("ad-cen").value.trim();
    if (!zh || !en) { toast("中英文名都要填", false); return; }
    const path = b.dataset.path;
    const item = { zh, en, n: 0, kids: [], hidden: document.getElementById("ad-chid").checked };
    if (path === "") CATALOG.push(item);
    else { const { node } = adNode(path); (node.kids = node.kids || []).push(item); ADM.open[path] = true; }
    closeModal(); PAGES.admin.main(); toast(`已添加“${zh}”`);
  },
  "ad-tagsel": (b) => {
    const n = b.dataset.n;
    ADM.tagSel = b.checked ? [...ADM.tagSel, n] : ADM.tagSel.filter((x) => x !== n);
    PAGES.admin.main();
  },
  "ad-merge": () => {
    if (ADM.tagSel.length < 2) return;
    const sel = TAGS.filter((t) => ADM.tagSel.includes(t.n)).sort((a, b) => b.c - a.c);
    openModal(`<h3>合并 ${sel.length} 个标签</h3><p class="muted">合并后，用到这些标签的 ${sel.reduce((s, t) => s + t.c, 0)} 项内容会统一改成保留的那个。合并后可以撤销。</p>
      <div class="fld"><label>保留哪个</label>${sel.map((t, i) => `<label class="radio${i === 0 ? " on" : ""}" data-a="ad-radio"><span class="dot"></span><span>${t.n}</span><span class="muted small" style="margin-left:auto">${t.c} 项</span></label>`).join("")}</div>
      <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ad-mergeok">合并</button></div>`);
  },
  "ad-mergeok": () => {
    const to = document.querySelector("#modal .radio.on span:nth-child(2)").textContent;
    const snapshot = TAGS.map((t) => ({ ...t }));
    const from = TAGS.filter((t) => ADM.tagSel.includes(t.n) && t.n !== to);
    const target = TAGS.find((t) => t.n === to);
    target.c += from.reduce((s, t) => s + t.c, 0);
    TAGS = TAGS.filter((t) => !from.includes(t));
    ADM.merged = { from, to, snapshot };
    ADM.tagSel = [];
    closeModal(); PAGES.admin.main(); toast(`已合并到“${to}”，可以撤销`);
  },
  "ad-unmerge": () => { TAGS = ADM.merged.snapshot; ADM.merged = null; PAGES.admin.main(); toast("已撤销合并，标签恢复原样"); },
  "ad-defm": (b) => { ADM.defModel = b.dataset.n; PAGES.admin.main(); toast(`默认模型改为 ${b.dataset.n}，学习者的新对话生效`); },
  "ad-mon": (b) => { MODELS_ADM.find((m) => m.n === b.dataset.n).on = b.checked; PAGES.admin.main(); toast(b.checked ? `${b.dataset.n} 已对学习者开放` : `${b.dataset.n} 不再出现在学习者的模型列表里`); },
  "ad-opt": (b) => { b.nextElementSibling.textContent = b.checked ? "开" : "关"; toast(`${b.dataset.m}：已${b.checked ? "开启" : "关闭"}`); },
});

const AD_CSS = `
.ad-empty{padding:36px;text-align:center;color:var(--sub)}
.ad-quote{background:var(--soft);border-radius:10px;padding:8px 12px;margin:8px 0 6px;font-size:13.5px;color:var(--text)}
.ad-catgrid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;align-items:start}
.ad-tree{overflow:hidden}
.ad-th{display:flex;align-items:center;gap:10px;padding:10px 16px;font-size:12.5px;color:var(--sub);border-bottom:1px solid var(--line)}
.ad-node{display:flex;align-items:center;gap:10px;min-height:50px;padding-right:12px;border-bottom:1px solid var(--line2)}
.ad-node:last-child{border-bottom:0}
.ad-node:hover{background:var(--inset)}
.ad-node.ad-hid b{color:var(--sub)}
.ad-tw{width:22px;height:22px;display:grid;place-items:center;border-radius:5px;color:var(--sub);flex:none;transition:transform .15s}
button.ad-tw:hover{background:var(--hover)}
.ad-tw.open svg{transform:rotate(90deg)}
.ad-ops{display:flex;align-items:center;gap:2px;width:228px;justify-content:flex-end;flex:none}
.ad-ops .ibtn{padding:0 7px}
.ad-ops .ibtn[disabled]{opacity:.35;cursor:not-allowed}
.ad-tags{padding:18px 18px 12px}
.ad-taglist{display:flex;flex-direction:column}
.ad-tag{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;cursor:pointer}
.ad-tag:hover{background:var(--soft)}
.ad-tag.on{background:var(--hover)}
.ad-tag input{accent-color:var(--ink)}
.ad-undo{display:flex;align-items:center;gap:8px;background:var(--okbg);color:var(--ok);border-radius:12px;padding:8px 8px 8px 12px;margin-bottom:10px;font-size:13px}
.ad-rad{width:18px;height:18px;border-radius:50%;border:1.5px solid var(--strong);display:block}
.ad-rad.on{border:5px solid var(--ink)}
.ad-rad[disabled]{opacity:.4;cursor:not-allowed}
.ad-dimrow td{color:var(--sub)}
.ad-setrow{display:flex;align-items:center;gap:16px;padding:14px 0;border-bottom:1px solid var(--line2)}
.ad-setrow:last-child{border-bottom:0}
`;
