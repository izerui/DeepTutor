"use strict";
/* ===== 学习市场 · 内容介绍页：以“考研数学一 · 强化 60 讲”为例；含作者视角（管理上架、学习报告） ===== */
Object.assign(P, {
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  reply: '<path d="M10 8L4 13l6 5M4 13h10a6 6 0 0 1 6 6"/>',
  thumb: '<path d="M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.6 10H19a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 20H7"/>',
  exit: '<path d="M14 4h5v16h-5M10 16l-4-4 4-4M6 12h10"/>',
});

const MD = { joined: false, fav: false, author: false, tab: "intro", myStar: 0, reviewed: false, period: "7", exporting: false, listing: "live" };

const MD_ITEM = { k: "calc", type: "课程", n: "考研数学一 · 强化 60 讲", by: "数学教研组", d: "按考纲分 60 讲，每讲配随堂题和错题回流，适合二轮强化。", learners: 12036, new7: 418, rating: 4.8, rc: 1326, tags: ["考研", "数学", "大四", "强化", "二轮", "真题", "随堂题"], ver: "v3", upd: "11 月 26 日" };

const MD_TOC = [
  { u: "第一部分 · 高等数学", n: 32, ls: [
    ["第 1 讲 函数、极限的概念与计算套路", "28 分钟 · 18 道随堂题", "pre"],
    ["第 2 讲 两个重要极限与等价无穷小", "31 分钟 · 22 道随堂题", "pre"],
    ["第 3 讲 洛必达法则的使用边界", "26 分钟 · 15 道随堂题", "pre"],
    ["第 4 讲 连续与间断点的分类", "24 分钟 · 12 道随堂题", ""],
    ["第 5 讲 导数定义的三种考法", "33 分钟 · 20 道随堂题", ""],
  ]},
  { u: "第二部分 · 线性代数", n: 16, ls: [
    ["第 33 讲 行列式的计算方法", "30 分钟 · 16 道随堂题", ""],
    ["第 34 讲 矩阵的秩与初等变换", "29 分钟 · 18 道随堂题", ""],
  ]},
  { u: "第三部分 · 概率论与数理统计", n: 12, ls: [
    ["第 49 讲 随机事件与古典概型", "25 分钟 · 14 道随堂题", ""],
    ["第 58 讲 真题串讲（一）", "40 分钟 · 10 道真题", "new"],
  ]},
];

const MD_REVIEWS = [
  { u: "lishu", s: 5, at: "11-27", t: "第 2 讲讲等价无穷小什么时候能替换讲得很清楚，随堂题做错会自动进复习，第二天就会再出一道同类题，比自己整理错题本省事。", up: 86, reply: "谢谢！加减法里替换的边界我们在第 3 讲末尾又补了 4 道辨析题，可以去做一下。" },
  { u: "heqing", s: 4, at: "11-22", t: "内容扎实，就是线代部分节奏偏快，第 34 讲秩的那段建议放慢一点，最好多一道例题。", up: 41, reply: "" },
  { u: "tangyue", s: 5, at: "11-18", t: "跟着二轮刷到第 20 讲了，每讲 30 分钟左右刚好一个番茄钟，配套的随堂题难度接近真题。", up: 33, reply: "" },
  { u: "songdi", s: 3, at: "11-09", t: "概率部分题量少一些，希望后面更新能加几套模拟卷。", up: 12, reply: "已经在做了，12 月中旬会更新 3 套模拟卷，加入的同学会看到“有更新”。" },
];

const MD_REPORT = [
  ["lishu@xinghe.edu", "今天 09:12", 46, "两个重要极限、等价无穷小、洛必达法则"],
  ["heqing@xinghe.edu", "昨天 22:40", 31, "函数极限、连续与间断"],
  ["tangyue@xinghe.edu", "昨天 20:05", 58, "导数定义、求导法则、隐函数求导、中值定理"],
  ["songdi@xinghe.edu", "11-28 18:30", 12, "函数极限"],
  ["luojing@xinghe.edu", "11-27 07:55", 24, "两个重要极限、行列式计算"],
  ["gaoyan@xinghe.edu", "11-25 21:16", 0, "—"],
];

