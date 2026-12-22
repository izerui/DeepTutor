"use strict";
/* ===== 2 对话工作台：会话列表 ＋ 对话 ＋ 右侧实时卡片（资料原文 / 小老师 / 生成文件） ===== */
const CHAT = { side: "src", page: 98, effort: "自动", quiz: null, mode: "聊天", running: false, queue: 0, br: 2, tools: ["知识库检索", "推理", "GeoGebra"] };
const CHAT_MODES = MODES.concat([{ k: "partner", n: "视频讲解", d: "1～2 分钟带旁白的讲解动画" }]);
const CHAT_TOOLS = ["头脑风暴", "GeoGebra", "网络搜索", "执行", "推理", "论文搜索", "图像生成", "视频生成", "知识库检索"];

const CH_STARTERS = [["把隐函数求导讲给我听", "就第 2 章出 5 道题", "画出 x² + y² = 1 和它的切线"], ["帮我整理第 2 章的错题", "洛必达法则什么时候不能用", "用动画讲一下导数的几何意义"]];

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
          ${SESSIONS.map((g) => `<div class="sgrp">${av(g.k, 18)}${g.g}</div>${g.items.map((s, j) => `<div class="sit ch-sit ${s.on ? "on" : ""}" data-a="ch-sess"><span class="ch-st ${g.k === "eng" && j === 0 ? "run" : g.k === "calc" && j === 1 ? "unread" : ""}" title="${g.k === "eng" && j === 0 ? "运行中" : g.k === "calc" && j === 1 ? "有新回复" : ""}"></span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${s.t}</span>${s.tag ? `<span class="tag">${s.tag}</span>` : ""}<button class="ch-dots" data-a="ch-smenu" data-t="${s.t}" aria-label="对话菜单">${ic("dots", 15)}</button></div>${s.tag ? `<div class="ch-sub">${ic("chat", 12)}小老师：为什么要乘 y′</div>` : ""}`).join("")}`).join("")}
        </div>
        <div class="ch-foot"><button class="ibtn" data-a="ch-side" data-s="files">${ic("folder", 15)}生成文件 4</button><button class="ibtn" data-a="ch-archived">已归档 7</button></div>
      </aside>

      <main class="cmain">
        <div class="ccard">
          <div class="ch-head">
            ${av("calc", 34)}
            <div style="min-width:0;flex:1"><button class="ch-title" data-a="ch-rename" id="ch-title">隐函数求导，dy/dx 怎么出来的</button>
              <div class="muted small">高等数学 · 聊天 · 2 份资料</div></div>
            <button class="ibtn" data-a="ch-nav">${ic("list", 15)}我的提问</button><button class="ibtn" data-a="ch-save">${ic("note", 15)}存到笔记本</button><button class="ibtn" data-a="ch-export">${ic("upload", 15)}下载</button>
          </div>
          <div class="msgs ch-msgs" id="ch-msgs">
            <div class="m-me">
              <div class="ch-quote">${ic("quote", 14)}<span>由方程 e<sup>y</sup> + xy − e = 0 所确定的隐函数 y = y(x)……</span><span class="muted">p.98</span></div>
              书上这一步 dy/dx 是怎么解出来的？为什么两边对 x 求导时 e<sup>y</sup> 会多出一个 y′？
            </div>
            <div class="ch-uops"><button class="ibtn" data-a="ch-edit">${ic("edit", 13)}编辑</button><button class="ibtn" data-a="toast" data-m="已重新发送这条提问">${ic("refresh", 13)}重新发送</button><button class="ibtn" data-a="toast" data-m="已复制">${ic("copy", 13)}复制</button></div>
            <div class="m-bot">${av("tutor", 30)}<div class="bd">
              <div class="who row" style="gap:8px">导师 · 聊天<span class="ch-br"><button data-a="ch-branch" data-d="-1" aria-label="上一个分支">‹</button><span id="ch-brn">2 / 2</span><button data-a="ch-branch" data-d="1" aria-label="下一个分支">›</button></span></div>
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
              <div class="metaacts"><button class="ibtn" data-a="toast" data-m="已复制">${ic("copy", 14)}复制</button><button class="ibtn" data-a="toast" data-m="原型：朗读">${ic("volume", 14)}朗读</button><button class="ibtn" data-a="ch-save">${ic("note", 14)}存到笔记</button><button class="ibtn" data-a="ch-mentor">${ic("chat", 14)}问小老师 · 1</button><button class="ibtn" data-a="ch-regen">${ic("refresh", 14)}重新生成</button><button class="ibtn" data-a="ch-tools">${ic("tool", 14)}3 次工具调用</button><button class="ibtn" data-a="ch-delturn">${ic("trash", 14)}删除此轮</button><span style="margin-left:auto">2.3 万 tokens · 缓存命中 48%</span></div>

              <div class="askc" id="ch-quiz">
                <div class="row" style="gap:8px"><span class="tag ok">随堂检测</span><span class="muted small">答完会记进“隐函数求导”这一关的掌握证据</span></div>
                <div class="q">由 x<sup>2</sup> + y<sup>2</sup> = 1 确定的隐函数，在点 (0, 1) 处的 y′ 等于？</div>
                <div class="opts">${["−1", "0", "1", "不存在"].map((o, i) => `<button class="opt" data-a="ch-opt" data-i="${i}">${String.fromCharCode(65 + i)}. ${o}</button>`).join("")}</div>
                <div class="ft"><button class="btn sm dis" disabled id="ch-submit" data-a="ch-submit">提交</button><span class="muted small" id="ch-qhint">先选一个答案</span></div>
              </div>
            </div></div>
          </div>
          <div class="composer ch-comp">
            <div class="hm-ctx"><span class="ctxchip">${ic("book", 13)}同济七版（上册）<button data-a="toast" data-m="原型：移除资料">${ic("x", 12)}</button></span><span class="ctxchip">${ic("note", 13)}第 2 章 导数笔记<button data-a="toast" data-m="原型：移除资料">${ic("x", 12)}</button></span></div>
            <textarea id="ch-input" placeholder="接着问…"></textarea>
            <div class="bar">
              <button class="ibtn" data-a="ch-res" aria-label="选择资料">${ic("clip", 16)}资料</button>
              <button class="ibtn" data-a="ch-mode" id="ch-modebtn">${av("tutor", 18)}聊天${ic("down", 13)}</button>
              <details class="chat-options"><summary title="模型与工具" aria-label="模型与工具">${ic("tool",17)}</summary>
                <div>
                  <button class="ibtn" data-a="ch-toolpick">${ic("tool", 15)}工具 <b id="ch-tooln">3</b></button>
                  <button class="ibtn" data-a="ch-model">${ic("sparkle", 15)}默认模型</button>
                  <button class="ibtn" data-a="ch-effort">${ic("cpu", 15)}推理 <b id="ch-eff">${CHAT.effort}</b></button>
                  <span class="ch-ctx">上下文已用 11%</span>
                </div>
              </details>
              <button class="ibtn" data-a="toast" data-m="原型：开始语音输入" style="margin-left:auto" aria-label="语音">${ic("mic", 16)}</button>
              <button class="sendbtn" data-a="ch-send" id="ch-sendbtn" aria-label="发送">${ic("up", 16)}</button>
            </div>
          </div>
        </div>
      </main>

      <aside class="cside"><div class="ccard">
        <div class="rtop"><div class="seg" id="ch-seg">
          <button class="on" data-a="ch-side" data-s="src">资料原文</button><button data-a="ch-side" data-s="mentor">小老师 <span class="tag" style="height:18px">1</span></button><button data-a="ch-side" data-s="act">活动</button><button data-a="ch-side" data-s="files">文件</button>
        </div></div>
        <div class="rscroll" id="ch-side"></div>
      </div></aside>
    </div>`;
    this.side();
    const options=el.querySelector(".chat-options");
    options.addEventListener("focusout",e=>{if(!options.contains(e.relatedTarget))options.open=false;});
    options.addEventListener("keydown",e=>{if(e.key==="Escape") options.open=false;});
    if(location.hash==="#new") HANDLERS["ch-new"]();
    const params = new URLSearchParams(location.hash.slice(1));
    if(params.has("draft")){
      HANDLERS["ch-new"]();
      document.getElementById("ch-input").value=params.get("draft");
      document.querySelector(".ch-comp .hm-ctx").replaceChildren();
      history.replaceState(null,"",location.pathname+location.search);
    }
    const question = params.get("question");
    if (question) {
      history.replaceState(null, "", location.pathname + location.search);
      HANDLERS["ch-new"]();
      const mode=CHAT_MODES.find(m=>m.k===params.get("mode")) || CHAT_MODES[0];
      CHAT.mode=mode.n;
      document.getElementById("ch-modebtn").innerHTML=`${av(mode.k,18)}${mode.n}${ic("down",13)}`;
      const sources=params.getAll("source");
      const host=el.querySelector(".ch-comp .hm-ctx");
      host.replaceChildren();
      for(const source of sources){
        const chip=document.createElement("span");
        chip.className="ctxchip";
        chip.textContent=source;
        host.append(chip);
      }
      el.querySelector(".ch-head .muted").textContent=`${mode.n} · ${sources.length} 份资料`;
      document.getElementById("ch-input").value = question;
      HANDLERS["ch-send"]();
    }
  },

  side() {
    const box = document.getElementById("ch-side");
    if (CHAT.side === "src") {
      const p98 = CHAT.page === 98;
      const parametric = CHAT.page === 102;
      box.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:10px"><div><div style="font-weight:600">同济七版（上册）</div><div class="muted small">第二章 第四节 · ${parametric ? "参数方程求导" : "隐函数的导数"}</div></div><span class="tag">p.${CHAT.page}</span></div>
        <div class="ch-pagebox">
          ${parametric ? `<p><b>参数方程求导</b>　设 x = φ(t)，y = ψ(t)，且 φ′(t) ≠ 0。</p>
          <p><span class="hl">dy/dx = ψ′(t) / φ′(t)</span></p>
          <p>例如 x = t²，y = t³。当 t ≠ 0 时，dy/dx = 3t² / (2t) = 3t / 2。</p>`
          : p98 ? `<p><b>例 1</b>　求由方程 <span class="hl">e<sup>y</sup> + xy − e = 0 所确定的隐函数 y = y(x) 的导数</span>。</p>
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
    } else if (CHAT.side === "act") {
      box.innerHTML = `<div class="sub-h" style="margin-top:0">会话活动</div>
        <div class="steps" style="margin-top:0">${["21:12 你提问（带 p.98 引用）", "21:12 检索《同济七版（上册）》，命中 3 处", "21:13 读你的笔记《第 2 章 导数》", "21:13 回答完成，附 1 道随堂检测", "21:16 打开小老师追问 1 个"].map((x) => `<div class="s done">${ic("check", 13)}${x}</div>`).join("")}</div>
        <div class="sub-h">使用的工具</div><div class="row" style="flex-wrap:wrap;gap:6px">${["知识库检索", "推理", "GeoGebra"].map((t) => `<span class="tag">${t}</span>`).join("")}</div>
        <div class="sub-h">知识库</div><div class="lst"><div class="li">${ic("book", 15)}高等数学 · 同济七版（上册）<span class="muted small" style="margin-left:auto">跟随学习空间</span></div></div>
        <div class="sub-h">附件</div><div class="lst"><div class="li">${ic("file", 15)}第二章习题拍照.jpg<span class="muted small" style="margin-left:auto">1.2 MB</span></div></div>`;
    } else {
      box.innerHTML = `<div class="muted small" style="margin-bottom:12px">导师在这个对话里生成的文件。聊天里的附件一直能下载，这里只管理工作区副本。</div>
        <div class="ftree">${[["隐函数求导-推导过程.pdf", "86 KB", "11-30 21:14"], ["导数-错题整理.md", "4 KB", "11-28 22:03"], ["sinx_x_极限动画.html", "18 KB", "11-27 20:40"], ["第二章-复习卡片.apkg", "31 KB", "11-26 19:55"]].map((f) => `<div class="ch-file">${ic("file", 18)}<div style="flex:1;min-width:0"><div style="font-weight:500">${f[0]}</div><div class="muted small">${f[1]} · ${f[2]}</div></div><button class="ibtn" data-a="toast" data-m="已开始下载">${ic("upload", 14)}</button></div>`).join("")}</div>
        <button class="btn ghost" style="width:100%;margin-top:14px" data-a="ch-clean">清理工作区副本</button>`;
    }
  },
};

