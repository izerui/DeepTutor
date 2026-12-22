"use strict";
/* ===== 个性化学习枢纽：该做的事、我的科目、精通之路地图、最近活动、选择学习方式 ===== */
const LG = {
  map: "normal", // normal | empty | loading | error（原型开关）
  showArch: false,
  menu: -1,
  subs: SUBJECTS.map((s) => ({ ...s, desc: { calc: "考研数学一，目标 130 分", linear: "考研数学一 · 线代部分", eng: "英语一，阅读拿满" }[s.k], next: { calc: ["warn", "到期复习 2 道", "practice", "开始复习"], linear: ["warn", "到期复习 1 道", "practice", "开始复习"], eng: ["bad", "处理 1 道未结错题", "practice", "逐题过一遍"] }[s.k] })),
  arch: [{ k: "research", n: "概率论（暑期预习）", s: "精通之路 4/10 关 · 9 月归档" }],
};

/* 知识点状态 */
const LG_ST = {
  ok: ["掌握了", "ok"],
  mark: ["已标记掌握", "ok"],
  cur: ["学习中", "warn"],
  re: ["待重新评估", "bad"],
  todo: ["未开始", ""],
};

const LG_TOPICS = [
  { k: "calc", n: "高等数学 · 考研数学一", src: "我的科目 · 资料 3 份", units: [["ok", "ok", "mark"], ["ok", "re", "cur"], ["todo", "todo", "todo"], ["todo", "todo", "todo"]], names: OUTLINE.flatMap((u) => u.items.map((x) => x.t)), next: "隐函数与参数方程求导", act: ["learn", "继续学习"], rev: 2 },
  { k: "linear", n: "线性代数 · 行列式专项", src: "我是作者 · v2 已发布给学习者 · 38 人在学", units: [["ok", "ok"], ["ok", "cur"], ["todo", "todo"]], names: ["行列式的定义", "行列式的性质", "按行（列）展开", "范德蒙德行列式", "克拉默法则", "行列式综合题"], next: "范德蒙德行列式", act: ["learn", "继续学习"], rev: 1, author: true },
  { k: "bio", n: "高一生物速通", src: "我的科目（已结课）", units: [["ok", "ok", "ok", "ok"], ["ok", "ok", "re", "ok"], ["ok", "ok", "ok", "ok"]], names: ["细胞学说", "细胞中的元素", "水和无机盐", "糖类与脂质", "蛋白质", "核酸", "细胞膜", "细胞器", "细胞核", "物质跨膜运输", "酶", "ATP"], next: "复习：细胞器（待重新评估）", act: ["practice", "开始复习"], rev: 1 },
  { k: "research", n: "概率论速通 21 天", src: "从学习市场加入 · 作者 林老师", units: [["todo", "todo", "todo", "todo", "todo"], ["todo", "todo", "todo", "todo", "todo", "todo"], ["todo", "todo", "todo", "todo", "todo"], ["todo", "todo", "todo", "todo", "todo"]], names: [], next: "随机事件与样本空间", act: ["flow", "开始第一关"], rev: 0 },
];

const LG_ACT = [
  ["calc", "答对 2 道到期题", "高等数学 · 两个重要极限", "今天 09:42", "practice"],
  ["linear", "过了第 4 关「按行（列）展开」", "线性代数 · 行列式专项", "昨天 21:15", "learn"],
  ["eng", "读到第 3 段，划线 6 处", "沉浸式阅读 · 阅读练习 Unit 3", "昨天 20:30", "read"],
  ["viz", "读完第 2 章「向量与线性组合」", "书籍 · 线性代数：从几何看矩阵", "11 月 29 日", "book-read"],
  ["calc", "第 5 关「隐函数求导」标为待重新评估", "复习时答错 1 次，回到学习中", "11 月 28 日", "learn"],
];