const MD_CSS = `
.md-crumb{display:flex;align-items:center;gap:8px;padding:18px 0 0;color:var(--sub);font-size:13px}
.md-crumb button:hover{color:var(--ink)}
.md-crumb b{color:var(--ink);font-weight:500}
.md-view{margin-left:auto;display:flex;align-items:center;gap:8px;font-size:12px}
.md-hero{display:flex;gap:32px;align-items:flex-start;margin:16px 0 0;padding:30px 32px;background:var(--band);border-radius:12px}
.md-hero .av{border-radius:50%;box-shadow:0 10px 30px rgba(60,50,30,.12)}
.md-hero h1{font-family:var(--serif);font-size:38px;line-height:1.2;margin:10px 0 8px}
.md-by{display:inline-flex;align-items:center;gap:8px;font-size:14px}
.md-by:hover span{text-decoration:underline;text-underline-offset:3px}
.md-stats{display:flex;align-items:center;gap:18px;margin:14px 0 14px;font-size:14px;color:var(--sub);flex-wrap:wrap}
.md-stats b{color:var(--ink);font-weight:600}
.md-stars{display:inline-flex;gap:1px;vertical-align:-2px}
.md-stars svg{stroke:var(--warn)}
.md-stars .on svg,.md-stars svg.on{fill:#E9B754}
.md-stars i{display:inline-flex}
.md-tg .tag{background:var(--card);color:var(--text)}
.md-box{width:360px;flex:none;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px}
.md-box .btn.full{width:100%;height:44px;font-size:15px}
.md-mini{display:flex;gap:6px;margin-top:10px}
.md-mini .btn{flex:1 0 auto}
.md-mini .btn.on{color:var(--warn)}
.md-mini .btn.on svg{fill:#E9B754;stroke:var(--warn)}
.md-wrap{display:flex;gap:28px;padding:20px 0 60px;align-items:flex-start}
#md-body{padding:0 var(--page-gutter)}
.md-main{flex:1;min-width:0}
.md-aside{width:320px;flex:none;display:flex;flex-direction:column;gap:14px}
.md-tabs{margin-bottom:18px}
.md-tabs button{font-size:14px;height:42px;padding:0 16px}
.md-sec{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px 24px;margin-bottom:16px}
.md-sec h3{font-family:var(--serif);font-size:20px;margin:0 0 12px}
.md-learn{display:grid;grid-template-columns:1fr 1fr;gap:10px 24px}
.md-learn div{display:flex;gap:8px;align-items:flex-start}
.md-learn svg{color:var(--ok);margin-top:3px}
.md-unit{border:1px solid var(--line);border-radius:14px;margin-bottom:10px;overflow:hidden}
.md-uh{display:flex;align-items:center;gap:10px;padding:12px 16px;background:var(--inset);font-weight:600;width:100%;text-align:left}
.md-uh .chev{transition:transform .2s;color:var(--sub)}
.md-unit.open .md-uh .chev{transform:rotate(90deg)}
.md-ls{display:none}
.md-unit.open .md-ls{display:block}
.md-l{display:flex;align-items:center;gap:12px;padding:11px 16px;border-top:1px solid var(--line2)}
.md-l .ix{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--hover);color:var(--text);flex:none}
.md-l .ix.ok{background:var(--okbg);color:var(--ok)}
.md-sum{display:flex;gap:32px;align-items:center}
.md-big{font-family:var(--serif);font-size:52px;line-height:1}
.md-dist{flex:1;max-width:360px}
.md-dist .r{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--sub);margin:3px 0}
.md-dist .bar{flex:1;height:6px;border-radius:999px;background:var(--hover);overflow:hidden}
.md-dist .bar i{display:block;height:100%;background:#D9A441}
.md-write{border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:18px 0 6px;background:var(--inset)}
.md-pick{display:inline-flex;gap:2px}
.md-pick button{color:var(--warn);padding:2px}
.md-pick button.on svg{fill:#E9B754}
.md-rv{padding:16px 0;border-top:1px solid var(--line2)}
.md-rv .who{display:flex;align-items:center;gap:10px}
.md-uav{width:32px;height:32px;border-radius:50%;background:var(--line);display:grid;place-items:center;font-weight:600;font-size:13px;color:#3C3A35}
.md-reply{margin:10px 0 0 42px;background:var(--soft);border-radius:12px;padding:10px 14px;font-size:14px}
.md-reply .h{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sub);margin-bottom:3px}
.md-rv .acts{display:flex;gap:4px;margin:6px 0 0 34px}
.md-au{padding:20px}
.md-rel{display:flex;gap:12px;align-items:center;padding:10px 4px;border-top:1px solid var(--line2);width:100%;text-align:left}
.md-rel:first-of-type{border-top:0}
.md-rel:hover .t{text-decoration:underline;text-underline-offset:3px}
.md-ro{display:flex;gap:10px;align-items:flex-start;background:var(--hover);border-radius:12px;padding:10px 14px;font-size:13px;color:var(--text);margin-bottom:14px}
.md-ro svg{margin-top:2px}
.md-kp{display:flex;flex-wrap:wrap;gap:4px}
.md-prev{background:var(--soft);border-radius:14px;padding:16px 18px;margin:12px 0;line-height:1.75}
.md-prev .q{font-family:"Times New Roman",var(--serif);font-size:20px;margin:8px 0}
`;