Object.assign(HANDLERS, {
  "ch-side": (b) => {
    if (CHAT.side === b.dataset.s) return;
    CHAT.side = b.dataset.s;
    document.querySelectorAll("#ch-seg button").forEach((x) => x.classList.toggle("on", x.dataset.s === CHAT.side));
    PAGES.chat.side();
  },
  "ch-page": (b) => {
    if (CHAT.side === "src" && CHAT.page === +b.dataset.p) return;
    CHAT.page = +b.dataset.p;
    CHAT.side = "src";
    document.querySelectorAll("#ch-seg button").forEach((x) => x.classList.toggle("on", x.dataset.s === "src"));
    PAGES.chat.side();
    document.querySelector("#ch-side .ch-pagebox").classList.add("dt-detail");
  },
  "ch-mentor": () => HANDLERS["ch-side"]({ dataset: { s: "mentor" } }),
  "ch-opt": (b) => {
    if (CHAT.quiz === "done") return;
    document.querySelectorAll("#ch-quiz .opt").forEach((x) => x.classList.toggle("on", x === b));
    CHAT.quiz = +b.dataset.i;
    const s = document.getElementById("ch-submit");
    s.disabled = false;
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
    <div class="hm-modes">${CHAT_MODES.map((m) => `<button class="radio ${m.n === CHAT.mode ? "on" : ""}" data-a="ch-pickmode" data-n="${m.n}" data-k="${m.k}"><span class="dot"></span>${av(m.k, 32)}<span><b style="font-weight:600">${m.n}</b><br><span class="muted small">${m.d}</span></span></button>`).join("")}</div>`),
  "ch-pickmode": (b) => {
    CHAT.mode = b.dataset.n;
    document.getElementById("ch-modebtn").innerHTML = `${av(b.dataset.k, 18)}${CHAT.mode}${ic("down", 13)}`;
    closeModal();
    toast("下一条消息用“" + CHAT.mode + "”");
  },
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
  "ch-new": () => {
    clearTimeout(CHAT.tm);
    CHAT.running = false;
    CHAT.queue = 0;
    document.getElementById("ch-sendbtn").innerHTML = ic("up",16);
    document.querySelectorAll(".ch-sit.on").forEach(el => el.classList.remove("on"));
    const box = document.getElementById("ch-msgs");
    document.getElementById("ch-title").textContent = "新对话";
    document.querySelector(".ch-head .muted").textContent="问导师";
    document.querySelector(".ch-comp .hm-ctx").replaceChildren();
    document.getElementById("ch-input").value="";
    document.getElementById("ch-input").placeholder="写下卡住的那一步…";
    document.querySelector("#pg-chat").classList.add("new-conversation");
    box.innerHTML = `<div class="ch-empty rise">${av("tutor", 56)}<h2 class="serif">哪里没想通？</h2>
      <div class="ch-starters" id="ch-starters">${CH_STARTERS[0].map((t) => `<button class="chip" data-a="ch-starter">${t}</button>`).join("")}</div>
      <div class="row" style="gap:8px;justify-content:center;margin-top:12px"><button class="ibtn" data-a="ch-shuffle">${ic("refresh", 14)}换一批</button><button class="ibtn" data-a="ch-guide">${ic("sparkle", 14)}生成学习引导</button></div>
      <button class="link small" style="margin-top:24px" data-a="ch-back">回到“隐函数求导”对话</button></div>`;
  },
  "ch-back": () => { location.hash="";location.reload(); },
  "ch-shuffle": () => { CHAT.sh = ((CHAT.sh || 0) + 1) % CH_STARTERS.length; document.getElementById("ch-starters").innerHTML = CH_STARTERS[CHAT.sh].map((t) => `<button class="chip" data-a="ch-starter">${t}</button>`).join(""); },
  "ch-starter": (b) => { document.getElementById("ch-input").value = b.textContent; document.getElementById("ch-input").focus(); },
  "ch-guide": (b) => { b.innerHTML = `<span class="spin"></span>生成中`; setTimeout(() => { document.getElementById("ch-starters").innerHTML = ["按你最近的错题：先补隐函数求导", "第 6 关还差检测题，现在做 3 道", "复习到期的“两个重要极限”"].map((t) => `<button class="chip" data-a="ch-starter">${t}</button>`).join(""); b.innerHTML = `${ic("check", 14)}已按你的学习情况生成`; }, 1100); },
  "ch-smenu": (b, e) => {
    e.stopPropagation();
    openModal(`<h3>${b.dataset.t}</h3><div class="more-grid" style="grid-template-columns:1fr 1fr">${[["edit", "重命名对话", "ch-rename"], ["star", "置顶", "toast:已置顶"], ["folder", "移动到科目", "ch-move"], ["layers", "移动到学习空间", "ch-move"], ["upload", "归档", "toast:已归档，可在“已归档”里恢复"], ["refresh", "恢复默认顺序", "toast:已恢复默认顺序"]].map((x) => `<button class="more-it" ${x[2].startsWith("toast:") ? `data-a="toast" data-m="${x[2].slice(6)}"` : `data-a="${x[2]}"`}>${ic(x[0], 17)}<span><b>${x[1]}</b></span></button>`).join("")}</div>
      <div class="mfoot"><button class="btn danger" style="margin-right:auto" data-a="ch-delsess" data-t="${b.dataset.t}">删除对话</button><button class="btn ghost" data-a="close">关闭</button></div>`);
  },
  "ch-delsess": (b) => confirmBox("删除这个对话？", `“${b.dataset.t}”和它下面的小老师追问会一起删除，不能恢复。`, "删除", () => toast("已删除")),
  "ch-move": () => openModal(`<h3>移动到</h3><div class="hm-modes">${["高等数学", "线性代数", "考研英语", "未分类", "其他学习空间：高一下学期"].map((n, i) => `<button class="radio ${i ? "" : "on"}" data-a="ch-moved" data-n="${n}"><span class="dot"></span>${n}</button>`).join("")}</div>`),
  "ch-moved": (b) => { closeModal(); toast("已移动到“" + b.dataset.n + "”"); },
  "ch-archived": () => openModal(`<h3>已归档的对话</h3><div class="lst">${["第 1 章极限练习", "期中复习计划", "英语作文批改", "矩阵乘法为什么不交换", "概率论第一讲", "考研时间表", "选择学校的问题"].map((t) => `<div class="li">${t}<button class="btn sm ghost" style="margin-left:auto" data-a="toast" data-m="已恢复到对话列表">恢复</button></div>`).join("")}</div><div class="mfoot"><button class="btn ghost" data-a="close">关闭</button></div>`),
  "ch-rename": () => openModal(`<h3>重命名对话</h3><input class="inp" id="ch-newname" value="${document.getElementById("ch-title").textContent}"><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ch-renamed">保存</button></div>`),
  "ch-renamed": () => { const v = document.getElementById("ch-newname").value.trim(); if (!v) { toast("名称不能为空", false); return; } document.getElementById("ch-title").textContent = v; closeModal(); toast("已重命名"); },
  "ch-nav": () => openModal(`<h3>跳到你的某个提问</h3><div class="lst"><div class="li" data-a="close" style="cursor:pointer">${ic("quote", 14)}书上这一步 dy/dx 是怎么解出来的？</div><div class="li muted">本对话目前只有 1 个提问</div></div>`),
  "ch-edit": () => openModal(`<h3>编辑提问</h3><p class="muted">保存后从这里重新回答，原来的回答保留为另一个分支。</p><textarea class="ta" rows="4">书上这一步 dy/dx 是怎么解出来的？为什么两边对 x 求导时 e^y 会多出一个 y′？</textarea><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="ch-edited">保存并重新回答</button></div>`),
  "ch-edited": () => { closeModal(); CHAT.br = 3; document.getElementById("ch-brn").textContent = "3 / 3"; toast("已生成新分支 3 / 3"); },
  "ch-branch": (b) => { const max = CHAT.br > 2 ? CHAT.br : 2; CHAT.cur = Math.min(max, Math.max(1, (CHAT.cur || max) + +b.dataset.d)); document.getElementById("ch-brn").textContent = `${CHAT.cur} / ${max}`; toast(CHAT.cur === max ? "这是最新的回答" : "看的是第 " + CHAT.cur + " 个回答"); },
  "ch-regen": () => { CHAT.br += 1; CHAT.cur = CHAT.br; document.getElementById("ch-brn").textContent = `${CHAT.br} / ${CHAT.br}`; toast("已重新生成，旧回答保留为分支"); },
  "ch-delturn": () => confirmBox("删除此轮对话？", "这条提问和导师的回答都会删除，小老师追问一起删除。", "删除", () => toast("已删除此轮")),
  "ch-res": () => openModal(`<h3>给导师加点东西</h3><p class="muted">选中的内容只在这个对话里生效。</p><div class="more-grid">${[["upload", "上传附件", "图片、Office 文档、代码和文本"], ["book", "知识库", "选择知识库 / 无知识库 / 跟随学习空间"], ["text", "回答风格", "简洁、详细、像老师讲课"], ["users", "询问伙伴", "或组织伙伴讨论"], ["sparkle", "技能", "调用已装好的技能"], ["cpu", "MCP", "接入的外部工具"], ["cards", "书籍", "从书里引用一章"], ["note", "笔记本", "带上一页笔记"], ["list", "题库", "带上错题"], ["user", "人格", "换一种导师性格"], ["layers", "记忆", "让导师参考你的学习档案"], ["pen", "创建技能或人格", "在聊天里起草，确认后保存"]].map((x) => `<button class="more-it" data-a="${x[0] === "pen" ? "ch-create" : "close"}">${ic(x[0], 17)}<span><b>${x[1]}</b><br><span class="muted small">${x[2]}</span></span></button>`).join("")}</div>`, true),
  "ch-create": () => {
    closeModal();
    const box = document.getElementById("ch-msgs");
    box.insertAdjacentHTML("beforeend", `<div class="m-bot rise">${av("tutor", 30)}<div class="bd"><div class="who">导师 · 创建模式</div><div class="askc"><div class="row" style="gap:6px"><span class="tag warn">技能草稿</span><span class="muted small">在你确认之前不会保存任何内容</span></div>
      <div class="q">错题复盘助手</div><div class="muted">读一道错题，先问你当时怎么想的，再指出错因，最后出一道同类题。</div>
      <div class="ft" style="margin-top:10px"><button class="btn sm" data-a="ch-createok">确认并保存</button><button class="btn sm ghost" data-a="toast" data-m="原型：继续修改草稿">接着改</button><button class="link small" data-a="toast" data-m="已退出创建模式">退出创建模式</button></div></div></div></div>`);
    box.scrollTop = box.scrollHeight;
  },
  "ch-createok": (b) => { b.closest(".askc").innerHTML = `<span class="tag ok">${ic("check", 13)}已保存到学习空间 › 技能</span>`; toast("技能已保存"); },
  "ch-toolpick": () => openModal(`<h3>这次可以用的工具</h3><div class="hm-modes">${CHAT_TOOLS.map((t) => `<label class="radio" style="align-items:center"><input type="checkbox" data-a="ch-tool" data-t="${t}" ${CHAT.tools.includes(t) ? "checked" : ""}> ${t}</label>`).join("")}</div><div class="mfoot"><button class="btn" data-a="close">完成</button></div>`),
  "ch-tool": (b) => { const t = b.dataset.t; CHAT.tools = b.checked ? CHAT.tools.concat(t) : CHAT.tools.filter((x) => x !== t); document.getElementById("ch-tooln").textContent = CHAT.tools.length; },
  "ch-model": () => openModal(`<h3>选择模型</h3><div class="hm-modes">${[["默认", "跟随学习空间设置"], ["系统默认", "管理员配置的默认模型"], ["claude-opus-5-5", "推理更强，较慢"], ["deepseek-v4", "便宜，适合日常问答"]].map((m, i) => `<button class="radio ${i ? "" : "on"}" data-a="close"><span class="dot"></span><span><b style="font-weight:600">${m[0]}</b><br><span class="muted small">${m[1]}</span></span></button>`).join("")}</div>`),
  "ch-send": () => {
    const inp = document.getElementById("ch-input");
    const v = inp.value.trim();
    if (CHAT.running) {
      if (!v) { CHAT.running = false; clearTimeout(CHAT.tm); const t = document.getElementById("ch-typing"); if (t) t.innerHTML = '<span class="muted">已停止生成。</span>'; document.getElementById("ch-sendbtn").innerHTML = ic("up", 16); toast("已停止生成"); return; }
      CHAT.queue += 1; inp.value = ""; toast(`已加入队列（${CHAT.queue}），这条回答完再发`); return;
    }
    if (!v) { toast("先写下想问的", false); return; }
    const box = document.getElementById("ch-msgs");
    inp.value = "";
    box.querySelector(".ch-empty")?.remove();
    const message = document.createElement("div");
    message.className = "m-me rise";
    message.textContent = v;
    box.append(message);
    box.insertAdjacentHTML("beforeend", `<div class="m-bot rise">${av("tutor", 30)}<div class="bd"><div class="who">导师 · ${CHAT.mode}</div><div class="tx" id="ch-typing"><span class="row" style="gap:8px"><span class="spin"></span><span class="muted">先查资料…</span></span></div></div></div>`);
    box.scrollTop = box.scrollHeight;
    CHAT.running = true;
    document.getElementById("ch-sendbtn").innerHTML = `<span class="ch-stop"></span>`;
    CHAT.tm = setTimeout(() => {
      CHAT.running = false;
      const t = document.getElementById("ch-typing");
      t.removeAttribute("id");
      t.innerHTML = v.includes("参数方程") ? `参数方程求导是 dy/dx = ψ′(t) / φ′(t)，前提是 φ′(t) ≠ 0 <a class="pg" data-a="ch-page" data-p="102">p.102</a>。`
        : /隐函数|dy\/dx/.test(v) ? `对等式两边求导，把 y 看成 x 的函数。例如 e<sup>y</sup> 的导数是 e<sup>y</sup> · y′，再把含 y′ 的项移到一边。<a class="pg" data-a="ch-page" data-p="98">p.98</a>`
        : "你想先看一个例子，还是从最困惑的那一步开始？";
      document.getElementById("ch-sendbtn").innerHTML = ic("up", 16);
      if (CHAT.queue) { toast(`开始发送队列里的 ${CHAT.queue} 条`); CHAT.queue = 0; }
    }, 2600);
  },
});
