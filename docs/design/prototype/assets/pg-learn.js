"use strict";
/* ===== 3 科目 · 精通之路：左边和课程助手商量，右边是实时更新的大纲档案 ===== */
const LEARN = { stage: "outline", asked: false, board: false };

const STAGES = [
  { k: "outline", n: "大纲", st: "已确认", tone: "ok" },
  { k: "study", n: "学习", st: "5/12 关", tone: "" },
  { k: "review", n: "复习", st: "2 到期", tone: "warn" },
  { k: "wrong", n: "错题", st: "3 未结", tone: "bad" },
  { k: "res", n: "资料", st: "3 份", tone: "" },
];

PAGES.learn = {
  render(el) {
    el.innerHTML = `${topnav("learning")}
    <div class="bwrap">
      <aside class="blist">
        <div class="hd"><span>我的科目</span><button class="ibtn" data-a="ln-newsub">${ic("plus", 14)}新建</button></div>
        ${SUBJECTS.map((s, i) => `<button class="bl-it ${i ? "" : "on"}" data-a="ln-sub" data-i="${i}">${av(s.k, 36)}<div style="min-width:0"><div class="t">${s.n}</div><div class="s">${s.s}</div></div></button>`).join("")}
        <div class="hd" style="margin-top:14px"><span>精通之路</span></div>
        ${[["bio", "高一生物速通", "已掌握 12/12"], ["research", "概率论速通 21 天", "从市场加入 · 未开始"]].map((s) => `<button class="bl-it" data-a="toast" data-m="原型只做了“高等数学”"> ${av(s[0], 36)}<div style="min-width:0"><div class="t">${s[1]}</div><div class="s ${s[2].startsWith("已掌握") ? "ok" : ""}">${s[2]}</div></div></button>`).join("")}
        <div class="ln-week"><div class="muted small">本周</div><div><b class="serif" style="font-size:20px">6.5</b> 小时 · 答题 84 道</div></div>
      </aside>

      <main class="bmain">
        <div class="bhead">
          <button class="xbtn" style="margin:0" data-a="go" data-p="learning" aria-label="返回">${ic("back", 18)}</button>
          ${av("calc", 40)}
          <div><div class="nm">高等数学</div><div class="sv">考研数学一 · 大纲确认于 11 月 20 日</div></div>
          <div class="stages" id="ln-stages">${STAGES.map((s) => `<button class="stg ${s.k === LEARN.stage ? "on" : ""}" data-a="ln-stage" data-k="${s.k}"><span class="nm2">${s.n}</span><span class="st ${s.tone}">${s.st}</span></button>`).join("")}</div>
          <button class="xbtn" style="margin:0" data-a="ln-menu" aria-label="更多操作">${ic("dots", 18)}</button><button class="btn" data-a="ln-today">${ic("check", 16)}今天的清单</button>
        </div>
        <div class="bcols">
          <section class="bchat">
            <div class="ch">${av("tutor", 30)}<div><div style="font-weight:600">课程助手</div><div class="muted small">和你一起改大纲、排进度；右边的档案跟着变</div></div></div>
            <div class="msgs" id="ln-msgs">
              <div class="m-me">下周要期中考，第 6 关能不能先做例题、再听讲？</div>
              <div class="m-bot">${av("tutor", 30)}<div class="bd"><div class="who">课程助手</div><div class="tx">可以。我把这一关的学习方式改成“先例题后讲解”：先给你 2 道书上的例题自己试，卡住了再讲。右边「学习方式」刚更新。</div></div></div>
              <div class="m-me">隐函数那块我老是漏乘 y′。</div>
              <div class="m-bot">${av("tutor", 30)}<div class="bd"><div class="who">课程助手</div><div class="tx">看到了，你最近 3 道错题有 2 道是这个原因。我在第 6 关加了一个检查点，专门练“对含 y 的项求导”。</div>
                <div class="askc" id="ln-ask">
                  <div class="row" style="gap:6px;color:var(--sub);font-size:12px">${ic("clock", 13)}待你回答</div>
                  <div class="q">参数方程求导要不要也放进第 6 关？</div>
                  <div class="opts"><button class="opt" data-a="ln-ans" data-v="放进来，一起学">放进来，一起学</button><button class="opt" data-a="ln-ans" data-v="单独成一关">单独成一关</button><button class="opt" data-a="ln-ans" data-v="考完再说">考完再说</button></div>
                </div>
              </div></div>
            </div>
            <div class="composer"><textarea placeholder="继续说，比如：洛必达那关多给几道真题"></textarea><div class="bar"><button class="ibtn" data-a="toast" data-m="原型：选择资料">${ic("layers", 15)}资料</button><span class="muted small">改动会自动存进大纲</span><button class="sendbtn" data-a="toast" data-m="原型：发送" aria-label="发送">${ic("up", 16)}</button></div></div>
          </section>
          <section class="bright" id="ln-right"></section>
        </div>
      </main>
    </div>`;
    this.right();
  },

  right() {
    const box = document.getElementById("ln-right");
    const s = LEARN.stage;
    let inner = "";
    if (s === "outline") {
      inner = `<div class="rtop"><div class="seg"><button class="on">档案</button><button data-a="ln-board">看板</button></div><span class="muted small">每一节都能点开直接改，改动自动保存</span></div>
      <div class="rscroll">
        <div class="prof">${av("calc", 64)}<div><div class="nm">高等数学</div><div class="muted">考研数学一，目标 130 分。先把上册吃透，再进多元和级数。</div>
          <div class="row" style="gap:6px;margin-top:8px"><span class="tag line">精通之路</span><span class="tag ok">已掌握 5/12</span><span class="tag warn">2 道到期</span><span class="tag">预计 12 月 18 日学完上册</span></div></div></div>
        ${this.sec("target", "学习目标", "考研数学一，目标 130 分；先上册，再多元和级数", `<textarea class="ta" rows="3">考研数学一，目标 130 分。先把上册（函数、导数、中值定理、积分）吃透，再进多元和级数。每天 1.5 小时。</textarea>`)}
        ${this.sec("book", "资料", "3 份：同济七版（上册）、真题 2010–2024、我的第 2 章笔记", `<div class="lst">${[["知识库", "高等数学 · 同济七版（上册）", "已索引 412 页"], ["知识库", "考研数学真题 2010–2024", "已索引"], ["笔记", "第 2 章 导数", "12 条"]].map((r) => `<div class="li"><span class="tag">${r[0]}</span>${r[1]}<span class="muted small" style="margin-left:auto">${r[2]}</span></div>`).join("")}</div><button class="btn sm ghost">${ic("plus", 14)}添加资料</button>`)}
        ${this.sec("list", "大纲", "4 个单元 12 关，现在在第 6 关", this.outline(), true)}
        ${this.sec("target", "通过标准", "连续答对 2 次才算掌握；概念题要能用自己的话讲清", `<div class="muted">答对一次不算过。计算题连续答对 2 次；概念题要用自己的话讲清楚，导师判“正确”才放行。也可以点“我已经掌握，直接放行”。</div>`)}
        ${this.sec("sparkle", "学习方式", "第 6 关：先例题后讲解，卡住再讲", `<div class="muted">先给 2 道书上的例题自己试，卡住了再讲；讲完出 3 道检测题。其他关保持“先讲后测”。</div>`, false, true)}
        ${this.sec("clock", "复习计划", "掌握后按遗忘曲线排复习：1、3、7、15 天", `<div class="muted">掌握后的知识点按 1、3、7、15 天安排复习，到期会出现在主页和练习里。复习答错就回到“学习中”。</div>`)}
      </div>`;
    } else if (s === "study") {
      inner = `<div class="rtop"><span style="font-weight:600">第 6 关 · 隐函数与参数方程求导</span><span class="tag">学习中</span><span class="muted small" style="margin-left:auto">先例题后讲解</span></div>
      <div class="rscroll">
        <div class="ln-step"><span class="chk ok">${ic("check", 12, 2.4)}</span><div><b>例题 1</b><div class="muted">e<sup>y</sup> + xy − e = 0，求 dy/dx　·　自己做对了</div></div></div>
        <div class="ln-step"><span class="chk warn">!</span><div><b>例题 2</b><div class="muted">y<sup>5</sup> + 2y − x − 3x<sup>7</sup> = 0，求 x = 0 处导数　·　漏乘 y′，看了讲解</div></div></div>
        <div class="ln-step cur"><span class="spin"></span><div><b>讲解：为什么要乘 y′</b><div class="muted">看到第 2 段</div></div></div>
        <div class="ln-step"><span class="chk wait"></span><div><b>检查点：对含 y 的项求导</b><div class="muted">3 道，刚为你加上</div></div></div>
        <div class="ln-step"><span class="chk wait"></span><div><b>检测题</b><div class="muted">连续答对 2 次过关</div></div></div>
        <button class="btn" style="margin-top:18px" data-a="go" data-p="chat">接着学</button>
      </div>`;
    } else if (s === "review") {
      inner = `<div class="rtop"><span style="font-weight:600">到期复习</span><span class="muted small" style="margin-left:auto">按遗忘曲线</span></div><div class="rscroll">
        ${[["两个重要极限", "第 2 关 · 上次复习 4 天前", "今天到期"], ["无穷小的比较", "第 3 关 · 上次复习 7 天前", "今天到期"], ["极限的定义与性质", "第 1 关", "12 月 4 日"]].map((r, i) => `<div class="hit row"><div style="flex:1"><b style="font-weight:600">${r[0]}</b><div class="muted small">${r[1]}</div></div><span class="tag ${i < 2 ? "warn" : ""}">${r[2]}</span></div>`).join("")}
        <button class="btn" style="margin-top:12px" data-a="go" data-p="practice">开始复习 2 道</button></div>`;
    } else if (s === "wrong") {
      inner = `<div class="rtop"><span style="font-weight:600">未结错题</span><span class="muted small" style="margin-left:auto">复习时“已掌握”才结案</span></div><div class="rscroll">
        ${[["求 y = x<sup>x</sup> 的导数", "错因：把 x<sup>x</sup> 当幂函数求导", "求导法则与高阶导数"], ["由 xy = e<sup>x+y</sup> 求 y′", "错因：漏乘 y′", "隐函数求导"], ["由 x<sup>2</sup> + y<sup>2</sup> = 1 求 (0,1) 处 y′", "错因：没把 y 当成 x 的函数", "隐函数求导"]].map((r) => `<div class="hit"><div style="font-weight:600">${r[0]}</div><div class="muted small" style="margin:3px 0 6px">${r[1]}</div><span class="tag">${r[2]}</span></div>`).join("")}
        <button class="btn" style="margin-top:12px" data-a="go" data-p="practice">去练习里处理</button></div>`;
    } else {
      inner = `<div class="rtop"><span style="font-weight:600">资料</span><button class="btn sm ghost" style="margin-left:auto">${ic("plus", 14)}添加资料</button></div><div class="rscroll">
        ${[["book", "高等数学 · 同济七版（上册）", "知识库 · 412 页 · 已索引"], ["book", "考研数学真题 2010–2024", "知识库 · 15 套 · 已索引"], ["note", "第 2 章 导数", "笔记 · 12 条"]].map((r) => `<div class="hit row">${ic(r[0], 18)}<div style="flex:1"><b style="font-weight:600">${r[1]}</b><div class="muted small">${r[2]}</div></div><button class="ibtn" data-a="go" data-p="read">打开</button></div>`).join("")}</div>`;
    }
    if (s === "outline" && LEARN.board) {
      const cols = [["todo", "未开始"], ["cur", "学习中"], ["ok", "掌握了"]];
      let n = 0; const all = []; OUTLINE.forEach((u) => u.items.forEach((it) => { n += 1; all.push({ ...it, n, u: u.u }); }));
      inner = `<div class="rtop"><div class="seg"><button data-a="ln-board">档案</button><button class="on">看板</button></div><span class="muted small">按状态分列，点卡片可标记掌握或重新评估</span></div>
        <div class="rscroll ln-board">${cols.map((c) => `<div class="ln-col"><div class="ln-ch">${c[1]}<span class="muted small">${all.filter((x) => x.st === c[0]).length}</span></div>${all.filter((x) => x.st === c[0]).map((x) => `<button class="ln-kc" data-a="ln-kcard" data-t="${x.t}" data-st="${x.st}"><div class="muted small">第 ${x.n} 关 · ${x.u}</div><div style="font-weight:600">${x.t}</div></button>`).join("")}</div>`).join("")}</div>`;
    }
    box.innerHTML = inner;
  },

  sec(icon, t, sum, body, open, fresh) {
    return `<div class="sec ${open ? "open" : ""} ${fresh ? "fresh" : ""}">
      <button class="sec-h" data-a="ln-sec"><span class="ic">${ic(icon, 16)}</span><span class="sec-t">${t}</span><span class="sec-sum">${sum}</span>${fresh ? '<span class="fresh-tag">刚更新</span>' : ""}<span class="chev">${ic("chev", 16)}</span></button>
      <div class="sec-b">${body}</div></div>`;
  },

  outline() {
    const name = { ok: "掌握了", cur: "学习中", todo: "未开始" };
    let n = 0;
    return `<div class="ln-ol">${OUTLINE.map((u) => `<div class="ln-unit"><div class="ln-uh"><span>${u.u}</span><span class="muted small">${u.items.filter((x) => x.st === "ok").length}/${u.items.length}</span></div>
      ${u.items.map((it) => { n += 1; return `<div class="ln-node ${it.st}"><span class="ln-dot"></span><span class="ln-n">第 ${n} 关</span><span style="flex:1">${it.t}</span><span class="tag ${it.st === "ok" ? "ok" : it.st === "cur" ? "warn" : ""}">${name[it.st]}</span></div>`; }).join("")}</div>`).join("")}</div>
      <div class="row"><button class="btn sm ghost">${ic("plus", 14)}添加单元</button><button class="btn sm ghost">${ic("edit", 14)}我自己写</button></div>`;
  },
};

