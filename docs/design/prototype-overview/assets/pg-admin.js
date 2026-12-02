"use strict";
/* ===== 7 管理 · 账号：用户管理、上架审核（账号只有管理员和学习者，作者是对内容的身份） ===== */
const ADM = { tab: "users", filter: "全部" };

const REVIEW = [
  { k: "calc", n: "考研数学一 · 强化 60 讲", type: "课程", by: "liuqing", at: "11-30 20:12", cat: "考研 › 数学", note: "" },
  { k: "eng", n: "英语一完形填空 20 篇", type: "练习集", by: "luojing", at: "11-29 18:40", cat: "待补分类", note: "缺学科" },
  { k: "linear", n: "线性代数：从几何看矩阵（第 2 版）", type: "书籍", by: "wangyiming", at: "11-28 09:05", cat: "大学 › 数学", note: "更新" },
];

PAGES.admin = {
  render(el) {
    el.innerHTML = `${topnav("", { admin: true })}
    <div class="bwrap" style="position:relative">
      <aside class="side">
        <div class="g">管理</div>
        ${[["users", "users", "用户管理", ""], ["review", "flag", "上架审核", "3"], ["catalog", "grid", "分类和标签", ""], ["quota", "chart", "AI 用量上限", ""], ["models", "cpu", "模型和设置", ""]].map((t) => `<button class="${t[0] === ADM.tab ? "on" : ""}" data-a="ad-tab" data-k="${t[0]}">${ic(t[1], 16)}<span style="flex:1">${t[2]}</span>${t[3] ? `<span class="tag warn">${t[3]}</span>` : ""}</button>`).join("")}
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
        <div class="card" style="overflow:hidden"><table class="tb"><thead><tr><th>用户名</th><th>角色</th><th>注册时间</th><th>学习空间</th><th>作为作者</th><th></th></tr></thead><tbody>
          ${rows.map((a) => `<tr class="click" data-a="ad-user" data-u="${a[0]}"><td><div class="row" style="gap:10px"><span class="ad-av">${a[0][0].toUpperCase()}</span>${a[0]}${a[4] === "你自己" ? '<span class="tag line">你自己</span>' : ""}${a[4] === "已停用" ? '<span class="tag bad">已停用</span>' : ""}</div></td>
            <td>${a[1] === "管理员" ? '<span class="tag dark">管理员</span>' : "学习者"}</td><td class="muted">${a[2]}</td><td>${a[3]}</td><td class="muted">${a[4] && a[4] !== "你自己" && a[4] !== "已停用" ? a[4] : "—"}</td><td style="text-align:right">${ic("chev", 16)}</td></tr>`).join("")}
        </tbody></table></div>`;
    } else if (ADM.tab === "review") {
      box.innerHTML = `<div class="ph"><div><h1>上架审核</h1><div class="muted">采纳后出现在学习市场；驳回必须写原因，作者会看到。</div></div></div>
        <div class="row" style="margin-bottom:14px"><div class="seg"><button class="on">待审核 3</button><button data-a="toast" data-m="原型：已上架列表">已上架</button><button data-a="toast" data-m="原型：举报列表">举报</button></div><label class="ad-sw" style="margin-left:auto"><input type="checkbox"><span>只看待补分类的</span></label></div>
        <div id="ad-rev">${REVIEW.map((r, i) => `<div class="card ad-rv" id="ad-rv-${i}">${av(r.k, 44)}
          <div style="flex:1;min-width:0"><div class="row" style="gap:8px"><b style="font-weight:600;font-size:15px">${r.n}</b><span class="tag line">${r.type}</span>${r.note === "更新" ? '<span class="tag">更新版本</span>' : ""}</div>
          <div class="muted small" style="margin-top:3px">作者 ${r.by} · 提交于 ${r.at} · 分类：<span class="${r.cat === "待补分类" ? "ad-miss" : ""}">${r.cat}</span></div></div>
          <button class="btn sm ghost" data-a="toast" data-m="原型：预览内容">预览</button><button class="btn sm ghost" data-a="ad-reject" data-i="${i}">驳回</button><button class="btn sm" data-a="ad-accept" data-i="${i}">采纳</button></div>`).join("")}</div>`;
    } else if (ADM.tab === "quota") {
      box.innerHTML = `<div class="ph"><div><h1>AI 用量上限</h1><div class="muted">按学习者每天计算，用完当天不能再发起需要模型的请求。</div></div></div>
        <div class="card" style="padding:22px;max-width:640px"><div class="fld"><label>每位学习者每天</label><div class="row"><input class="inp" value="200000" style="width:200px"><span class="muted">tokens</span><button class="btn sm" data-a="toast" data-m="已保存，明天零点起按新上限计算">保存</button></div></div>
        <div class="muted small">留空表示不限。单个用户可以在用户详情里单独设置。</div></div>`;
    } else {
      box.innerHTML = `<div class="ph"><h1>${ADM.tab === "catalog" ? "分类和标签" : "模型和设置"}</h1></div><div class="card" style="padding:40px;text-align:center" class="muted">总览版没有展开这一页，确认方向后在整版原型里补全。</div>`;
    }
  },
};

Object.assign(HANDLERS, {
  "ad-tab": (b) => {
    ADM.tab = b.dataset.k;
    document.querySelectorAll("#pg-admin .side button").forEach((x) => x.classList.toggle("on", x === b));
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
  "ad-role": (b) => openModal(`<h3>${b.textContent}？</h3><p class="muted">${b.dataset.u} 的角色会立即改变，下次刷新页面生效。</p><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ad-roleok">确定</button></div>`),
  "ad-roleok": () => { closeModal(); toast("角色已更新"); },
  "ad-pw": (b) => { b.outerHTML = `<div class="keybox" style="margin:6px 0 0">k7Q-29fz-Wm4p<button class="ibtn" style="color:#fff;margin-left:auto" data-a="toast" data-m="已复制">${ic("copy", 14)}</button></div>`; },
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
