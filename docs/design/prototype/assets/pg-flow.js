"use strict";
/* ===== 6 主流程演示：从新建精通目标到排上复习，按“下一步”逐步推进 ===== */
const FLOW = { i: 0 };

const FSTEPS = [
  { n: "写目标、选资料" },
  { n: "导师先读资料再问" },
  { n: "起草大纲" },
  { n: "开始第一关" },
  { n: "答错，诊断错因" },
  { n: "排上复习" },
];

PAGES.flow = {
  render(el) {
    if(location.hash!=="#example")return this.plan(el);
    el.innerHTML = `${topnav("learning")}
    <div class="fl-bar">
      <div class="fl-steps" id="fl-steps"></div>
      <div class="row" style="margin-left:auto;gap:8px"><button class="btn ghost sm" data-a="fl-reset">${ic("refresh", 14)}从头演示</button><button class="btn sm" id="fl-next" data-a="fl-next">下一步</button></div>
    </div>
    <div class="bcols" style="padding-top:12px">
      <section class="bchat" style="width:520px">
        <div class="ch">${av("tutor", 30)}<div><div style="font-weight:600">导师</div><div class="muted small">新建精通目标 · 线性代数</div></div></div>
        <div class="msgs" id="fl-msgs"></div>
        <div class="composer"><textarea placeholder="也可以直接打字回答导师"></textarea><div class="bar"><span class="muted small">演示按“下一步”推进</span><button class="sendbtn" data-a="fl-next" aria-label="发送">${ic("up", 16)}</button></div></div>
      </section>
      <section class="bright"><div class="rtop"><span style="font-weight:600">精通目标档案</span><span class="muted small" id="fl-rsub">随对话逐步填写</span></div><div class="rscroll" id="fl-right"></div></section>
    </div>`;
    this.draw();
  },

  plan(el){
    el.innerHTML=`${topnav("learning")}<main class="pbody lesson-body">
      <div class="lesson-grid plan-builder">
        <form id="make-plan">
          <h1>你想学到什么程度？</h1>
          <label class="fld">学习主题<input class="inp" name="topic" maxlength="100" required placeholder="比如，从头学线性代数"></label>
          <label class="fld">希望自己能做到<input class="inp" name="goal" maxlength="180" placeholder="比如，能独立解出一道特征值真题"></label>
          <fieldset><legend>目前的基础</legend>
            ${["刚开始","了解一些","想查漏补缺"].map((label,i)=>`<label><input type="radio" name="level" value="${label}" ${i===0?"checked":""}>${label}</label>`).join("")}
          </fieldset>
          <fieldset><legend>每次想学多久？</legend>
            ${[10,25,45].map(n=>`<label><input type="radio" name="minutes" value="${n}" ${n===25?"checked":""}>${n} 分钟</label>`).join("")}
          </fieldset>
          <button class="btn" type="submit">保存到我的学习${ic("chev",16)}</button>
        </form>
        <aside><h2>第一节安排</h2><ol id="session-outline"></ol>
          <a href="mastery-new.html#example" data-example>${ic("play",16)}看线性代数示例</a></aside>
      </div></main>`;
    const form=el.querySelector("form");
    const topic=form.elements.topic;
    topic.value=new URLSearchParams(location.search).get("topic")||"";
    const outline=()=>{
      const minutes=Number(form.elements.minutes.value);
      const intro=Math.floor(minutes/5);
      const step={"刚开始":"认识一个核心概念","了解一些":"回想已经会的内容","想查漏补缺":"先试一道题找薄弱点"}[form.elements.level.value];
      const actions=[step,"拆解一个例子","独立练习并核对"];
      el.querySelector("ol").innerHTML=actions.map((s,i)=>`<li>${s}<small>${[intro,minutes-3*intro,2*intro][i]} 分钟</small></li>`).join("");
      return actions;
    };
    outline();
    form.onchange=outline;
    form.onsubmit=e=>{
      e.preventDefault();
      if(!topic.value.trim())return topic.focus();
      const plan=Object.fromEntries(new FormData(form));
      plan.topic=topic.value.trim();
      plan.actions=outline();
      try{
        const plans=JSON.parse(sessionStorage.getItem("study.plans")||"[]");
        sessionStorage.setItem("study.plans",JSON.stringify([plan,...plans.filter(p=>p.topic!==plan.topic)]));
        location.href="learning.html#plan";
      }catch{toast("无法在此浏览器保存学习计划",false);}
    };
    el.querySelector("[data-example]").onclick=e=>{
      e.preventDefault();location.hash="example";location.reload();
    };
  },

  draw() {
    const i = FLOW.i;
    document.getElementById("fl-steps").innerHTML = FSTEPS.map((s, k) => `<button class="fl-st ${k < i ? "done" : k === i ? "on" : ""}" data-a="fl-jump" data-i="${k}"><span class="fl-n">${k < i ? ic("check", 12, 2.6) : k + 1}</span>${s.n}</button>`).join('<span class="fl-line"></span>');
    const nb = document.getElementById("fl-next");
    nb.textContent = i >= FSTEPS.length - 1 ? "演示完成" : "下一步";
    nb.classList.toggle("dis", i >= FSTEPS.length - 1);

    const me = (t) => `<div class="m-me">${t}</div>`;
    const bot = (t, extra = "") => `<div class="m-bot">${av("tutor", 30)}<div class="bd"><div class="who">导师</div><div class="tx">${t}</div>${extra}</div></div>`;
    const M = [
      me("我想把线性代数学到能做考研真题中档题的程度。资料用《线性代数（同济第六版）》。"),
      bot("我先翻了你选的教材，前 5 章是考研数学一的重点。开始排之前想问清四件事：", `<div class="askc done"><div class="fl-qs">
        ${[["现在的基础", "学过一遍，行列式和矩阵还行，向量组很乱"], ["这条路线怎么定位", "考前系统过一遍，重在做题"], ["每天多少时间", "1 小时"], ["希望怎么教", "先讲后测，错了讲为什么"]].map((q) => `<div class="fl-q"><div class="muted small">${q[0]}</div><div class="opt on">${q[1]}</div></div>`).join("")}
      </div></div>`),
      bot("大纲起草好了，9 关，右边能直接改。向量组放在了第 4–6 关、给了最多的时间，因为你说那里最乱；行列式只留 1 关快速复习。", `<div class="mact"><button class="btn sm">确认大纲</button><button class="btn sm ghost">我想调整</button></div>`),
      me("确认，开始第一关。") + bot("第 1 关：行列式的计算。先讲按行展开，再出 3 道题。<br><br>按第 i 行展开：D = a<sub>i1</sub>A<sub>i1</sub> + a<sub>i2</sub>A<sub>i2</sub> + … ，其中 A<sub>ij</sub> = (−1)<sup>i+j</sup>M<sub>ij</sub>。"),
      bot("你在第 2 题把 (−1)<sup>i+j</sup> 的 i、j 写反了，第 2 行第 1 列的符号应该是负的。这不是不会算，是符号规则没记牢。", `<div class="verdict"><b>错因已记下</b>：代数余子式符号记反。这道题进了错题，第 1 关先不过，再练 2 道同类题。</div>`),
      bot("这两道都对了，第 1 关过关。按遗忘曲线，1 天、3 天、7 天后各复习一次，到期会出现在主页和练习里。", `<div class="mact"><button class="btn sm" data-a="go" data-p="learn">去科目页看全貌</button><button class="btn sm ghost" data-a="go" data-p="practice">看练习</button></div>`),
    ];
    const msgs = document.getElementById("fl-msgs");
    // 一步可能包含多条消息，只有向前推进时新增的对话才浮现。
    const previous = Number(msgs.dataset.step ?? -1);
    if (i > previous) {
      const start = msgs.children.length;
      msgs.insertAdjacentHTML("beforeend", M.slice(previous + 1, i + 1).join(""));
      if (previous >= 0) Array.from(msgs.children).slice(start).forEach(el => el.classList.add("rise"));
    } else if (i < previous) {
      msgs.innerHTML = M.slice(0, i + 1).join("");
    }
    msgs.dataset.step = i;
    msgs.scrollTop = msgs.scrollHeight;

    const units = [["行列式的计算", "1 关 · 快速复习"], ["矩阵运算与逆矩阵", "2 关"], ["向量组的线性相关性", "3 关 · 重点"], ["线性方程组", "2 关"], ["特征值与相似对角化", "1 关"]];
    const right = document.getElementById("fl-right");
    right.innerHTML = `
      <div class="prof">${av("linear", 60)}<div><div class="nm">线性代数</div><div class="muted">能做考研真题的中档题</div>
        <div class="row" style="gap:6px;margin-top:8px"><span class="tag line">精通之路</span>${i >= 2 ? '<span class="tag ok">大纲 9 关</span>' : '<span class="tag">大纲待定</span>'}${i >= 5 ? '<span class="tag ok">已掌握 1/9</span>' : ""}</div></div></div>
      ${this.row("target", "目标", "能做考研真题的中档题，每天 1 小时", i >= 0)}
      ${this.row("book", "资料", "《线性代数（同济第六版）》第 1–5 章", i >= 0)}
      ${this.row("user", "你的情况", i >= 1 ? "学过一遍；向量组最乱；先讲后测" : "导师还没问", i >= 1, i === 1)}
      <div class="sec ${i >= 2 ? "open" : "empty"} ${i === 2 ? "fresh" : ""}"><div class="sec-h"><span class="ic">${ic("list", 16)}</span><span class="sec-t">大纲</span><span class="sec-sum">${i >= 2 ? "5 个单元 9 关" : "等导师问完再起草"}</span>${i === 2 ? '<span class="fresh-tag">刚起草</span>' : ""}</div>
        ${i >= 2 ? `<div class="sec-b">${units.map((u, k) => `<div class="ln-node ${k === 0 ? (i >= 5 ? "ok" : i >= 3 ? "cur" : "") : ""}"><span class="ln-dot"></span><span style="flex:1">${u[0]}</span><span class="muted small">${u[1]}</span>${k === 0 && i >= 3 ? `<span class="tag ${i >= 5 ? "ok" : "warn"}">${i >= 5 ? "掌握了" : "学习中"}</span>` : ""}</div>`).join("")}</div>` : ""}
      </div>
      ${this.row("flag", "错题", i >= 4 ? "1 道：代数余子式符号记反" : "还没有", i >= 4, i === 4)}
      ${this.row("clock", "复习计划", i >= 5 ? "第 1 关：12 月 2 日、4 日、8 日" : "过关后自动排", i >= 5, i === 5)}`;
  },

  row(icon, t, sum, filled, fresh) {
    return `<div class="sec ${filled ? "" : "empty"} ${fresh ? "fresh" : ""}"><div class="sec-h"><span class="ic">${ic(icon, 16)}</span><span class="sec-t">${t}</span><span class="sec-sum">${sum}</span>${fresh ? '<span class="fresh-tag">刚更新</span>' : ""}</div></div>`;
  },
};

Object.assign(HANDLERS, {
  "fl-next": () => { if (FLOW.i < FSTEPS.length - 1) { FLOW.i += 1; PAGES.flow.draw(); } },
  "fl-reset": () => { FLOW.i = 0; PAGES.flow.draw(); },
  "fl-jump": (b) => { FLOW.i = +b.dataset.i; PAGES.flow.draw(); },
});
