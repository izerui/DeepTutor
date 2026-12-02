"use strict";
/* ===== 2 对话工作台：会话列表 ＋ 对话 ＋ 右侧实时卡片（资料原文 / 小老师 / 生成文件） ===== */
const CHAT = { side: "src", page: 98, effort: "自动", quiz: null };

PAGES.chat = {
  render(el) {
    el.innerHTML = `${topnav("chat")}
    <div class="cwrap">
      <aside class="slist">
        <div class="row" style="padding:14px 12px 6px">
          <div style="position:relative;flex:1"><span class="hm-sic" style="top:9px">${ic("search", 15)}</span><input class="inp" style="height:36px;padding-left:34px" placeholder="搜索对话和追问"></div>
          <button class="btn sm" data-a="ch-new">${ic("plus", 15)}新对话</button>
        </div>
        <div style="flex:1;overflow:auto;padding:0 12px">
          ${SESSIONS.map((g) => `<div class="sgrp">${av(g.k, 18)}${g.g}</div>${g.items.map((s) => `<button class="sit ${s.on ? "on" : ""}" data-a="ch-sess"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${s.t}</span>${s.tag ? `<span class="tag">${s.tag}</span>` : ""}</button>`).join("")}`).join("")}
        </div>
        <div class="ch-foot"><button class="ibtn" data-a="toast" data-m="原型：打开生成文件管理">${ic("folder", 15)}生成文件 4</button><button class="ibtn" data-a="toast" data-m="原型：已归档的对话">已归档 7</button></div>
      </aside>

      <main class="cmain">
        <div class="ccard">
          <div class="ch-head">
            ${av("calc", 34)}
            <div style="min-width:0;flex:1"><div style="font-weight:600">隐函数求导，dy/dx 怎么出来的</div>
              <div class="muted small">高等数学 · 聊天 · 资料：同济七版（上册）、我的第 2 章笔记</div></div>
            <button class="ibtn" data-a="ch-export">${ic("upload", 15)}导出</button>
          </div>
          <div class="msgs ch-msgs" id="ch-msgs">
            <div class="m-me">
              <div class="ch-quote">${ic("quote", 14)}<span>由方程 e<sup>y</sup> + xy − e = 0 所确定的隐函数 y = y(x)……</span><span class="muted">p.98</span></div>
              书上这一步 dy/dx 是怎么解出来的？为什么两边对 x 求导时 e<sup>y</sup> 会多出一个 y′？
            </div>
            <div class="m-bot">${av("tutor", 30)}<div class="bd">
              <div class="who">导师 · 聊天</div>
              <div class="toolsum">
                <div class="r">${ic("search", 14)}先在《同济七版（上册）》里检索，命中 3 处<button class="link small" data-a="ch-tools" style="margin-left:auto">查看过程</button></div>
                <div class="r">${ic("check", 14)}读了原文 p.98 例 1、p.99 例 2</div>
                <div class="r">${ic("check", 14)}对照了你的笔记《第 2 章 导数》第 4 条</div>
              </div>
              <div class="ch-ans">
                <p>关键在于：<b>y 不是常数，而是 x 的函数</b>。所以对 e<sup>y</sup> 求导要用复合函数求导法则，外层 e<sup>u</sup> 求导还是 e<sup>u</sup>，再乘上内层 y 对 x 的导数 y′ <a class="pg" data-a="ch-page" data-p="98">p.98</a>。</p>
                <div class="ch-math">
                  <div>两边同时对 x 求导：</div>
                  <div class="eq">e<sup>y</sup>·<i>y′</i> + <i>y</i> + <i>x</i>·<i>y′</i> = 0</div>
                  <div>把含 y′ 的项放一边：</div>
                  <div class="eq"><i>y′</i> = − <span class="frac"><span><i>y</i></span><span><i>x</i> + e<sup>y</sup></span></span></div>
                </div>
                <p>你笔记里写的是“y′ = −y / x”，少了 e<sup>y</sup> 这一项，就是漏乘了 y′ 造成的。书上 p.99 例 2 用的是同一个套路，可以对照着看 <a class="pg" data-a="ch-page" data-p="99">p.99</a>。</p>
              </div>
              <div class="metaacts"><button class="ibtn" data-a="toast" data-m="已复制">${ic("copy", 14)}复制</button><button class="ibtn" data-a="toast" data-m="原型：朗读">${ic("volume", 14)}朗读</button><button class="ibtn" data-a="ch-save">${ic("note", 14)}存到笔记</button><button class="ibtn" data-a="ch-mentor">${ic("chat", 14)}问小老师</button><span style="margin-left:auto">2.3 万 tokens · 缓存命中 48%</span></div>

              <div class="askc" id="ch-quiz">
                <div class="row" style="gap:8px"><span class="tag ok">随堂检测</span><span class="muted small">答完会记进“隐函数求导”这一关的掌握证据</span></div>
                <div class="q">由 x<sup>2</sup> + y<sup>2</sup> = 1 确定的隐函数，在点 (0, 1) 处的 y′ 等于？</div>
                <div class="opts">${["−1", "0", "1", "不存在"].map((o, i) => `<button class="opt" data-a="ch-opt" data-i="${i}">${String.fromCharCode(65 + i)}. ${o}</button>`).join("")}</div>
                <div class="ft"><button class="btn sm dis" id="ch-submit" data-a="ch-submit">提交</button><span class="muted small" id="ch-qhint">先选一个答案</span></div>
              </div>
            </div></div>
          </div>
          <div class="composer ch-comp">
            <div class="hm-ctx"><span class="ctxchip">${ic("book", 13)}同济七版（上册）<button data-a="toast" data-m="原型：移除资料">${ic("x", 12)}</button></span><span class="ctxchip">${ic("note", 13)}第 2 章 导数笔记<button data-a="toast" data-m="原型：移除资料">${ic("x", 12)}</button></span></div>
            <textarea placeholder="接着问…"></textarea>
            <div class="bar">
              <button class="ibtn" data-a="ch-mode">${av("tutor", 18)}聊天${ic("down", 13)}</button>
              <button class="ibtn" data-a="ch-effort">${ic("cpu", 15)}推理强度 <b id="ch-eff" style="font-weight:600">${CHAT.effort}</b></button>
              <button class="ibtn" data-a="toast" data-m="原型：上传图片或 PDF">${ic("clip", 15)}附件</button>
              <span class="ch-ctx"><span class="ring"></span>上下文 11%</span>
              <button class="ibtn" data-a="toast" data-m="原型：开始语音输入" style="margin-left:auto" aria-label="语音">${ic("mic", 16)}</button>
              <button class="sendbtn" data-a="toast" data-m="原型：发送" aria-label="发送">${ic("up", 16)}</button>
            </div>
          </div>
        </div>
      </main>

      <aside class="cside"><div class="ccard">
        <div class="rtop"><div class="seg" id="ch-seg">
          <button class="on" data-a="ch-side" data-s="src">资料原文</button><button data-a="ch-side" data-s="mentor">小老师 <span class="tag" style="height:18px">1</span></button><button data-a="ch-side" data-s="files">生成文件</button>
        </div></div>
        <div class="rscroll" id="ch-side"></div>
      </div></aside>
    </div>`;
    this.side();
  },

  side() {
    const box = document.getElementById("ch-side");
    if (CHAT.side === "src") {
      const p98 = CHAT.page === 98;
      box.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:10px"><div><div style="font-weight:600">同济七版（上册）</div><div class="muted small">第二章 第四节 · 隐函数的导数</div></div><span class="tag">p.${CHAT.page}</span></div>
        <div class="ch-pagebox rise">
          ${p98 ? `<p><b>例 1</b>　求由方程 <span class="hl">e<sup>y</sup> + xy − e = 0 所确定的隐函数 y = y(x) 的导数</span>。</p>
          <p><b>解</b>　方程两边分别对 x 求导，注意 y 是 x 的函数，得</p><p class="c">e<sup>y</sup> · dy/dx + y + x · dy/dx = 0，</p><p>从而 dy/dx = − y / (x + e<sup>y</sup>)　(x + e<sup>y</sup> ≠ 0)。</p>`
          : `<p><b>例 2</b>　求由方程 <span class="hl">y<sup>5</sup> + 2y − x − 3x<sup>7</sup> = 0</span> 所确定的隐函数在 x = 0 处的导数。</p><p><b>解</b>　两边对 x 求导，5y<sup>4</sup> · y′ + 2y′ − 1 − 21x<sup>6</sup> = 0，</p><p class="c">y′ = (1 + 21x<sup>6</sup>) / (5y<sup>4</sup> + 2)。</p><p>x = 0 时 y = 0，代入得 y′|<sub>x=0</sub> = 1/2。</p>`}
        </div>
        <div class="muted small" style="margin:10px 0 16px">点对话里的页码，这里跟着翻页并高亮原句。</div>
        <div class="sub-h">这次检索命中</div>
        ${[[98, "例 1 · 隐函数求导", "e^y + xy − e = 0"], [99, "例 2 · 代入求值", "y^5 + 2y − x − 3x^7 = 0"], [102, "参数方程求导", "dy/dx = ψ′(t) / φ′(t)"]].map((h) => `<button class="hit ch-hit ${h[0] === CHAT.page ? "on" : ""}" data-a="ch-page" data-p="${h[0]}"><span class="tag">p.${h[0]}</span><span style="font-weight:500">${h[1]}</span><span class="muted small" style="font-family:var(--mono)">${h[2]}</span></button>`).join("")}`;
    } else if (CHAT.side === "mentor") {
      box.innerHTML = `<div class="ch-mt-src">${ic("quote", 14)}<span>“对 e<sup>y</sup> 求导要用复合函数求导法则”</span></div>
        <div class="muted small" style="margin:6px 0 14px">从上面的回答里选段打开，单独追问，不打断主对话。刷新后还在。</div>
        <div class="msgs" style="padding:0">
          <div class="m-me">为什么不能直接写成 e<sup>y</sup>？</div>
          <div class="m-bot">${av("mentor", 26)}<div class="bd"><div class="who">小老师</div><div class="tx">因为你在对 x 求导，不是对 y。想象 y = x<sup>2</sup>，那 e<sup>y</sup> 就是 e<sup>x²</sup>，它对 x 的导数是 e<sup>x²</sup>·2x，多出来的 2x 正是 y′。</div></div></div>
          <div class="m-me">懂了，所以多出来的就是链式法则里那一层。</div>
          <div class="m-bot">${av("mentor", 26)}<div class="bd"><div class="who">小老师</div><div class="tx">对。要不要我出一道类似的题，你自己求一次？</div><div class="mact"><button class="btn sm" data-a="toast" data-m="原型：小老师出题">出一道</button><button class="btn sm ghost" data-a="ch-side" data-s="src">先不用</button></div></div></div>
        </div>
        <div class="composer" style="margin:14px 0 0"><textarea placeholder="接着追问这一段"></textarea><div class="bar"><span class="muted small">追问围绕选中的这一段</span><button class="sendbtn" data-a="toast" data-m="原型：发送追问" aria-label="发送">${ic("up", 15)}</button></div></div>`;
    } else {
      box.innerHTML = `<div class="muted small" style="margin-bottom:12px">导师在这个对话里生成的文件。聊天里的附件一直能下载，这里只管理工作区副本。</div>
        <div class="ftree">${[["隐函数求导-推导过程.pdf", "86 KB", "11-30 21:14"], ["导数-错题整理.md", "4 KB", "11-28 22:03"], ["sinx_x_极限动画.html", "18 KB", "11-27 20:40"], ["第二章-复习卡片.apkg", "31 KB", "11-26 19:55"]].map((f) => `<div class="ch-file">${ic("file", 18)}<div style="flex:1;min-width:0"><div style="font-weight:500">${f[0]}</div><div class="muted small">${f[1]} · ${f[2]}</div></div><button class="ibtn" data-a="toast" data-m="已开始下载">${ic("upload", 14)}</button></div>`).join("")}</div>
        <button class="btn ghost" style="width:100%;margin-top:14px" data-a="ch-clean">清理工作区副本</button>`;
    }
  },
};

Object.assign(HANDLERS, {
  "ch-side": (b) => {
    CHAT.side = b.dataset.s;
    document.querySelectorAll("#ch-seg button").forEach((x) => x.classList.toggle("on", x.dataset.s === CHAT.side));
    PAGES.chat.side();
  },
  "ch-page": (b) => {
    CHAT.page = +b.dataset.p;
    CHAT.side = "src";
    document.querySelectorAll("#ch-seg button").forEach((x) => x.classList.toggle("on", x.dataset.s === "src"));
    PAGES.chat.side();
  },
  "ch-mentor": () => HANDLERS["ch-side"]({ dataset: { s: "mentor" } }),
  "ch-opt": (b) => {
    if (CHAT.quiz === "done") return;
    document.querySelectorAll("#ch-quiz .opt").forEach((x) => x.classList.toggle("on", x === b));
    CHAT.quiz = +b.dataset.i;
    const s = document.getElementById("ch-submit");
    s.classList.remove("dis");
    document.getElementById("ch-qhint").textContent = "提交后导师会讲解";
  },
  "ch-submit": () => {
    if (CHAT.quiz === null || CHAT.quiz === "done") return;
    const right = CHAT.quiz === 1;
    const q = document.getElementById("ch-quiz");
    q.classList.add("done");
    CHAT.quiz = "done";
    q.querySelectorAll(".opt").forEach((x, i) => { if (i === 1) x.classList.add("right"); else if (x.classList.contains("on")) x.classList.add("wrong"); });
    q.querySelector(".ft").innerHTML = right
      ? `<span class="tag ok">${ic("check", 13)}答对了</span><span class="muted small">两边求导 2x + 2y·y′ = 0，代入 (0, 1) 得 y′ = 0。已记进掌握证据。</span>`
      : `<span class="tag bad">答错了</span><span class="muted small">正确答案是 B。错因已记下：没把 y 当成 x 的函数。这道题进了错题本，明天复习。</span>`;
    toast(right ? "答对了，这一关的掌握度上升" : "已记入错题，明天复习", right);
  },
  "ch-effort": () => {
    const order = ["自动", "最小", "低", "中等", "高", "超高", "最高"];
    CHAT.effort = order[(order.indexOf(CHAT.effort) + 1) % order.length];
    document.getElementById("ch-eff").textContent = CHAT.effort;
    toast("推理强度：" + CHAT.effort + "（只对这个对话生效）");
  },
  "ch-mode": () => openModal(`<h3>导师的工作方式</h3><p class="muted">切换后从下一条消息开始生效。</p>
    <div class="hm-modes">${MODES.map((m) => `<button class="radio ${m.k === "tutor" ? "on" : ""}" data-a="close"><span class="dot"></span>${av(m.k, 32)}<span><b style="font-weight:600">${m.n}</b><br><span class="muted small">${m.d}</span></span></button>`).join("")}</div>`),
  "ch-tools": () => openModal(`<h3>导师做了什么</h3><p class="muted">回答前固定先查资料，不靠模型自己决定要不要查。</p>
    <div class="steps">${["在全书检索“隐函数 求导”，命中 p.98、p.99、p.102", "读原文 p.98 例 1（全文）", "读原文 p.99 例 2（全文）", "读你的笔记《第 2 章 导数》第 4 条", "写回答，每个说法标页码"].map((s) => `<div class="s done">${ic("check", 14)}${s}</div>`).join("")}</div>
    <div class="mfoot"><button class="btn" data-a="close">知道了</button></div>`),
  "ch-save": () => openModal(`<h3>存到笔记</h3><p class="muted">选一个笔记本，存进去后可以继续编辑、导出 Anki 卡片。</p>
    <div class="lst">${["第 2 章 导数", "高数错题本", "新建笔记本"].map((n, i) => `<label class="li"><input type="radio" name="nb" ${i ? "" : "checked"}>${n}</label>`).join("")}</div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ch-saved">存入</button></div>`),
  "ch-saved": () => { closeModal(); toast("已存进《第 2 章 导数》，来源会链接回这条回答"); },
  "ch-export": () => openModal(`<h3>导出这个对话</h3><div class="hm-modes">${["Markdown（引用原文写成引用块）", "PDF", "只导出导师生成的文件"].map((n, i) => `<button class="radio ${i ? "" : "on"}" data-a="close"><span class="dot"></span>${n}</button>`).join("")}</div>`),
  "ch-clean": () => openModal(`<h3>清理工作区副本？</h3><p class="muted">只删除内容没被改过的副本。聊天里的附件照样能下载；改过的副本会保留并提示你。</p>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn danger" data-a="ch-cleaned">清理 3 个</button></div>`),
  "ch-cleaned": () => { closeModal(); toast("已清理 3 个副本，1 个改过的已保留"); },
  "ch-sess": (b) => { document.querySelectorAll("#pg-chat .sit").forEach((x) => x.classList.toggle("on", x === b)); toast("原型只做了这一个对话的内容"); },
  "ch-new": () => openModal(`<h3>新对话</h3><div class="fld"><label>放在哪个科目下</label><select class="inp"><option>高等数学</option><option>线性代数</option><option>考研英语</option><option>不放进科目</option></select></div>
    <div class="fld"><label>导师的工作方式</label><div class="opts">${MODES.map((m, i) => `<button class="opt ${i ? "" : "on"}">${m.n}</button>`).join("")}</div></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">开始</button></div>`),
});
