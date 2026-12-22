"use strict";
/* ===== 5 练习 · 错题复习：今日复习一题一题过，右边看这道题的来历和掌握证据 ===== */
const REVIEW = [
  {subject:"高等数学", title:"两个重要极限", question:"求极限　lim<sub>x→0</sub> (1 + 2x)<sup>1/x</sup>",
    choices:["1","e","e<sup>2</sup>","2"], answer:2, why:"(1 + 2x)<sup>1/x</sup> = [(1 + 2x)<sup>1/(2x)</sup>]<sup>2</sup> → e<sup>2</sup>。"},
  {subject:"高等数学", title:"无穷小的比较", question:"当 x → 0 时，1 − cos x 与哪一项等价？",
    choices:["x","x² / 2","2x²","sin x"], answer:1, why:"1 − cos x = 2sin²(x / 2)，而 sin(x / 2) 与 x / 2 等价。"},
  {subject:"线性代数", title:"行列式按行展开", question:"按第 2 行展开，哪一列的代数余子式取正号？",
    choices:["第 1 列","第 2 列","第 3 列","全部"], answer:1, why:"余子式前的符号是 (−1)ⁱ⁺ʲ。第 2 行的符号依次为负、正、负。"},
];
const MISTAKES = [
  {subject:"高等数学",title:"求导法则",question:"求 y = x<sup>x</sup> 的导数（x > 0）",choices:["xᵡ","xᵡ(1 + ln x)","xᵡ ln x","x"],answer:1,why:"取对数得到 ln y = x ln x，所以 y′ / y = 1 + ln x。",misses:2},
  {subject:"高等数学",title:"隐函数求导",question:"由 xy = e<sup>x+y</sup> 求 y′",choices:["−y / x","y / x","(eˣ⁺ʸ − y) / (x − eˣ⁺ʸ)","eˣ⁺ʸ"],answer:2,why:"两边对 x 求导得 y + xy′ = eˣ⁺ʸ(1 + y′)，再把含 y′ 的项移到左边。",misses:1},
  {...REVIEW[2],misses:1},
  {subject:"考研英语",title:"阅读 Unit 3",question:"Calling him back was difficult. 这句话的主语是什么？",choices:["Calling him back","him","back","difficult"],answer:0,why:"动名词短语 Calling him back 整体作主语，was 是系动词。",misses:1},
];
const PR = { tab: location.hash==="#wrong"?"wrong":"today", pick:null, done:false, single:null,...reviewState() };
const requestedQuestion=location.hash==="#linear"?2:Number(new URLSearchParams(location.search).get("question")??-1);
if(PR.queue.includes(requestedQuestion))PR.queue=[requestedQuestion,...PR.queue.filter(i=>i!==requestedQuestion)];

