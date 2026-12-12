"use strict";
/* ===== 1 首页 · 今天学什么（含学习市场） ===== */
PAGES.home = {
  render(el) {
    el.innerHTML = `${topnav("home")}
    <div class="pbody" id="home-body">
      <div class="hero">
        <div class="dt-grid" aria-hidden="true"><i></i></div>
        ${[18,76].map((x,i) => `<i class="dt-meteor" aria-hidden="true" style="left:${x}%;animation-delay:${i*4}s"></i>`).join("")}
        <div class="avrow">${MODES.map((m) => av(m.k, 60)).join("")}</div>
        <h1>今天想学会什么？</h1>
        <p class="lead">问一道题，读一份资料，或者接着昨天的精通之路往下学。</p>
        <div class="askbox">
          <textarea id="home-ask" placeholder="比如：隐函数求导里 dy/dx 是怎么解出来的？"></textarea>
          <div class="hm-ctx" id="home-ctx">
            <span class="ctxchip">${ic("book", 14)}高等数学 · 同济七版<button data-a="home-unctx" aria-label="移除资料">${ic("x", 12)}</button></span>
          </div>
          <div class="bar">
            <button class="ibtn" data-a="home-mode">${av(HOME.mode, 20)}<span id="home-mode-n">${MODES.find((m) => m.k === HOME.mode).n}</span>${ic("down", 14)}</button>
            <button class="ibtn" data-a="home-res">${ic("layers", 16)}选资料</button>
            <button class="ibtn" data-a="toast" data-m="原型：选择图片或 PDF 上传">${ic("clip", 16)}附件</button>
            <button class="sendbtn" data-a="home-send" aria-label="发送">${ic("up", 18)}</button>
          </div>
        </div>
        <div class="chips">
          ${["隐函数求导里 dy/dx 怎么解出来", "先问问我的基础，再给我排洛必达的学法", "就第 3 章出 5 道题", "画一个 sin x / x 趋近 0 的动画"].map((c) => `<button class="chip" data-a="home-chip">${c}</button>`).join("")}
        </div>
      </div>

      <section class="band">
        <div class="hm-bh">
          <div><h2>今天该做的 <span class="dt-mark">5 件事</span></h2><p class="muted" style="margin:0">按科目推荐的先后排好了：先复习到期的，再处理错题，然后接着学。</p></div>
          <div class="hm-sum">
            <div><b>2</b><span>到期复习</span></div><div><b>3</b><span>未结错题</span></div><div><b>42%</b><span>高数掌握</span></div>
          </div>
        </div>
        <div class="working">
          <div class="wlist">
            <p class="lab">按推荐顺序</p>
            ${TODAY.map((t, i) => `<button class="witem ${i === 0 ? "on" : ""}" data-a="home-today" data-i="${i}">
              ${av(t.k, 36)}<div style="min-width:0"><div class="t">${t.t}</div><div class="s ${t.tone ? "tone-" + t.tone : "run"}">${t.s}<span class="muted"> · ${t.min}</span></div></div></button>`).join("")}
          </div>
          <div class="wpane" id="home-pane"></div>
        </div>
      </section>

      <section class="sec2">
        <div class="row" style="justify-content:space-between;align-items:flex-end"><h2>学习市场新上架</h2><button class="btn ghost" data-a="go" data-p="market">去学习市场</button></div>
        <p class="muted" style="margin:0">作者发布的课程、练习集、书籍和路径。加入后会出现在你的科目和练习里。</p>
        <div class="mfilter">
          <div class="seg" id="home-mseg">${MKT_TYPES.map((c, i) => `<button class="${i ? "" : "on"}" data-a="home-mcat" data-c="${c}">${c}</button>`).join("")}</div>
          <div style="margin-left:auto;width:280px;position:relative"><span class="hm-sic">${ic("search", 16)}</span><input class="inp" style="padding-left:36px" placeholder="搜索课程、书籍、练习集"></div>
        </div>
        <div class="mgrid" id="home-mgrid"></div>
      </section>
    </div>`;
    this.pane(0);
    document.getElementById("home-ask").addEventListener("keydown", e => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      HANDLERS["home-send"]();
    });
    this.grid("全部");
  },

  pane(i) {
    const t = TODAY[i];
    const pane = document.getElementById("home-pane");
    let body = "";
    if (t.go === "practice") {
      body = `<div class="hm-q">
          <div class="row" style="gap:8px"><span class="tag ${t.tone}">${t.s}</span><span class="muted small">来自 ${t.k === "calc" ? "精通之路第 2 关" : "线性代数题库"} · 上次答错于 11 月 26 日</span></div>
          <p class="hm-qt">${t.k === "linear" ? "计算 3 阶行列式，按第 2 行展开时，代数余子式的符号怎么定？" : "求极限 lim<sub>x→0</sub> (1 + 2x)<sup>1/x</sup>"}</p>
          <div class="hm-why">${ic("flag", 15)}<span>上次的错因：${t.k === "linear" ? "把 (−1)<sup>i+j</sup> 的 i、j 记反了" : "把指数 1/x 当成常数，直接代入 x = 0"}</span></div>
        </div>
        <div class="row" style="margin-top:18px"><button class="btn" data-a="go" data-p="practice">开始复习</button><button class="btn ghost" data-a="toast" data-m="已推迟到明天">推迟到明天</button></div>`;
    } else if (t.go === "learn") {
      body = `<div class="row" style="gap:14px">${av("calc", 52)}<div><div class="serif" style="font-size:22px">高等数学</div><div class="muted">精通之路 5/12 关 · 预计还要 9 天</div></div></div>
        <div class="hm-path">${OUTLINE.slice(0, 3).map((u) => u.items.map((it) => `<span class="pd ${it.st}" title="${it.t}"></span>`).join("")).join('<span class="pgap"></span>')}</div>
        <div class="hm-cur"><div class="muted small">现在这一关</div><div style="font-weight:600;font-size:16px">隐函数与参数方程求导</div><div class="muted">讲解看到第 2 段，还没做检测题。</div></div>
        <div class="row" style="margin-top:18px"><button class="btn" data-a="go" data-p="learn">接着学</button><button class="btn ghost" data-a="go" data-p="learn">看大纲</button></div>`;
    } else {
      body = `<div class="row" style="gap:14px">${av("eng", 52)}<div><div class="serif" style="font-size:22px">阅读练习 Unit 3</div><div class="muted">考研英语 · 读到第 3 段 · 划线 6 处</div></div></div>
        <blockquote class="hm-quote">“The idea that plants have some degree of consciousness first took root in the early 2000s…”</blockquote>
        <div class="muted">上次让导师解释了 2 个长难句，都在原文旁边留着。</div>
        <div class="row" style="margin-top:18px"><button class="btn" data-a="go" data-p="read">继续阅读</button></div>`;
    }
    pane.innerHTML = `<div class="wcard"><div class="h">${av(t.k, 26)}<span>${t.t}</span></div><div class="b">${body}</div></div>`;
  },

  grid(cat) {
    const list = MARKET.filter((m) => cat === "全部" || m.type === cat);
    document.getElementById("home-mgrid").innerHTML = list.length ? list.map((m) => `<div class="mcard" data-a="home-mkt" data-n="${m.n}">
        <div class="row" style="justify-content:space-between">${av(m.k, 44)}<span class="tag line">${m.type}</span></div>
        <div class="nm">${m.n}</div><div class="by">${m.by}</div><div class="ds">${m.d}</div>
        <div class="meta">${m.meta.map((x) => `<span class="tag">${x}</span>`).join("")}</div>
        <div class="acts"><button class="btn sm" data-a="home-join" data-n="${m.n}" data-t="${m.act}">${m.act}</button><button class="btn sm ghost" data-a="home-mkt" data-n="${m.n}">详情</button></div>
      </div>`).join("") : `<div class="hm-empty">这一类还没有内容。</div>`;
  },
};