Object.assign(HANDLERS, {
  "ln-board": () => { LEARN.board = !LEARN.board; PAGES.learn.right(); },
  "ln-kcard": (b) => openModal(`<h3>${b.dataset.t}</h3><p class="muted">现在：${{ ok: "掌握了", cur: "学习中", todo: "未开始" }[b.dataset.st]}</p>
    <div class="more-grid" style="grid-template-columns:1fr">${b.dataset.st === "ok" ? `<button class="more-it" data-a="toast" data-m="已标为待重新评估，下次复习会先测一下">${ic("refresh", 17)}<span><b>待重新评估</b><br><span class="muted small">觉得有点忘了，下次先测</span></span></button>` : `<button class="more-it" data-a="toast" data-m="已标记掌握，直接放行">${ic("check", 17)}<span><b>我已经掌握，直接放行</b><br><span class="muted small">跳过讲解和检测，记为“已标记掌握”</span></span></button><button class="more-it" data-a="go" data-p="chat">${ic("chat", 17)}<span><b>开始这一关</b><br><span class="muted small">带着科目上下文进入学习会话</span></span></button>`}</div>`),
  "ln-menu": () => openModal(`<h3>高等数学 · 更多操作</h3><div class="more-grid">${[["edit", "编辑模块", "改单元名、调整关的顺序", "toast:原型：进入编辑模块"], ["plus", "添加模块", "让导师补一个单元", "toast:原型：添加模块"], ["pen", "我自己写模块", "手写一个单元和若干关", "toast:原型：手写模块"], ["chat", "新建科目聊天", "带着这门课的资料开一个对话", "go:chat"], ["upload", "发布给学习者", "把这条路径上架到市场，你是作者", "go:market"], ["refresh", "重置进度", "所有关回到未开始，作答历史保留", "reset"]].map((x) => `<button class="more-it" ${x[3].startsWith("toast:") ? `data-a="toast" data-m="${x[3].slice(6)}"` : x[3].startsWith("go:") ? `data-a="go" data-p="${x[3].slice(3)}"` : 'data-a="ln-reset"'}>${ic(x[0], 17)}<span><b>${x[1]}</b><br><span class="muted small">${x[2]}</span></span></button>`).join("")}</div>
    <div class="mfoot"><button class="btn danger" style="margin-right:auto" data-a="ln-del">删除主题</button><button class="btn ghost" data-a="close">关闭</button><button class="btn ghost" data-a="toast" data-m="已归档，可在学习空间恢复">归档科目</button></div>`, true),
  "ln-reset": () => confirmBox("重置“高等数学”的进度？", "12 关都回到“未开始”，作答历史和错题保留。", "重置", () => toast("进度已重置")),
  "ln-del": () => confirmBox("删除“高等数学”？", "大纲、进度和科目下的对话分组都会删除，资料和笔记保留。不能恢复。", "删除", () => toast("已删除（原型不会真的删）")),
  "ln-sec": (b) => b.closest(".sec").classList.toggle("open"),
  "ln-stage": (b) => {
    LEARN.stage = b.dataset.k;
    document.querySelectorAll("#ln-stages .stg").forEach((x) => x.classList.toggle("on", x === b));
    PAGES.learn.right();
  },
  "ln-sub": (b) => {
    document.querySelectorAll("#pg-learn .bl-it").forEach((x) => x.classList.toggle("on", x === b));
    if (b.dataset.i !== "0") toast("原型只做了“高等数学”的内容");
  },
  "ln-ans": (b) => {
    if (LEARN.asked) return;
    LEARN.asked = true;
    const c = document.getElementById("ln-ask");
    c.classList.add("done");
    b.classList.add("on");
    c.querySelector(".row").innerHTML = `${ic("check", 13)}已回答`;
    const msgs = document.getElementById("ln-msgs");
    msgs.insertAdjacentHTML("beforeend", `<div class="m-me rise">${b.dataset.v}</div>
      <div class="m-bot rise">${av("tutor", 30)}<div class="bd"><div class="who">课程助手</div><div class="tx">好，已更新大纲：${b.dataset.v === "单独成一关" ? "参数方程求导拆成第 7 关，后面顺延，总共 13 关。" : b.dataset.v === "考完再说" ? "参数方程先挂在待定，考完提醒你。" : "第 6 关加上参数方程的 2 道例题，预计多花 20 分钟。"}右边「大纲」刚更新。</div></div></div>`);
    msgs.scrollTop = msgs.scrollHeight;
    if (LEARN.stage === "outline") {
      const secs = document.querySelectorAll("#ln-right .sec");
      const ol = secs[2];
      ol.classList.add("fresh", "open");
      if (!ol.querySelector(".fresh-tag")) ol.querySelector(".chev").insertAdjacentHTML("beforebegin", '<span class="fresh-tag">刚更新</span>');
    }
    toast("大纲已更新并自动保存");
  },
  "ln-today": () => openDrawer(document.getElementById("pg-learn"), `<div class="dh">${av("calc", 40)}<div><div class="serif" style="font-size:19px">今天的清单</div><div class="muted small">高等数学 · 和课程助手用同一份排序</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
    <div class="db"><div class="launch">
      ${[["ok", "资料已就绪", "3 份资料都已索引，回答会带页码"], ["warn", "复习 2 道到期题", "两个重要极限、无穷小的比较 · 约 6 分钟", "practice", "去复习"], ["warn", "处理 3 道未结错题", "其中 2 道是“漏乘 y′”", "practice", "去处理"], ["", "继续第 6 关", "隐函数与参数方程求导 · 看到讲解第 2 段", "chat", "接着学"], ["", "下一个单元：微分中值定理", "第 6 关过了再开", "", ""]].map((r) => `<div class="lc ${r[0]}"><span class="ck">${r[0] === "ok" ? ic("check", 15, 2.4) : r[0] === "warn" ? "!" : ""}</span><div style="flex:1"><div class="t">${r[1]}</div><div class="d">${r[2]}</div></div>${r[3] ? `<div class="rt"><button class="btn sm ${r[0] ? "" : "ghost"}" data-a="go" data-p="${r[3]}">${r[4]}</button></div>` : ""}</div>`).join("")}
    </div></div>`),
  "ln-newsub": () => openModal(`<h3>新建科目</h3><p class="muted">科目把资料、大纲、精通之路和对话放在一起。</p>
    <div class="fld"><label>科目名称 <b>*</b></label><input class="inp" placeholder="比如：概率论与数理统计"></div>
    <div class="fld"><label>想学到什么程度</label><textarea class="ta" rows="2" placeholder="比如：考研数学一，能做真题的中档题"></textarea></div>
    <div class="fld"><label>手上有什么</label><div class="opts"><button class="opt on">教材或讲义</button><button class="opt">已有精通之路</button><button class="opt">什么都没有，先和导师聊</button></div></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">创建并和导师定大纲</button></div>`),
});