PAGES.practice = {
  render(el) {
    el.innerHTML = `${topnav("practice")}
    <div class="bwrap">
      <aside class="side pr-side">
        <div class="g">练习</div>
        ${[["today", "clock", "今日复习", "3"], ["bank", "list", "题库", "128"], ["wrong", "flag", "错题", "4"], ["sets", "cards", "练习集", "2"], ["stats", "chart", "练习统计", ""]].map((t) => `<button class="${t[0] === PR.tab ? "on" : ""}" data-a="pr-tab" data-k="${t[0]}">${ic(t[1], 16)}<span style="flex:1">${t[2]}</span>${t[3] ? `<span class="muted small">${t[3]}</span>` : ""}</button>`).join("")}
        <div class="pr-scope"><div class="muted small">复习范围</div><select class="inp" style="height:34px;margin-top:6px"><option>全部科目</option><option>只看高等数学</option><option>全部学习空间</option></select></div>
        <button class="btn ghost sm" style="margin:14px 12px 0;width:calc(100% - 24px)" data-a="pr-import">${ic("upload", 14)}导入题目</button>
      </aside>
      <main class="main pr-main" id="pr-main"></main>
    </div>`;
    this.main();
  },

  main() {
    const box = document.getElementById("pr-main");
    const {day,queue,passed,attempts}=PR;
    studySave("study.review",{day,queue,passed,attempts});
    document.querySelector('.pr-side [data-k=today] .small').textContent=queue.length;
    if(PR.tab==="today"&&queue.length){
      const question=REVIEW[queue[0]];
      rememberStudy("practice",question.title,`${question.subject} · 还剩 ${queue.length} 题`);
    }
    box.scrollTop=0;
    if (PR.tab !== "today" && !PR.single) {
      const t = { bank: "题库", wrong: "错题", sets: "练习集", stats: "练习统计" }[PR.tab];
      const rows = PR.tab === "sets"
        ? [["英语一阅读真题 2010–2024", "最好成绩 14 / 20", "再做一次"], ["高数每日一题 · 12 月", "共 31 题 · 还没交卷", "开始"]]
        : MISTAKES.map(q=>[q.question,`${q.subject} · ${q.title} · 错 ${q.misses} 次`,"练一次"]);
      box.innerHTML = `<div class="ph"><h1>${t}</h1><span class="muted">${PR.tab === "stats" ? "近 30 天" : "所有地方做过的题都会汇到这里"}</span></div>
        ${PR.tab === "stats" ? `<div class="grid2" style="grid-template-columns:repeat(4,1fr)">${[["84", "本周答题"], ["71%", "正确率"], ["12", "错题已结案"], ["5", "知识点掌握"]].map((s) => `<div class="stat"><div class="n">${s[0]}</div><div class="muted small">${s[1]}</div></div>`).join("")}</div>
          <div class="card" style="margin-top:16px;padding:20px"><div style="font-weight:600;margin-bottom:12px">每天答题数</div><div class="pr-bars">${[6, 12, 9, 0, 14, 11, 18, 7, 10, 15, 13, 9, 16, 12].map((v) => `<i style="height:${v * 6 + 4}px"></i>`).join("")}</div></div>`
        : rows.map(([question,source,action],i)=>`<div class="desk-row"><div><b>${question}</b><small>${source}</small></div>
          <button style="margin-left:auto;flex:none" class="btn sm ghost" ${PR.tab==="sets"?'data-a="go" data-p="practice-sets"':`data-a="pr-single" data-i="${i}"`}>${PR.tab==="sets"?"去练习集":action}</button></div>`).join("")}`;
      return;
    }
    if(!PR.single && !PR.queue.length) {
      // Open mistakes lead: one made today is not due until tomorrow, so a bare
      // "done" would hide it from the learner who just got it wrong.
      box.innerHTML=MISTAKES.length?`<section class="pr-card card" style="text-align:center"><span style="color:var(--bad)">${ic("flag",26)}</span>
        <h1 class="serif">还有 ${MISTAKES.length} 道题没做对</h1>
        <p>今天到期的 3 道复习做完了（答对 ${PR.passed} 道）。趁还记得，现在先把没做对的过一遍；它们也会按复习计划再回来。</p>
        <div class="row" style="gap:10px;justify-content:center"><button class="btn" data-a="pr-single" data-i="0">现在过一遍</button>
        <button class="btn ghost" data-a="pr-tab" data-k="wrong">查看错题</button></div>
        <p class="muted small">下次复习：明天</p></section>`
      :`<section class="pr-card card"><h1 class="serif">今天的复习做完了</h1>
        <p>完成 3 道题，答对 ${PR.passed} 道，作答 ${PR.attempts} 次。</p>
        <div class="row" style="gap:10px"><button class="btn ghost" data-a="pr-restart">再练一轮</button></div></section>`;
      return;
    }
    const current=PR.single || REVIEW[PR.queue[0]];
    const number=4-PR.queue.length;
    const help=new URLSearchParams({draft:`我在练习${current.subject}的「${current.title}」，请给我一个提示。\n${current.question.replace(/<sup>/g,"^").replace(/<[^>]*>/g,"")}`});
    document.querySelector(".mentor-link").href=`chat.html#${help}`;
    box.innerHTML = `<div class="pr-grid">
      <section class="pr-card card">
        ${PR.single?`<div class="pr-top"><button class="ibtn" data-a="pr-tab" data-k="${PR.tab}">${ic("back",16)}返回${PR.tab==="bank"?"题库":"错题"}</button>${current.title}</div>`:
          `<div class="pr-top"><span class="tag warn">到期复习</span><span class="muted small">今日复习 ${number} / 3 · ${current.subject} · ${current.title}</span><div class="prog" style="margin-left:auto;width:140px"><i style="width:${number/3*100}%"></i></div></div>`}
        <div class="pr-q">${current.question}</div>
        <div class="pr-opts" id="pr-opts">${current.choices.map((o, i) => `<button class="opt pr-opt" data-a="pr-pick" data-i="${i}"><span class="pr-l">${String.fromCharCode(65 + i)}</span><span>${o}</span></button>`).join("")}</div>
        <div class="pr-ft" id="pr-ft">
          <button class="btn dis" disabled id="pr-sub" data-a="pr-submit">提交并查看答案</button>
          ${!PR.single&&PR.queue.length>1?'<button class="btn ghost" data-a="pr-again">暂时跳过</button>':""}
        </div>
        <div id="pr-res"></div>
      </section>
      ${PR.single?`<aside class="pr-aside"><div class="pr-box card">${current.subject} · ${current.title}<p>此前答错 ${current.misses} 次</p></div></aside>`:`
      <section class="pr-next">
        <div class="pr-h" style="margin:0 0 8px">接下来</div>
        ${PR.queue.slice(1).map(id=>`<div class="pr-ni">${av(id===2?"linear":"calc",28)}${REVIEW[id].title}<span class="muted small">${REVIEW[id].subject}</span></div>`).join("")}
        <button class="ibtn" data-a="pr-tab" data-k="wrong">查看待订正的错题${ic("chev",14)}</button>
      </section>

      <aside class="pr-aside">
        ${PR.queue[0]!==0?`<div class="card pr-box"><div class="pr-h">${current.subject}</div><b>${current.title}</b><p>本轮还剩 ${PR.queue.length} 题</p></div>`:`
        <div class="card pr-box"><div class="pr-h">这道题的来历</div>
          <div class="row" style="gap:10px">${av("calc", 34)}<div><div style="font-weight:600">精通之路 · 第 2 关</div><div class="muted small">高等数学 › 函数、极限与连续</div></div></div>
          <div class="pr-tl">
            <div class="pr-ti bad"><span></span><div><b>11 月 20 日 · 答错</b><div class="muted small">把 1/x 当常数直接代入</div></div></div>
            <div class="pr-ti ok"><span></span><div><b>11 月 26 日 · 答对</b><div class="muted small">复习 1 次</div></div></div>
            <div class="pr-ti cur"><span></span><div><b>今天 · 第 2 次复习</b><div class="muted small">再答对就结案</div></div></div>
          </div>
        </div>
        <div class="card pr-box"><div class="pr-h">知识点掌握</div>
          <div class="row" style="justify-content:space-between"><b style="font-weight:600">两个重要极限</b><span class="tag ok">掌握了</span></div>
          <div class="pr-ev">${["对", "错", "对", "对", ""].map((x) => `<i class="${x === "对" ? "ok" : x === "错" ? "bad" : ""}">${x}</i>`).join("")}</div>
          <div class="muted small">最近 4 次作答 3 次对。</div>
        </div>`}
      </aside>`}
    </div>`;
  },
};