const stars = (n, s = 15) => `<span class="md-stars">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= Math.round(n) ? "on" : ""}">${ic("star", s)}</i>`).join("")}</span>`;

PAGES["market-detail"] = {
  render(el) {
    const st = document.createElement("style");
    st.textContent = MD_CSS;
    document.head.appendChild(st);
    el.innerHTML = `${topnav("market")}<div class="pbody" id="md-body"></div>`;
    const id = new URLSearchParams(location.search).get("id");
    if (id !== null) {
      const item = MK_ITEMS.find(x => x.id === Number(id));
      if (!item) {
        document.getElementById("md-body").innerHTML = `<h1>没有找到这份内容</h1><button class="btn" data-a="go" data-p="market">返回学习市场</button>`;
        return;
      }
      if (item.id !== 1) return this.summary(item);
      MD.joined = item.joined;
      MD.fav = item.fav;
    }
    this.all();
  },

  summary(item) {
    const related = MK_ITEMS.filter(x => x.type === item.type && x.id !== item.id);
    document.getElementById("md-body").innerHTML = `
      <div class="md-crumb"><button data-a="go" data-p="market">学习市场</button>${ic("chev",13)}${item.type}</div>
      <section class="md-hero">${av(item.k,96)}
        <div style="flex:1;min-width:0">
          <span class="tag">${item.type}</span><h1>${item.n}</h1>
          <div>${item.by}</div>
          <div class="md-stats"><span>${stars(item.rating)} ${item.rating}（${item.rc} 条评价）</span><span id="md-count">${item.learners} 人在学</span></div>
          <div class="row">${item.tags.map(t=>`<span class="tag">${t}</span>`).join("")}</div>
        </div>
        <div class="md-box">
          <button class="btn full" id="md-action">${item.joined ? "继续学习" : MK_ACT[item.type]}</button>
          <div class="md-mini"><button class="btn sm ghost" id="md-star" aria-pressed="${!!item.fav}">${item.fav ? "已收藏" : "收藏"}</button><button class="btn sm ghost" data-a="md-report">举报</button></div>
        </div>
      </section>
      <div class="md-wrap"><main class="md-main"><h2>内容介绍</h2><p>${item.d}</p>
        <p class="muted">${item.stage.join(" / ")} · ${item.subj.join(" / ")} · ${item.diff}</p></main>
        <aside class="md-aside">${related.map(x=>`<button class="more-it" data-a="md-related" data-id="${x.id}">${av(x.k,32)}${x.n}</button>`).join("")}</aside></div>`;
    document.getElementById("md-action").onclick = e => {
      if (item.joined) return go(MK_TARGET[item.type]);
      item.joined = true;
      item.learners++;
      saveCatalogItem(item);
      e.currentTarget.textContent = "继续学习";
      document.getElementById("md-count").textContent = `${item.learners} 人在学`;
      toast("已加入学习");
    };
    document.getElementById("md-star").onclick = e => {
      item.fav = !item.fav;
      saveCatalogItem(item);
      e.currentTarget.textContent = item.fav ? "已收藏" : "收藏";
      e.currentTarget.setAttribute("aria-pressed",String(item.fav));
    };
  },

  all() {
    const x = MD_ITEM;
    const tabs = [["intro", "介绍"], ["toc", "课时目录"], ["reviews", `评价 ${x.rc.toLocaleString()}`]];
    if (MD.author) tabs.push(["report", "学习报告"]);
    if (!MD.author && MD.tab === "report") MD.tab = "intro";
    document.getElementById("md-body").innerHTML = `
      <div class="md-crumb"><button data-a="go" data-p="market">学习市场</button>${ic("chev", 13)}<span>课程</span>${ic("chev", 13)}<b>${x.n}</b>
        <div class="md-view">原型开关<div class="seg"><button class="${MD.author ? "" : "on"}" data-a="md-view" data-v="0">学习者视角</button><button class="${MD.author ? "on" : ""}" data-a="md-view" data-v="1">作者视角</button></div></div></div>
      <section class="md-hero rise">
        ${av(x.k, 132)}
        <div style="flex:1;min-width:0">
          <div class="row" style="gap:6px"><span class="tag line">${x.type}</span><span class="tag warn">有更新 · ${x.ver}</span>${MD.author ? `<span class="tag dark">你是作者</span>` : MD.joined ? '<span class="tag ok">已加入</span>' : ""}</div>
          <h1>${x.n}</h1>
          <button class="md-by" data-a="md-authorhome">${av("tutor", 26)}<span>${x.by}</span><span class="tag ok">作者认证</span></button>
          <div class="md-stats"><span>${stars(x.rating)} <b>${x.rating}</b>（${x.rc.toLocaleString()} 条评价）</span><span><b>${(x.learners + (MD.joined && !MD.author ? 1 : 0)).toLocaleString()}</b> 人在学</span><span style="color:var(--ok)">近 7 天新加入 ${x.new7}</span><span>60 课时 · 1,240 道随堂题 · 更新于 ${x.upd}</span></div>
          <div class="row md-tg" style="gap:6px;flex-wrap:wrap">${x.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
        </div>
        <div class="md-box" id="md-box">${this.box()}</div>
      </section>
      <div class="md-wrap">
        <main class="md-main">
          <div class="seg md-tabs">${tabs.map((t) => `<button class="${t[0] === MD.tab ? "on" : ""}" data-a="md-tab" data-k="${t[0]}">${t[1]}</button>`).join("")}</div>
          <div id="md-pane"></div>
        </main>
        <aside class="md-aside">${this.aside()}</aside>
      </div>`;
    this.pane();
  },

  box() {
    if (MD.author) {
      const s = { live: ["ok", "已上架"], pending: ["warn", "待审核"], off: ["", "已下架"] }[MD.listing];
      return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><b style="font-weight:600">上架状态</b><span class="tag ${s[0]}">${s[1]}</span></div>
        <div class="muted small" style="margin-bottom:14px;line-height:1.6">${MD.listing === "live" ? "11 月 2 日上架 · 本周 418 人新加入" : MD.listing === "pending" ? "修改已提交，审核期间旧版本照常展示" : "市场里搜不到；已加入的学习者还能继续学"}</div>
        <button class="btn full" data-a="md-manage">${ic("edit", 16)}管理上架</button>
        <div class="md-mini"><button class="btn sm ghost" data-a="md-tab" data-k="report">${ic("chart", 14)}学习报告</button><button class="btn sm ghost" data-a="md-tab" data-k="reviews">${ic("reply", 14)}回复评价</button></div>`;
    }
    if (MD.joined) {
      return `<div class="row" style="justify-content:space-between"><b style="font-weight:600">我的进度</b><span class="muted small">已学 14 / 60 课时</span></div>
        <div class="prog" style="width:100%;margin:10px 0 6px"><i style="width:23%"></i></div>
        <div class="muted small" style="margin-bottom:14px">上次学到第 15 讲 · 随堂题正确率 72%</div>
        <button class="btn full" data-a="md-continue">${ic("play", 15)}继续学习</button>
        <div class="md-mini"><button class="btn sm ghost ${MD.fav ? "on" : ""}" data-a="md-fav">${ic("star", 14)}${MD.fav ? "已收藏" : "收藏"}</button><button class="btn sm ghost" data-a="md-report">${ic("flag", 14)}举报</button><button class="btn sm ghost" data-a="md-quit">${ic("exit", 14)}退出学习</button></div>`;
    }
    return `<div style="font-weight:600;margin-bottom:4px">加入后你会得到</div>
      <div class="muted small" style="margin-bottom:14px;line-height:1.7">60 讲课时放进「我的课程」；随堂题做错自动进错题和复习；有更新时会提醒你。</div>
      <button class="btn full" data-a="md-join" id="md-join">加入学习</button>
      <div class="md-mini"><button class="btn sm ghost" data-a="md-preview" data-i="0">${ic("eye", 14)}试读第 1 讲</button><button class="btn sm ghost ${MD.fav ? "on" : ""}" data-a="md-fav">${ic("star", 14)}${MD.fav ? "已收藏" : "收藏"}</button><button class="btn sm ghost" data-a="md-report" aria-label="举报">${ic("flag", 14)}举报</button></div>`;
  },

  aside() {
    return `<div class="card md-au"><div class="row" style="gap:12px">${av("tutor", 52)}<div><div style="font-weight:600;font-size:16px">数学教研组</div><div class="muted small">作者认证 · 上架 6 项内容</div></div></div>
        <div class="muted" style="margin:12px 0;line-height:1.7">专做考研数学一、二的课程和练习集，每门课按考纲和近十年真题分布排课。</div>
        <div class="grid2" style="margin-bottom:12px"><div class="stat" style="padding:10px 14px"><div class="n" style="font-size:20px">2.3 万</div><div class="muted small">人在学</div></div><div class="stat" style="padding:10px 14px"><div class="n" style="font-size:20px">4.7</div><div class="muted small">平均评分</div></div></div>
        <button class="btn ghost" style="width:100%" data-a="md-authorhome">作者主页</button></div>
      <div class="card" style="padding:16px 18px"><div style="font-weight:600;margin-bottom:6px">相关内容</div>
        ${[["calc", "练习集", "考研数学二 · 选填速练 400 题", "4.4 · 2,960 人在学"], ["linear", "练习集", "线性代数 · 特征值专题 60 题", "4.7 · 1,430 人在学"], ["research", "精通之路", "概率论速通 21 天", "4.5 · 4,310 人在学"], ["quiz", "练习集", "高数每日一题 · 12 月", "4.6 · 8,906 人在学"]].map((r) => `<button class="md-rel" data-a="md-rel">${av(r[0], 36)}<div style="min-width:0"><div class="t" style="font-weight:500;line-height:1.35">${r[2]}</div><div class="muted small">${r[1]} · ★ ${r[3]}</div></div></button>`).join("")}
        <button class="btn sm ghost" style="width:100%;margin-top:8px" data-a="go" data-p="market">在市场里看更多</button></div>`;
  },

  pane() {
    const box = document.getElementById("md-pane");
    if (MD.tab === "intro") {
      box.innerHTML = `<div class="md-sec"><h3>这门课讲什么</h3><p style="margin:0 0 14px;line-height:1.8">按考研数学一考纲把高数、线代、概率分成 60 讲，每讲 25～40 分钟。适合已经过完一轮基础、开始二轮强化的同学：每讲先用一道真题引出考点，再讲方法和易错点，最后是 10～20 道随堂题。做错的题会回到你的错题和到期复习里。</p>
          <div class="md-learn">${["分清极限计算的 6 种套路和各自的适用条件", "掌握中值定理证明题的构造辅助函数思路", "用初等变换一次算出秩、逆矩阵和解空间", "常见分布的期望方差不再死记，能现推", "每讲随堂题按真题难度分级", "第 58～60 讲真题串讲，按年份限时训练"].map((t) => `<div>${ic("check", 15)}<span>${t}</span></div>`).join("")}</div></div>
        <div class="md-sec"><div class="row" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0">先看看前 3 讲</h3><button class="btn sm ghost" data-a="md-tab" data-k="toc">完整目录</button></div>
          ${this.lessons(MD_TOC[0].ls.slice(0, 3), 0)}</div>
        <div class="md-sec"><h3>更新记录</h3>
          <div class="lst">${[["v3", "11 月 26 日", "新增第 58～60 讲真题串讲；第 3 讲末尾补 4 道等价无穷小辨析题"], ["v2", "10 月 9 日", "线代部分重录第 34 讲，增加秩的几何解释"], ["v1", "9 月 1 日", "首次上架，57 讲"]].map((v) => `<div class="li"><b class="serif" style="width:32px">${v[0]}</b><span class="muted small" style="width:76px">${v[1]}</span><span>${v[2]}</span></div>`).join("")}</div></div>`;
    } else if (MD.tab === "toc") {
      box.innerHTML = `<div class="md-sec"><div class="row" style="justify-content:space-between;margin-bottom:14px"><h3 style="margin:0">课时目录 · 60 讲</h3><span class="muted small">${MD.joined || MD.author ? "全部可学" : "前 3 讲可以预览，加入后解锁全部"}</span></div>
        ${MD_TOC.map((u, ui) => `<div class="md-unit ${ui === 0 ? "open" : ""}"><button class="md-uh" data-a="md-unit"><span class="chev">${ic("chev", 15)}</span>${u.u}<span class="muted small" style="margin-left:auto;font-weight:400">${u.n} 讲</span></button><div class="md-ls">${this.lessons(u.ls, ui)}<div class="md-l muted small" style="padding-left:56px">… 其余 ${u.n - u.ls.length} 讲</div></div></div>`).join("")}</div>`;
    } else if (MD.tab === "reviews") {
      const dist = [74, 18, 5, 2, 1];
      box.innerHTML = `<div class="md-sec">
        <div class="md-sum"><div style="text-align:center"><div class="md-big">${MD_ITEM.rating}</div>${stars(MD_ITEM.rating, 16)}<div class="muted small" style="margin-top:4px">${MD_ITEM.rc.toLocaleString()} 条评价</div></div>
          <div class="md-dist">${dist.map((p, i) => `<div class="r"><span style="width:28px">${5 - i} 星</span><span class="bar"><i style="width:${p}%"></i></span><span style="width:34px;text-align:right">${p}%</span></div>`).join("")}</div></div>
        ${MD.author ? `<div class="md-ro" style="margin:18px 0 6px">${ic("reply", 15)}<span>你是作者：不能给自己的内容打分，可以公开回复评价。回复会显示在评价下方。</span></div>` : this.writeBox()}
        <div id="md-rvs">${MD_REVIEWS.map((r, i) => this.review(r, i)).join("")}</div>
        <button class="btn sm ghost" style="margin-top:8px" data-a="md-more">${ic("down", 14)}查看更多评价</button></div>`;
    } else if (MD.tab === "report") {
      const mult = { 7: 1, 30: 3.6, all: 9.2 }[MD.period];
      box.innerHTML = `<div class="md-sec">
        <div class="row" style="margin-bottom:12px"><h3 style="margin:0">学习报告</h3><div class="seg" style="margin-left:16px">${[["7", "近 7 天"], ["30", "近 30 天"], ["all", "全部"]].map((p) => `<button class="${MD.period === p[0] ? "on" : ""}" data-a="md-period" data-k="${p[0]}">${p[1]}</button>`).join("")}</div>
          <button class="btn sm ghost" style="margin-left:auto" data-a="md-csv" ${MD.exporting ? "disabled" : ""}>${MD.exporting ? '<span class="spin" style="width:13px;height:13px"></span>正在导出…' : ic("download", 14) + "导出 CSV"}</button></div>
        <div class="md-ro">${ic("eye", 15)}<span>只读：作者和管理员能查看加入者的学习情况，不能修改记录，也不能给学习者布置或发送任务。</span></div>
        <div class="grid2" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px">${[[(2140 * Math.min(mult, 5.6)).toLocaleString(undefined, { maximumFractionDigits: 0 }), "期间学习过的人"], [Math.round(38420 * mult).toLocaleString(), "期间答题数"], ["71%", "随堂题正确率"], [(14.2 + mult).toFixed(1), "人均已掌握知识点"]].map((s) => `<div class="stat"><div class="n">${s[0]}</div><div class="muted small">${s[1]}</div></div>`).join("")}</div>
        <div class="card" style="overflow:hidden;border-radius:14px"><table class="tb"><thead><tr><th>学习者</th><th>最近学习</th><th>期间答题数</th><th>已掌握的知识点</th></tr></thead><tbody>
          ${MD_REPORT.map((r) => `<tr><td>${r[0]}</td><td class="muted">${r[1]}</td><td>${Math.round(r[2] * Math.min(mult, 3))}</td><td>${r[3] === "—" ? '<span class="muted">还没有</span>' : `<div class="md-kp">${r[3].split("、").map((k) => `<span class="tag ok">${k}</span>`).join("")}</div>`}</td></tr>`).join("")}
        </tbody></table></div>
        <div class="row muted small" style="margin-top:12px"><span>共 12,036 位学习者 · 按最近学习排序</span><span style="margin-left:auto">第 1 / 2,006 页</span><button class="btn sm ghost" data-a="toast" data-m="原型：下一页">下一页</button></div></div>`;
    }
  },

  lessons(ls, ui) {
    const open = MD.joined || MD.author;
    return ls.map((l, i) => {
      const done = MD.joined && ui === 0;
      const canPre = l[2] === "pre";
      return `<div class="md-l"><span class="ix ${done ? "ok" : ""}">${done ? ic("check", 14) : open || canPre ? ic("play", 12) : ic("lock", 13)}</span>
        <div style="flex:1;min-width:0"><div style="font-weight:500">${l[0]}${l[2] === "new" ? ' <span class="tag warn">v3 新增</span>' : ""}</div><div class="muted small">${l[1]}</div></div>
        ${open ? `<button class="btn sm ghost" data-a="md-continue">${done ? "复习" : "学习"}</button>` : canPre ? `<button class="btn sm ghost" data-a="md-preview" data-i="${i}">${ic("eye", 14)}预览</button>` : '<span class="muted small">加入后可学</span>'}</div>`;
    }).join("");
  },

  writeBox() {
    if (!MD.joined) return `<div class="md-write"><div class="row"><span class="md-pick" style="opacity:.5">${[1, 2, 3, 4, 5].map(() => ic("star", 20)).join("")}</span><span class="muted">加入学习后才能评价</span><button class="btn sm" style="margin-left:auto" data-a="md-join">加入学习</button></div></div>`;
    if (MD.reviewed) return `<div class="md-write"><div class="row">${ic("check", 16)}<span>你已评价，评价显示在下方第一条。</span><button class="btn sm ghost" style="margin-left:auto" data-a="md-rewrite">修改评价</button></div></div>`;
    return `<div class="md-write"><div class="row" style="margin-bottom:10px"><b style="font-weight:600">写评价</b><span class="md-pick" id="md-pick">${[1, 2, 3, 4, 5].map((i) => `<button class="${i <= MD.myStar ? "on" : ""}" data-a="md-star" data-n="${i}" aria-label="${i} 星">${ic("star", 22)}</button>`).join("")}</span><span class="muted small" id="md-stxt">${MD.myStar ? ["", "很差", "较差", "一般", "不错", "很好"][MD.myStar] : "点星星打分"}</span></div>
      <textarea class="ta" id="md-rtxt" rows="3" maxlength="500" placeholder="说说学到了什么、适合什么基础的人，或者哪里可以改进（最多 500 字）"></textarea>
      <div class="row" style="margin-top:10px"><span class="muted small">评价会公开显示你的用户名</span><button class="btn sm ${MD.myStar ? "" : "dis"}" style="margin-left:auto" id="md-rsub" data-a="md-rsubmit">发布评价</button></div></div>`;
  },

  review(r, i) {
    return `<div class="md-rv"><div class="who"><span class="md-uav">${r.u[0].toUpperCase()}</span><div><div style="font-weight:600">${r.u}${r.me ? ' <span class="tag line">你</span>' : ""}</div><div class="row" style="gap:6px">${stars(r.s, 13)}<span class="muted small">${r.at}</span></div></div></div>
      <div style="margin:8px 0 0 42px;line-height:1.7">${r.t}</div>
      ${r.reply ? `<div class="md-reply"><div class="h">${ic("reply", 13)}作者回复 · 数学教研组</div>${r.reply}</div>` : ""}
      <div class="acts" style="margin-left:36px">${r.me ? "" : `<button class="ibtn" data-a="md-up" data-i="${i}">${ic("thumb", 14)}有帮助 ${r.up}</button>`}
        ${MD.author && !r.reply ? `<button class="ibtn" data-a="md-replybox" data-i="${i}">${ic("reply", 14)}回复</button>` : ""}
        ${MD.author && r.reply ? `<button class="ibtn" data-a="md-replybox" data-i="${i}">${ic("edit", 14)}修改回复</button>` : ""}
        ${r.me || MD.author ? "" : `<button class="ibtn" data-a="md-report" data-what="评价">${ic("flag", 14)}举报</button>`}</div>
      <div id="md-rb-${i}"></div></div>`;
  },
};