const HOME = { mode: "tutor" };

Object.assign(HANDLERS, {
  "home-today": (b) => {
    if (b.classList.contains("on")) return;
    document.querySelectorAll("#pg-home .witem").forEach((x) => x.classList.toggle("on", x === b));
    PAGES.home.pane(+b.dataset.i);
    document.querySelector("#home-pane .wcard").classList.add("dt-detail");
  },
  "home-chip": (b) => { document.getElementById("home-ask").value = b.textContent; },
  "home-send": () => {
    const v = document.getElementById("home-ask").value.trim();
    if (!v) { toast("先写下想问的问题", false); return; }
    const params = new URLSearchParams({question:v});
    location.href = `${FILES.chat}#${params}`;
  },
  "home-unctx": (b) => { b.closest(".ctxchip").remove(); toast("这次不带资料，导师只用通用知识回答"); },
  "home-mode": () => openModal(`<h3>导师怎么帮你</h3><p class="muted">选一种工作方式，之后在对话里随时能换。</p>
    <div class="hm-modes">${MODES.map((m) => `<button class="radio ${m.k === HOME.mode ? "on" : ""}" data-a="home-pick" data-k="${m.k}"><span class="dot"></span>${av(m.k, 32)}<span><b style="font-weight:600">${m.n}</b><br><span class="muted small">${m.d}</span></span></button>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button></div>`),
  "home-pick": (b) => {
    HOME.mode = b.dataset.k;
    const m = MODES.find((x) => x.k === HOME.mode);
    const btn = document.querySelector('[data-a="home-mode"]');
    btn.innerHTML = `${av(m.k, 20)}<span>${m.n}</span>${ic("down", 14)}`;
    closeModal();
    toast("已切换为：" + m.n);
  },
  "home-res": () => openModal(`<h3>这次带哪些资料</h3><p class="muted">导师回答前会先在选中的资料里检索，回答带页码。</p>
    <div class="lst">${[["知识库", "高等数学 · 同济七版", true], ["知识库", "考研数学真题 2010–2024", false], ["笔记", "第 2 章 导数笔记", false], ["书籍", "线性代数：从几何看矩阵", false], ["题库", "高数错题 3 道", false]].map((r) => `<label class="li"><input type="checkbox" ${r[2] ? "checked" : ""}><span class="tag">${r[0]}</span>${r[1]}</label>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">用这些资料</button></div>`),
  "home-mcat": (b) => {
    document.querySelectorAll("#home-mseg button").forEach((x) => x.classList.toggle("on", x === b));
    PAGES.home.grid(b.dataset.c);
  },
  "home-join": (b, e) => {
    e.stopPropagation();
    const item = MK_ITEMS.find(x => x.n === b.dataset.n);
    if (item && b.dataset.t === "试读") return openCatalogItem(item);
    if (item && !item.joined) {
      item.joined = true;
      item.learners++;
      saveCatalogItem(item);
    }
    b.textContent = b.dataset.t === "试读" ? "试读中" : "已加入";
    b.classList.add("dis");
    toast(`“${b.dataset.n}”${b.dataset.t === "试读" ? "已打开试读" : "已加入，可在科目和练习里找到"}`);
  },
  "home-detail": b => openCatalogItem(MK_ITEMS.find(x => x.n === b.dataset.n)),
  "home-mkt": (b, e) => {
    if (e.target.closest('[data-a="home-join"]')) return;
    const m = MARKET.find((x) => x.n === b.dataset.n);
    openDrawer(document.getElementById("pg-home"), `<div class="dh">${av(m.k, 44)}<div><div class="serif" style="font-size:19px">${m.n}</div><div class="muted small">${m.type} · ${m.by}</div></div><button class="xbtn" data-a="xdrawer">${ic("x", 18)}</button></div>
      <div class="db"><p>${m.d}</p>
        <div class="dsec"><h4>包含什么</h4><div class="muted">${m.meta.join("，")}。加入后内容按你的学习空间单独保存，作者看不到你的对话。</div></div>
        <div class="dsec"><h4>适合谁</h4><div class="muted">已学完基础、准备二轮强化的同学。没学过的部分，导师会先补讲再出题。</div></div>
        <div class="dsec"><h4>作者能看到什么</h4><div class="muted">只看到练习集的提交和成绩：首次分、最高分、尝试次数和逐题错误率。</div></div>
        <button class="btn ghost" style="width:100%;margin-bottom:8px" data-a="home-detail" data-n="${m.n}">查看完整介绍</button><button class="btn" style="width:100%" data-a="home-join" data-n="${m.n}" data-t="${m.act}">${m.act}</button>
      </div>`);
  },
});