(function lgStyle() {
  const s = document.createElement("style");
  s.textContent = `
  .lg-wrap{padding:36px var(--page-gutter) 90px}
  .lg-hero{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:30px}
  .lg-hero h1{font-family:var(--serif);font-size:44px;line-height:1.15;margin:0 0 8px}
  .lg-hero p{margin:0;color:var(--sub);font-size:16px}
  .lg-sec{margin-top:40px}
  .lg-sh{display:flex;align-items:flex-end;gap:14px;margin-bottom:14px}
  .lg-sh h2{font-family:var(--serif);font-size:24px;margin:0;line-height:1.25}
  .lg-sh .r{margin-left:auto;display:flex;gap:8px;align-items:center}
  .lg-note{display:flex;gap:8px;align-items:flex-start;background:var(--band);border-radius:12px;padding:10px 14px;color:var(--text);font-size:13.5px;margin:-4px 0 14px}
  .lg-note svg{margin-top:2px;color:var(--sub)}
  .lg-todo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
  .lg-td{display:flex;gap:14px;align-items:flex-start;padding:18px 20px;text-align:left;width:100%}
  .lg-td:hover{box-shadow:0 8px 24px rgba(60,50,30,.07)}
  .lg-td .ib{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--hover);color:var(--text)}
  .lg-td.warn .ib{background:var(--warnbg);color:var(--warnt)}
  .lg-td.bad .ib{background:var(--badbg);color:var(--bad)}
  .lg-td .t{font-size:17px;font-weight:600;line-height:1.35}
  .lg-td .d{color:var(--sub);font-size:13.5px;margin-top:3px}
  .lg-td .go{margin-top:10px;display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:600}
  .lg-subs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
  .lg-sub{padding:18px;display:flex;flex-direction:column;gap:10px;position:relative}
  .lg-sub .nm{font-family:var(--serif);font-size:19px;font-weight:700;line-height:1.25}
  .lg-sub .rec{display:flex;align-items:center;gap:6px;width:100%;font:inherit;font-size:13px;text-align:left;color:inherit;background:var(--inset);border:1px solid var(--line2);border-radius:10px;padding:7px 10px;cursor:pointer;transition:background .15s,border-color .15s}
  .lg-sub .rec b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lg-sub .rec .go{flex:none;display:inline-flex;align-items:center;gap:3px;font-size:12px;font-weight:500;color:var(--ink)}
  .lg-sub .rec:hover{background:var(--hover,var(--line2));border-color:var(--line)}
  .lg-sub .rec:hover .go svg{transform:translateX(2px)}
  .lg-sub .rec .go svg{transition:transform .15s}
  .lg-sub .rec b{font-weight:600}
  .lg-sub .prog{width:100%}
  .lg-sub .acts{display:flex;gap:6px;margin-top:auto}
  .lg-sub .acts .btn{flex:1;padding:0 10px}
  .lg-dots{position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;color:var(--sub)}
  .lg-dots:hover{background:var(--band);color:var(--ink)}
  .lg-menu{position:absolute;top:46px;right:12px;z-index:5;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 30px rgba(40,35,25,.12);padding:6px;width:150px}
  .lg-menu button{display:flex;align-items:center;gap:8px;width:100%;padding:8px 10px;border-radius:8px;font-size:13.5px;text-align:left}
  .lg-menu button:hover{background:var(--inset)}
  .lg-menu .dg{color:var(--bad)}
  .lg-new{border:1.5px dashed var(--strong);border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--sub);min-height:240px;background:transparent;width:100%}
  .lg-new:hover{border-color:var(--strong);color:var(--ink);background:var(--inset)}
  .lg-new .pl{width:44px;height:44px;border-radius:50%;background:var(--card);border:1px solid var(--line);display:grid;place-items:center;color:var(--ink)}
  .lg-arch{margin-top:12px}
  .lg-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--sub)}
  .lg-legend span{display:inline-flex;align-items:center;gap:6px}
  .lg-n{width:14px;height:14px;border-radius:50%;border:1.5px solid var(--strong);background:var(--card);flex:none;display:inline-block}
  .lg-n.ok{background:var(--ok);border-color:var(--ok)}
  .lg-n.mark{background:var(--card);border:2px solid var(--ok);box-shadow:inset 0 0 0 2.5px var(--card),inset 0 0 0 10px #A9D3B0}
  .lg-n.cur{border-color:var(--warn);background:conic-gradient(var(--warn) 0 50%,var(--card) 50%)}
  .lg-n.re{background:var(--badbg);border-color:var(--bad);border-style:dashed}
  .lg-maps{display:flex;flex-direction:column;gap:12px}
  .lg-map{display:grid;grid-template-columns:290px minmax(0,1fr) 260px;gap:22px;align-items:center;padding:18px 20px}
  .lg-map .nm{font-weight:600;font-size:15px;line-height:1.35}
  .lg-trail{display:flex;align-items:center;flex-wrap:wrap;row-gap:10px}
  .lg-unit{display:flex;align-items:center;position:relative;padding:0 2px}
  .lg-unit .lg-n{width:16px;height:16px}
  .lg-unit i{display:block;width:14px;height:2px;background:var(--line)}
  .lg-unit i.ok{background:#A9D3B0}
  .lg-ugap{width:22px;height:2px;border-top:2px dotted var(--strong);border-color:var(--strong)}
  .lg-next{font-size:13px;margin-top:10px;color:var(--text)}
  .lg-next b{font-weight:600}
  .lg-mr{display:flex;flex-direction:column;gap:6px;align-items:stretch}
  .lg-mr .btn{width:100%}
  .lg-empty{border:1.5px dashed var(--strong);border-radius:18px;padding:40px;display:flex;align-items:center;gap:36px;background:var(--inset)}
  .lg-empty h3{font-family:var(--serif);font-size:24px;margin:0 0 6px}
  .lg-skel{height:96px;border-radius:16px;background:linear-gradient(90deg,var(--hover) 0%,var(--bg) 40%,var(--hover) 80%);background-size:200% 100%;animation:lgsh 1.2s linear infinite}
  @keyframes lgsh{to{background-position:-200% 0}}
  .lg-two{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px}
  .lg-act{display:flex;align-items:center;gap:14px;padding:12px 18px;border-bottom:1px solid var(--line2);width:100%;text-align:left}
  .lg-act:last-child{border-bottom:0}
  .lg-act:hover{background:var(--inset)}
  .lg-act .t{font-weight:500}
  .lg-week{padding:20px 22px}
  .lg-week .n{font-family:var(--serif);font-size:30px;font-weight:700;line-height:1.1}
  .lg-proto{position:fixed;right:14px;bottom:14px;opacity:.88;z-index:95;display:flex;align-items:center;gap:4px;height:34px;padding:0 4px 0 12px;border-radius:999px;background:#2A2926;color:var(--strong);font-size:12.5px;box-shadow:0 6px 18px rgba(0,0,0,.18)}
  .lg-proto button{height:26px;padding:0 10px;border-radius:999px;color:var(--line);font-size:12.5px}
  .lg-proto button.on{background:var(--bg);color:var(--ink)}
  .lg-proto button:hover:not(.on){background:#3A3833}
  `;
  document.head.appendChild(s);
})();