Object.assign(HANDLERS, {
  "md-view": (b) => { MD.author = b.dataset.v === "1"; toast(MD.author ? "已切换为作者视角（原型开关）" : "已切换为学习者视角"); PAGES["market-detail"].all(); },
  "md-tab": (b) => {
    MD.tab = b.dataset.k;
    document.querySelectorAll(".md-tabs button").forEach((x) => x.classList.toggle("on", x.dataset.k === MD.tab));
    PAGES["market-detail"].pane();
    if (b.closest(".md-box")) document.querySelector(".md-tabs").scrollIntoView({ behavior: "smooth" });
  },
  "md-join": () => {
    const j = document.getElementById("md-join");
    if (j) { j.classList.add("dis"); j.innerHTML = '<span class="spin"></span>正在加入…'; }
    setTimeout(() => {
      MD.joined = true;
      const item = MK_ITEMS.find(x => x.id === 1);
      if (!item.joined) item.learners++;
      item.joined = true;
      saveCatalogItem(item);
      PAGES["market-detail"].all();
      toast("已加入，课程出现在「我的课程」里");
    }, 700);
  },
  "md-continue": () => go("courses"),
  "md-quit": () => confirmBox("退出学习这门课？", "课程会从「我的课程」移除，学习进度和错题记录保留 30 天，期间重新加入可以接着学。", "退出学习", () => {
    MD.joined = false; MD.reviewed = false;
    PAGES["market-detail"].all();
    toast("已退出学习");
  }),
  "md-fav": () => {
    const item = MK_ITEMS.find(x => x.id === 1);
    item.fav = MD.fav = !MD.fav;
    saveCatalogItem(item);
    document.getElementById("md-box").innerHTML = PAGES["market-detail"].box();
    toast(MD.fav ? "已收藏，在学习市场「我的收藏」里找" : "已取消收藏");
  },
  "md-unit": (b) => b.parentNode.classList.toggle("open"),
  "md-preview": (b) => {
    const l = MD_TOC[0].ls[+b.dataset.i || 0];
    openModal(`<div class="row" style="gap:8px;margin-bottom:4px"><span class="tag line">试看</span><span class="muted small">${l[1]}</span></div><h3>${l[0]}</h3>
      <div class="md-prev"><div class="muted small">例题 · 真题改编</div><div class="q">求 lim<sub>x→0</sub> (tan x − sin x) / x<sup>3</sup></div>
      <div>先别急着用等价无穷小把 tan x、sin x 都换成 x——这是减法，直接替换会得到 0，错。正确做法是先提出 tan x：tan x − sin x = tan x (1 − cos x)，这时是乘积，可以分别替换成 x · x<sup>2</sup>/2，结果是 1/2。</div></div>
      <div class="row muted small" style="gap:8px">${ic("clock", 14)}试看包含前 6 分钟讲解和 3 道随堂题</div>
      <div class="mfoot"><button class="btn ghost" data-a="close">关闭</button>${MD.joined ? `<button class="btn" data-a="md-continue">去学这一讲</button>` : `<button class="btn" data-a="md-joinm">加入学习，看完整讲</button>`}</div>`, true);
  },
  "md-joinm": () => { closeModal(); HANDLERS["md-join"](); },
  "md-report": (b) => openModal(`<h3>举报${b.dataset.what || "这份内容"}</h3><p class="muted">管理员会在 3 个工作日内处理，结果会通知你。举报人信息不会告诉作者。</p>
    <div class="hm-modes" id="md-reasons">${["内容有错误或与描述不符", "侵犯版权或抄袭", "含有不当或违法内容", "广告、引流或收费诱导", "其他"].map((r) => `<button class="radio" data-a="md-reason">${'<span class="dot"></span>'}<span>${r}</span></button>`).join("")}</div>
    <div class="fld" style="margin-top:12px"><label>补充说明（选填）</label><textarea class="ta" rows="3" placeholder="比如：第 12 讲第 3 题答案和解析不一致"></textarea></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn dis" id="md-repok" data-a="md-repok">提交举报</button></div>`),
  "md-reason": (b) => {
    document.querySelectorAll("#md-reasons .radio").forEach((x) => x.classList.toggle("on", x === b));
    document.getElementById("md-repok").classList.remove("dis");
  },
  "md-repok": (b) => {
    if (b.classList.contains("dis")) { toast("请先选一个原因", false); return; }
    closeModal();
    toast("已提交举报，管理员会处理");
  },
  "md-star": (b) => {
    MD.myStar = +b.dataset.n;
    document.querySelectorAll("#md-pick button").forEach((x) => x.classList.toggle("on", +x.dataset.n <= MD.myStar));
    document.getElementById("md-stxt").textContent = ["", "很差", "较差", "一般", "不错", "很好"][MD.myStar];
    document.getElementById("md-rsub").classList.remove("dis");
  },
  "md-rsubmit": (b) => {
    if (!MD.myStar) { toast("先点星星打分", false); return; }
    const t = document.getElementById("md-rtxt").value.trim() || "（只打了分，没有写文字）";
    b.classList.add("dis");
    b.innerHTML = '<span class="spin" style="width:13px;height:13px"></span>发布中…';
    setTimeout(() => {
      MD_REVIEWS.unshift({ u: "chenyinuo", s: MD.myStar, at: "刚刚", t, up: 0, reply: "", me: true });
      MD.reviewed = true;
      PAGES["market-detail"].pane();
      toast("评价已发布");
    }, 600);
  },
  "md-rewrite": () => {
    const i = MD_REVIEWS.findIndex((r) => r.me);
    if (i >= 0) MD_REVIEWS.splice(i, 1);
    MD.reviewed = false;
    PAGES["market-detail"].pane();
  },
  "md-up": (b) => {
    const r = MD_REVIEWS[+b.dataset.i];
    r.voted = !r.voted; r.up += r.voted ? 1 : -1;
    b.innerHTML = `${ic("thumb", 14)}有帮助 ${r.up}`;
    b.style.color = r.voted ? "var(--ok)" : "";
  },
  "md-more": () => toast("原型只放了 4 条评价"),
  "md-replybox": (b) => {
    const i = +b.dataset.i;
    document.getElementById("md-rb-" + i).innerHTML = `<div class="md-reply" style="background:var(--card);border:1px solid var(--line)"><textarea class="ta" rows="2" id="md-rt-${i}" placeholder="公开回复这条评价">${MD_REVIEWS[i].reply}</textarea>
      <div class="row" style="margin-top:8px;justify-content:flex-end"><button class="btn sm ghost" data-a="md-rbx" data-i="${i}">取消</button><button class="btn sm" data-a="md-rbok" data-i="${i}">发布回复</button></div></div>`;
    document.getElementById("md-rt-" + i).focus();
  },
  "md-rbx": (b) => { document.getElementById("md-rb-" + b.dataset.i).innerHTML = ""; },
  "md-rbok": (b) => {
    const i = +b.dataset.i;
    const v = document.getElementById("md-rt-" + i).value.trim();
    if (!v) { toast("回复不能为空", false); return; }
    MD_REVIEWS[i].reply = v;
    PAGES["market-detail"].pane();
    toast("回复已发布，评价者会收到通知");
  },
  "md-period": (b) => { MD.period = b.dataset.k; PAGES["market-detail"].pane(); },
  "md-csv": () => {
    MD.exporting = true; PAGES["market-detail"].pane();
    setTimeout(() => { MD.exporting = false; PAGES["market-detail"].pane(); toast("已导出：强化60讲_学习报告_" + { 7: "近7天", 30: "近30天", all: "全部" }[MD.period] + ".csv"); }, 1100);
  },
  "md-related": b => openCatalogItem(MK_ITEMS.find(x => x.id === +b.dataset.id)),
  "md-rel": b => openCatalogItem(MK_ITEMS.find(x => b.textContent.includes(x.n))),
  "md-authorhome": () => openModal(`<div class="row" style="gap:16px;margin-bottom:14px">${av("tutor", 72)}<div><h3 style="margin:0">数学教研组</h3><div class="muted">作者认证 · 上架 6 项内容 · 2.3 万人在学 · 平均评分 4.7</div></div></div>
    <p style="margin:0 0 14px;line-height:1.75">专做考研数学一、二的课程和练习集。每门课按考纲和近十年真题分布排课，随堂题都标了对应知识点，做错会回到你的复习里。</p>
    <div class="seg" style="margin-bottom:12px"><button class="on">全部 6</button><button data-a="toast" data-m="原型：按类型筛选">课程 2</button><button data-a="toast" data-m="原型：按类型筛选">练习集 4</button></div>
    <div class="grid2">${[["calc", "课程", "考研数学一 · 强化 60 讲", "★ 4.8 · 12,036 人在学"], ["calc", "练习集", "考研数学二 · 选填速练 400 题", "★ 4.4 · 2,960 人在学"], ["linear", "练习集", "线性代数 · 特征值专题 60 题", "★ 4.7 · 1,430 人在学"], ["viz", "课程", "高数基础 30 讲（一轮）", "★ 4.6 · 5,410 人在学"], ["quiz", "练习集", "数一真题 2015–2024 分题型", "★ 4.8 · 3,920 人在学"], ["research", "练习集", "概率论大题 50 道", "★ 4.5 · 1,060 人在学"]].map((r) => `<button class="more-it" data-a="md-rel">${av(r[0], 34)}<span><b>${r[2]}</b><br><span class="muted small">${r[1]} · ${r[3]}</span></span></button>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">关闭</button></div>`, true),
  "md-manage": () => {
    const live = MD.listing;
    openDrawer(document.getElementById("pg-market-detail"), `<div class="dh">${av("calc", 40)}<div><div style="font-weight:600;font-size:16px">管理上架</div><div class="muted small">修改信息后需要重新审核</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
      <div class="db">
        <div class="dsec"><h4>状态</h4><div class="row"><span class="tag ${live === "live" ? "ok" : live === "pending" ? "warn" : ""}">${{ live: "已上架", pending: "待审核", off: "已下架" }[live]}</span><span class="muted small">${live === "live" ? "11 月 2 日上架" : live === "pending" ? "12-01 10:40 提交" : "已从市场移除"}</span>
          <span style="margin-left:auto">${live === "live" ? `<button class="btn sm danger" data-a="md-off">下架</button>` : live === "pending" ? `<button class="btn sm ghost" data-a="md-withdraw">撤回申请</button>` : `<button class="btn sm" data-a="md-relist">重新上架</button>`}</span></div></div>
        <div class="fld"><label>标题（80 字内）</label><input class="inp" value="${MD_ITEM.n}" maxlength="80" ${live === "pending" ? "readonly" : ""}></div>
        <div class="fld"><label>简介（1000 字内）</label><textarea class="ta" rows="4" maxlength="1000" ${live === "pending" ? "readonly" : ""}>按考纲分 60 讲，每讲配随堂题和错题回流，适合二轮强化。适合已经过完一轮基础的同学。</textarea></div>
        <div class="fld"><label>学段（最多 3 个）</label><div class="row" style="gap:6px;flex-wrap:wrap"><span class="tag dark">考研</span><span class="tag dark">大学</span></div></div>
        <div class="fld"><label>学科（最多 3 个）</label><div class="row" style="gap:6px"><span class="tag dark">数学</span></div></div>
        <div class="fld"><label>难度</label><div class="seg" style="align-self:flex-start"><button>基础</button><button class="on">强化</button><button>冲刺</button></div></div>
        <div class="fld"><label>标签</label><div class="row" style="gap:6px;flex-wrap:wrap">${["二轮", "真题", "随堂题"].map((t) => `<span class="tag">${t}</span>`).join("")}</div></div>
        <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn sm ghost" data-a="go" data-p="market">在“我上架的”里完整编辑</button>${live === "pending" ? "" : `<button class="btn sm" data-a="md-resubmit">提交修改</button>`}</div>
      </div>`);
  },
  "md-off": () => confirmBox("下架这门课程？", "下架后市场里搜不到；已经加入的 12,036 位学习者还能继续学。", "下架", () => { MD.listing = "off"; closeDrawer(); PAGES["market-detail"].all(); toast("已下架"); }),
  "md-withdraw": () => confirmBox("撤回修改申请？", "撤回后市场继续展示当前版本。", "撤回申请", () => { MD.listing = "live"; closeDrawer(); PAGES["market-detail"].all(); toast("已撤回申请"); }, false),
  "md-relist": () => { MD.listing = "pending"; closeDrawer(); PAGES["market-detail"].all(); toast("已提交重新上架，等待管理员审核"); },
  "md-resubmit": () => { MD.listing = "pending"; closeDrawer(); PAGES["market-detail"].all(); toast("修改已提交审核，旧版本照常展示"); },
});