Object.assign(HANDLERS, {
  "pr-single": b => {
    PR.single=MISTAKES[+b.dataset.i];
    PR.pick=null; PR.done=false;
    PAGES.practice.main();
  },
  "pr-tab": (b) => {
    if(!PR.single && PR.tab===b.dataset.k) return;
    PR.single=null;
    PR.tab = b.dataset.k;
    PR.done = false; PR.pick = null;
    document.querySelectorAll(".pr-side button[data-k]").forEach((x) => x.classList.toggle("on", x.dataset.k === PR.tab));
    PAGES.practice.main();
  },
  "pr-pick": (b) => {
    if (PR.done) return;
    PR.pick = +b.dataset.i;
    document.querySelectorAll(".pr-opt").forEach((x) => x.classList.toggle("on", x === b));
    document.getElementById("pr-sub").classList.remove("dis");
    document.getElementById("pr-sub").disabled = false;
  },
  "pr-submit": () => {
    if (PR.pick === null || PR.done) return;
    PR.done = true;
    const current=PR.single || REVIEW[PR.queue[0]];
    const ok = PR.pick === current.answer;
    if(!PR.single) PR.attempts++;
    document.querySelectorAll(".pr-opt").forEach((x, i) => { if (i === current.answer) x.classList.add("right"); else if (i === PR.pick) x.classList.add("wrong"); });
    document.getElementById("pr-ft").style.display = "none";
    document.getElementById("pr-res").innerHTML = `<div class="pr-result ${ok ? "ok" : "bad"} rise">
      <div class="row" style="gap:8px"><span class="tag ${ok ? "ok" : "bad"}">${ok ? "答对了" : "还差一点"}</span><span class="muted small">${ok ? "这道错题达到结案条件" : "错因已记下，这道题留在错题里"}</span></div>
      <div class="pr-sol"><div class="muted small">解析</div>
        <div>${current.why}</div>
        ${!ok&&current===REVIEW[0]&&PR.pick===1?`<div class="hm-why" style="margin-top:10px">${ic("flag",15)}指数是 1/x，是 1/(2x) 的两倍，所以要平方。</div>`:""}
      </div>
      <div class="row" style="gap:8px;margin-top:16px">
        ${PR.single?`<button class="btn" data-a="pr-tab" data-k="${PR.tab}">返回列表</button><button class="btn ghost" data-a="pr-single" data-i="${MISTAKES.indexOf(current)}">再练一次</button>`:
         ok ? `<button class="btn" data-a="pr-next">${PR.queue.length===1?"查看本轮结果":"下一题"}</button><button class="btn ghost" data-a="pr-again">本轮再练一次</button>`
        : `<button class="btn" data-a="pr-again">本轮再练一次</button><button class="btn ghost" data-a="pr-next">稍后再练</button><a class="btn ghost" href="${document.querySelector(".mentor-link").href}">问导师</a>`}
        ${PR.single?"":`<span class="muted small" style="margin-left:auto">本轮已作答 ${PR.attempts} 次</span>`}
      </div></div>`;
    toast(ok ? "错题已结案，历史记录保留" : "已记下错因，明天再练", ok);
  },
  "pr-again": () => {
    PR.queue.push(PR.queue.shift());
    PR.done=false; PR.pick=null; PAGES.practice.main();
    if(PR.queue.length>1) toast("这道题放到本轮最后再出一次");
  },
  "pr-next": () => {
    if(PR.pick===REVIEW[PR.queue.shift()].answer) PR.passed++;
    PR.done=false; PR.pick=null; PAGES.practice.main();
  },
  "pr-restart": () => {
    Object.assign(PR,{queue:[0,1,2],passed:0,attempts:0});
    PAGES.practice.main();
  },
  "pr-import": () => openModal(`<h3>导入题目</h3><p class="muted">用表格导入自己的题，导入后可以挂到科目和知识点上。</p>
    <div class="rd-drop">${ic("upload", 22)}<div>拖 Excel 或 CSV 到这里</div></div>
    <div class="mfoot"><button class="btn ghost" data-a="toast" data-m="原型：下载模板" style="margin-right:auto">下载模板</button><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">导入</button></div>`),
});