PAGES.learning = {
  render(el) {
    const due = reviewState().queue.length;
    const wrong = SUBJECTS.reduce((a, s) => a + s.wrong, 0);
    const [last,...recent]=resumeItems();
    const finished=Object.entries(UNITS).filter(([id])=>unitDone(id));
    el.innerHTML = `${topnav("learning")}
    <div class="pbody" id="lg-body"><div class="lg-wrap">
      <div class="lg-hero">
        <div><h1>我的学习</h1><p>${USER.ws} · ${due} 项到期复习 · ${wrong} 道待订正</p></div>
        <div class="row study-links"><button class="btn" data-a="go" data-p="flow">${ic("plus",16)}新建精通目标</button></div>
      </div>
      <div class="intent-tabs" id="study-views">${[["now","继续学"],["plan","精通之路"],["record","学习记录"]].map(([key,label])=>`<button data-a="study-view" data-key="${key}">${label}</button>`).join("")}</div>
      <section class="lg-sec" data-view="now">
        <div class="study-next"><img src="assets/${last.art}.webp" alt=""><span><small>${studyText(last.subject)} · ${last.done?"检测已通过":studyText(last.position)}</small><h2>${studyText(last.title)}</h2></span>
        <a class="btn" href="${last.href}">${last.action}${ic("chev",15)}</a></div>
        <div class="recent-strip">${recent.slice(0,3).map(continueLink).join("")}</div>
        <div class="lg-sh"><h2>已经加入</h2><a class="link" href="market.html">找新内容</a></div>
        <div class="joined-list">${MK_ITEMS.filter(x=>x.joined).map(x=>`<a href="market-detail.html?id=${x.id}"><span class="tag">${x.type}</span>${x.n}${ic("chev",14)}</a>`).join("")||'<a href="market.html">去学习市场</a>'}</div>
      </section>
      <section class="lg-sec" data-view="now">
        <div class="lg-sh"><h2>我的科目</h2><span class="muted">${LG.subs.length} 门在学</span>
          <div class="r"><button class="ibtn" data-a="lg-arch">${ic("folder", 15)}已归档 ${LG.arch.length}${ic(LG.showArch ? "down" : "chev", 14)}</button><button class="btn sm" data-a="lg-new">${ic("plus", 14)}新建科目</button></div></div>
        <div class="lg-subs" id="lg-subs"></div>
        <div id="lg-archbox"></div>
      </section>

      <section class="lg-sec" data-view="plan">
        <div id="personal-plans"></div>
        <div class="lg-sh"><h2>知识点地图</h2><span class="muted" id="lg-mapsum"></span>
          <div class="r"><a class="link" href="learn.html">调整大纲与顺序</a></div></div>
        <div class="lg-legend" id="lg-legend" style="margin-bottom:12px">${Object.entries(LG_ST).map(([k, v]) => `<span><i class="lg-n ${k}"></i>${v[0]}</span>`).join("")}</div>
        <div id="lg-map"></div>
      </section>

      <section class="lg-sec" data-view="record">
        ${finished.length?`<h2>已通过随堂检测</h2><div class="joined-list">${finished.map(([id,u])=>`<a href="lesson.html?id=${id}">${ic("check",16)}${u.title}</a>`).join("")}</div>`:""}
        <div class="lg-two">
          <div><div class="lg-sh"><h2>最近活动</h2><span class="muted">科目、书籍、阅读和练习里的进展都汇到这里</span></div>
            <div class="card" style="overflow:hidden">${LG_ACT.map((a) => `<button class="lg-act" data-a="go" data-p="${a[4]}">${av(a[0], 32)}<div style="flex:1;min-width:0"><div class="t">${a[1]}</div><div class="muted small">${a[2]}</div></div><span class="muted small">${a[3]}</span>${ic("chev", 15)}</button>`).join("")}</div></div>
          <div><div class="lg-sh"><h2>本周</h2></div>
            <div class="card lg-week">
              <div class="grid2" style="row-gap:18px">
                <div><div class="n">6.5</div><div class="muted small">学习小时</div></div>
                <div><div class="n">84</div><div class="muted small">答题数</div></div>
                <div><div class="n">5</div><div class="muted small">新掌握知识点</div></div>
                <div><div class="n">71%</div><div class="muted small">正确率</div></div>
              </div>
              <div class="muted small" style="margin:18px 0 8px">每天学习时长</div>
              <div class="pr-bars" style="height:64px;gap:8px">${[40, 72, 55, 0, 90, 64, 100].map((v) => `<i style="height:${Math.max(v * 0.6, 3)}px;${v ? "" : "background:var(--line2)"}"></i>`).join("")}</div>
              <div class="row muted small" style="justify-content:space-between;margin-top:6px">${["一", "二", "三", "四", "五", "六", "日"].map((d) => `<span>${d}</span>`).join("")}</div>
            </div></div>
        </div>
      </section>

    </div></div>
    <div class="lg-proto">原型开关 · 地图<span style="width:6px"></span>${[["normal", "有内容"], ["empty", "空白"], ["loading", "加载中"], ["error", "加载失败"]].map((x) => `<button class="${x[0] === LG.map ? "on" : ""}" data-a="lg-proto" data-k="${x[0]}">${x[1]}</button>`).join("")}</div>`;
    this.subs();
    this.map();
    this.plans();
    this.view(location.hash.slice(1));
    addEventListener("hashchange",()=>this.view(location.hash.slice(1)));
    addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
  },
  plans(){
    let plans=[];
    try{plans=JSON.parse(sessionStorage.getItem("study.plans")||"[]");}catch{return;}
    for(const plan of plans){
      const block=document.createElement("section");
      block.className="personal-plan";
      block.innerHTML=`<h2></h2><p></p><ol></ol><div class="row"><a class="btn">开始第一节</a><a class="ibtn">找相关课程</a></div>`;
      block.querySelector("h2").textContent=plan.topic;
      block.querySelector("p").textContent=[plan.goal,plan.level,`每次 ${plan.minutes} 分钟`].filter(Boolean).join(" · ");
      for(const step of plan.actions){
        const li=document.createElement("li");
        li.textContent=step;block.querySelector("ol").append(li);
      }
      const match=Object.entries(UNITS).find(([,u])=>u.match.test(plan.topic));
      const prompt=new URLSearchParams({draft:`我要学习${plan.topic}，${plan.level}。${plan.goal}。请用 ${plan.minutes} 分钟带我${plan.actions.join("，")}。`});
      block.querySelector(".btn").href=match?`lesson.html?id=${match[0]}`:`chat.html#${prompt}`;
      block.querySelector(".ibtn").href=`market.html?q=${encodeURIComponent(plan.topic)}`;
      document.getElementById("personal-plans").append(block);
    }
  },
  view(name){
    const key=["record","plan"].includes(name)?name:"now";
    document.querySelectorAll("#study-views button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.key===key)));
    document.querySelectorAll("[data-view]").forEach(s=>s.hidden=s.dataset.view!==key);
    document.querySelector(".lg-proto").hidden=key!=="plan";
    document.getElementById("lg-body").scrollTop=0;
  },

  subs() {
    document.getElementById("lg-subs").innerHTML = LG.subs.map((s, i) => `<div class="card lg-sub">
      <button class="lg-dots" data-a="lg-menu" data-i="${i}" aria-label="科目菜单">${ic("dots", 18)}</button>
      ${LG.menu === i ? `<div class="lg-menu pop"><button data-a="lg-edit" data-i="${i}">${ic("edit", 15)}编辑</button><button data-a="lg-archive" data-i="${i}">${ic("folder", 15)}归档</button><button class="dg" data-a="lg-del" data-i="${i}">${ic("trash", 15)}删除</button></div>` : ""}
      <img class="subject-cover" src="assets/${coverFor(s.k)}.webp" alt="">
      <div><div class="nm">${s.n}</div><div class="muted small">${s.desc || "刚创建"}</div></div>
      <div><div class="row muted small" style="justify-content:space-between;margin-bottom:5px"><span>${s.s}</span><span>${s.pct}%</span></div><div class="prog"><i style="width:${s.pct}%"></i></div></div>
      <button class="rec" data-a="go" data-p="${s.next[2]}" title="点这里直接去做"><span class="muted">推荐下一步</span><b style="color:${s.next[0] === "bad" ? "var(--bad)" : s.next[0] === "warn" ? "var(--warnt)" : "var(--ink)"}">${s.next[1]}</b><span class="go">${s.next[3]}${ic("chev", 13)}</span></button>
      <div class="acts"><button class="btn sm" data-a="lg-open" data-i="${i}">开始科目学习</button><button class="btn sm ghost" data-a="go" data-p="chat" title="新建科目聊天">${ic("chat", 14)}聊天</button></div>
    </div>`).join("");
    document.getElementById("lg-archbox").innerHTML = LG.showArch ? `<div class="card lg-arch rise" style="overflow:hidden">${LG.arch.length ? LG.arch.map((a, i) => `<div class="lg-act">${av(a.k, 32)}<div style="flex:1"><div class="t">${a.n}</div><div class="muted small">${a.s}</div></div><span class="tag line">已归档</span><button class="btn sm ghost" data-a="lg-restore" data-i="${i}">从归档恢复</button></div>`).join("") : `<div class="muted" style="padding:16px 18px">没有归档的科目。</div>`}</div>` : "";
  },

  trail(t) {
    let n = 0;
    return `<div class="lg-trail">${t.units.map((u, ui) => `${ui ? '<span class="lg-ugap"></span>' : ""}<span class="lg-unit">${u.map((st, j) => { const nm = t.names[n] || `第 ${n + 1} 关`; n += 1; return `${j ? `<i class="${st === "ok" || st === "mark" ? "ok" : ""}"></i>` : ""}<span class="lg-n ${st}" title="${nm} · ${LG_ST[st][0]}"></span>`; }).join("")}</span>`).join("")}</div>`;
  },

  map() {
    const box = document.getElementById("lg-map");
    const sum = document.getElementById("lg-mapsum");
    const loading = LG.map === "loading";
    document.getElementById("lg-legend").style.display = loading || LG.map === "normal" ? "" : "none";
    box.setAttribute("aria-busy",String(loading));
    box.inert = loading;
    if (LG.map === "error") {
      sum.textContent = "";
      box.innerHTML = `<div class="banner warn" style="margin:0">${ic("warn", 18)}<div style="flex:1"><b style="font-weight:600">地图没加载出来</b><div class="small">网络中断或服务暂时不可用，你的进度不会丢。</div></div><button class="btn sm ghost" data-a="lg-retry">${ic("refresh", 14)}重试</button></div>`;
      return;
    }
    if (LG.map === "empty") {
      sum.textContent = "还没有精通目标";
      box.innerHTML = `<div class="lg-empty">
        <svg width="190" height="130" viewBox="0 0 190 130" fill="none" aria-hidden="true"><path d="M20 22l46-12 52 12 50-12v98l-50 12-52-12-46 12z" fill="var(--card)" stroke="var(--strong)" stroke-width="1.5"/><path d="M66 10v98M118 22v98" stroke="var(--disabled)" stroke-width="1.5"/><path d="M40 84c14-6 22-26 40-22s20 22 36 16 18-24 32-26" stroke="var(--strong)" stroke-width="1.5" stroke-dasharray="4 5"/><circle cx="40" cy="84" r="5" fill="var(--card)" stroke="var(--strong)" stroke-width="1.5"/><circle cx="148" cy="52" r="5" fill="var(--card)" stroke="var(--strong)" stroke-width="1.5"/></svg>
        <div><h3>地图仍是一张空白纸</h3><p class="muted" style="margin:0 0 16px;max-width:460px">说出想精通的东西，选好资料，导师会和你一起把它拆成一个个知识点，排出先后。掌握一个，地图上就亮一个。</p>
          <div class="row"><button class="btn" data-a="go" data-p="flow">${ic("pen", 16)}绘制第一张地图</button><button class="btn ghost" data-a="go" data-p="market">从学习市场找一条现成的</button></div></div></div>`;
      return;
    }
    const all = LG_TOPICS.flatMap((t) => t.units.flat());
    sum.textContent = loading ? "正在加载…" : `${LG_TOPICS.length} 个主题 · 已掌握 ${all.filter((x) => x === "ok" || x === "mark").length} / ${all.length} 个知识点`;
    box.innerHTML = `<div class="lg-maps">${LG_TOPICS.map((t, i) => {
      const f = t.units.flat();
      const ok = f.filter((x) => x === "ok" || x === "mark").length;
      const cur = f.filter((x) => x === "cur").length;
      const re = f.filter((x) => x === "re").length;
      return `<div class="card lg-map${loading ? " dt-slot" : ""}">
        <div class="row" style="gap:12px;align-items:flex-start">${av(t.k, 40)}<div style="min-width:0"><div class="nm">${t.n}</div><div class="muted small">${t.src}</div>
          <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><span class="tag ok">已掌握 ${ok}/${f.length}</span>${cur ? `<span class="tag warn">学习中 ${cur}</span>` : ""}${re ? `<span class="tag bad">待重新评估 ${re}</span>` : ""}${t.rev ? `<span class="tag">${t.rev} 项到期</span>` : ""}</div></div></div>
        <div style="min-width:0">${this.trail(t)}<div class="lg-next">${ok === f.length ? "全部掌握" : `<span class="muted">下一步：</span><b>${t.next}</b>`}</div></div>
        <div class="lg-mr">
          <div class="row" style="gap:6px"><button class="btn sm" style="flex:1" data-a="lg-continue" data-i="${i}">${t.act[1]}</button>${t.rev && t.act[0] !== "practice" ? `<button class="btn sm ghost" style="flex:1" data-a="go" data-p="practice">开始复习</button>` : ""}</div>
          ${t.author ? `<div class="row" style="gap:6px"><button class="btn sm ghost" style="flex:1" data-a="lg-report">${ic("chart", 14)}学习报告</button><button class="btn sm ghost" style="flex:1" data-a="lg-publish">发布更新（v3）</button></div>` : `<button class="ibtn" style="align-self:center" data-a="go" data-p="learn">看大纲与看板</button>`}
        </div></div>`;
    }).join("")}</div>`;
  },
};

Object.assign(HANDLERS, {
  "study-view":b=>{location.hash=b.dataset.key;},
  "lg-proto": (b) => {
    LG.map = b.dataset.k;
    document.querySelectorAll(".lg-proto button").forEach((x) => x.classList.toggle("on", x === b));
    PAGES.learning.map();
  },
  "lg-retry": () => {
    LG.map = "loading";
    PAGES.learning.map();
    setTimeout(() => { LG.map = "normal"; PAGES.learning.map(); document.querySelectorAll(".lg-proto button").forEach((x) => x.classList.toggle("on", x.dataset.k === "normal")); toast("地图已加载"); }, 1200);
  },
  "lg-menu": (b, e) => { e.stopPropagation(); LG.menu = LG.menu === +b.dataset.i ? -1 : +b.dataset.i; PAGES.learning.subs(); },
  "lg-open": b=>{
    const subject=LG.subs[+b.dataset.i];
    const target={calc:"learn.html",linear:"lesson.html?id=matrix",eng:"lesson.html?id=reading"};
    location.href=target[subject.k]||`home.html?topic=${encodeURIComponent(subject.n)}`;
  },
  "lg-arch": (b) => {
    LG.showArch = !LG.showArch;
    b.innerHTML = `${ic("folder", 15)}已归档 ${LG.arch.length}${ic(LG.showArch ? "down" : "chev", 14)}`;
    PAGES.learning.subs();
  },
  "lg-archive": (b) => {
    const s = LG.subs.splice(+b.dataset.i, 1)[0];
    LG.arch.unshift({ k: s.k, n: s.n, s: `${s.s} · 刚刚归档` });
    LG.menu = -1;
    PAGES.learning.subs();
    document.querySelector('[data-a="lg-arch"]').innerHTML = `${ic("folder", 15)}已归档 ${LG.arch.length}${ic(LG.showArch ? "down" : "chev", 14)}`;
    toast(`已归档「${s.n}」，资料和对话都保留`);
  },
  "lg-restore": (b) => {
    const a = LG.arch.splice(+b.dataset.i, 1)[0];
    LG.subs.push({ k: a.k, n: a.n, s: a.s.split(" · ")[0], pct: 40, desc: "从归档恢复", next: ["", "继续路径"] });
    PAGES.learning.subs();
    document.querySelector('[data-a="lg-arch"]').innerHTML = `${ic("folder", 15)}已归档 ${LG.arch.length}${ic(LG.showArch ? "down" : "chev", 14)}`;
    toast(`已恢复「${a.n}」`);
  },
  "lg-del": (b) => {
    const i = +b.dataset.i;
    const s = LG.subs[i];
    LG.menu = -1;
    PAGES.learning.subs();
    confirmBox(`删除「${s.n}」？`, "科目里的大纲、精通之路进度和科目对话会一起删除，无法恢复。资料本身（知识库、笔记）不受影响。只想先收起来可以选“归档”。", "删除科目", () => {
      LG.subs.splice(i, 1);
      PAGES.learning.subs();
      toast(`已删除「${s.n}」`);
    });
  },
  "lg-edit": (b) => {
    const i = +b.dataset.i;
    const s = LG.subs[i];
    LG.menu = -1;
    PAGES.learning.subs();
    openModal(`<h3>编辑科目</h3><p class="muted">改名或调整目标，大纲和进度不变。</p>
      <div class="fld"><label>科目名称 <b>*</b></label><input class="inp" id="lg-en" value="${s.n}"></div>
      <div class="fld"><label>学习目标</label><textarea class="ta" rows="2" id="lg-ed">${s.desc || ""}</textarea></div>
      <div class="fld"><label>头像颜色</label><div class="row" style="gap:8px">${["calc", "linear", "eng", "bio", "research", "viz"].map((k) => `<span style="border-radius:50%;${k === s.k ? "box-shadow:0 0 0 2px var(--ink)" : ""}">${av(k, 30)}</span>`).join("")}</div></div>
      <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="lg-esave" data-i="${i}">保存</button></div>`);
  },
  "lg-esave": (b) => {
    const s = LG.subs[+b.dataset.i];
    const n = document.getElementById("lg-en").value.trim();
    if (!n) { toast("科目名称不能为空", false); return; }
    s.n = n;
    s.desc = document.getElementById("lg-ed").value.trim();
    closeModal();
    PAGES.learning.subs();
    toast("科目已保存");
  },
  "lg-new": () => openModal(`<h3>新建科目</h3><p class="muted">科目是你个人的学习单元，把资料、大纲、精通之路和对话放在一起。</p>
    <div class="fld"><label>科目名称 <b>*</b></label><input class="inp" id="lg-nn" placeholder="比如：概率论与数理统计"></div>
    <div class="fld"><label>想学到什么程度</label><textarea class="ta" rows="2" id="lg-nd" placeholder="比如：考研数学一，能做真题的中档题"></textarea></div>
    <div class="fld"><label>手上有什么</label><div class="opts" id="lg-nh">${["教材或讲义", "已有精通之路", "什么都没有，先和导师聊"].map((o, i) => `<button class="opt ${i ? "" : "on"}" data-a="lg-nopt">${o}</button>`).join("")}</div></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="lg-create">创建科目</button></div>`),
  "lg-nopt": (b) => document.querySelectorAll("#lg-nh .opt").forEach((x) => x.classList.toggle("on", x === b)),
  "lg-create": (b) => {
    const n = document.getElementById("lg-nn").value.trim();
    if (!n) { toast("先填科目名称", false); document.getElementById("lg-nn").focus(); return; }
    b.classList.add("dis");
    b.innerHTML = '<span class="spin" style="border-color:var(--sub);border-top-color:var(--card)"></span>创建中…';
    setTimeout(() => {
      LG.subs.push({ k: "research", n, s: "还没有大纲", pct: 0, desc: document.getElementById("lg-nd").value.trim() || "刚创建", next: ["", "需要添加材料"] });
      closeModal();
      PAGES.learning.subs();
      toast(`已创建「${n}」，下一步：添加资料`);
    }, 900);
  },
  "lg-continue":b=>{
    const t=LG_TOPICS[+b.dataset.i];
    if(t.k==="calc")return go("lesson");
    const draft=`我在学${t.n}，现在要学的是${t.next}。请先用一个例子讲解，再出一道题让我试试。`;
    location.href=`chat.html#${new URLSearchParams({draft})}`;
  },
  "lg-publish": () => confirmBox("发布更新（v3）？", "已加入的 38 位学习者会看到“有更新”，他们的进度保留，新增的知识点从“未开始”算起。", "发布更新", () => toast("v3 已发布给学习者"), false),
  "lg-report": () => openDrawer(document.getElementById("pg-learning"), `<div class="dh">${av("linear", 40)}<div><div class="serif" style="font-size:19px">学习报告</div><div class="muted small">线性代数 · 行列式专项 · 只读</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
    <div class="db">
      <div class="row" style="justify-content:space-between;margin-bottom:12px"><div class="seg" id="lg-rp">${["近 7 天", "近 30 天", "全部"].map((p, i) => `<button class="${i ? "" : "on"}" data-a="lg-rp">${p}</button>`).join("")}</div><button class="btn sm ghost" data-a="toast" data-m="已导出 行列式专项-学习报告.csv">${ic("upload", 14)}导出 CSV</button></div>
      <div class="grid2" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">${[["38", "在学"], ["612", "期间答题数"], ["3.4", "人均已掌握"]].map((s) => `<div class="stat" style="padding:12px 14px"><div class="n" style="font-size:22px">${s[0]}</div><div class="muted small">${s[1]}</div></div>`).join("")}</div>
      <div class="lst">${[["lishu", "今天 08:20", 46, "5/6"], ["heqing", "昨天 22:10", 31, "4/6"], ["tangyue", "昨天 19:02", 28, "4/6"], ["songdi", "11 月 28 日", 12, "2/6"], ["gaoyan", "11 月 25 日", 6, "1/6"]].map((r) => `<div class="li"><span class="ad-av">${r[0][0].toUpperCase()}</span><div style="flex:1"><div>${r[0]}</div><div class="muted small">最近学习 ${r[1]}</div></div><span class="muted small">答题 ${r[2]}</span><span class="tag ok">已掌握 ${r[3]}</span></div>`).join("")}</div>
      <div class="muted small">作者和管理员只能查看这条路径的学习进度、掌握情况和作答汇总，不包含个人笔记和私下对话。</div>
    </div>`),
  "lg-rp": (b) => { document.querySelectorAll("#lg-rp button").forEach((x) => x.classList.toggle("on", x === b)); toast(`已切换到${b.textContent}`); },
});

document.addEventListener("click", (e) => {
  if (LG.menu >= 0 && !e.target.closest(".lg-menu") && !e.target.closest(".lg-dots")) { LG.menu = -1; PAGES.learning.subs(); }
});
