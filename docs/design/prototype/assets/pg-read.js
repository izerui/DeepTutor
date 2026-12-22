"use strict";
/* ===== 4 沉浸阅读：左边原文（选段工具条、标注），右边阅读伙伴，讲解带页码、原文跟着高亮 ===== */
const READ = { sel: true, follow: true, size: 18, focus: 0 };
const READ_DOCS = [
  {title:"阅读练习 Unit 3：植物会“感知”吗", progress:"第 2 页 · 划线 6 处"},
  {title:"阅读练习 Unit 2：城市与睡眠", progress:"读完 · 测一测 3/3",
    text:["For residents of a busy city, the streets may never be entirely quiet. Yet the noise that wakes them is often a sudden change rather than the steady sound of traffic.",
      "A delivery truck stopping beneath a window can interrupt a quiet night. Measuring only the average sound level may hide these brief interruptions."],
    tip:"第一段的 rather than 把突发变化和持续的车流声作了对比。", question:"What may an average sound level hide?", answers:["Brief interruptions","The size of the city"], correct:0},
  {title:"阅读练习 Unit 1：工作的意义", progress:"读完",
    text:["Two people can do the same job and describe it in quite different ways. One sees a list of tasks. The other sees the people who benefit from the work.",
      "The difference lies not in their job titles, but in the connections they make between an ordinary task and its purpose."],
    tip:"not in … but in … 指出了不同感受的真正来源。",question:"What changes the way people describe their work?",answers:["Their job titles","How they understand its purpose"],correct:1},
  {title:"长难句 30 讲（视频）",progress:"看到 12:40",transcript:true,
    text:["12:40　先找主干，再看修饰。","The report that the researchers published last month has changed the way we understand sleep.",
      "13:05　主语是 The report，谓语是 has changed。that 引出的定语从句说明是哪一份报告。"],
    tip:"暂时拿掉 that 到 last month，句子仍然完整。",question:"哪个词组是主句的谓语？",answers:["published","has changed"],correct:1},
];

const PASSAGE = [
  "For most of history, plants were treated as the quiet background of life on Earth: they grow, they bend toward the light, and that is all. Over the past two decades, however, a small group of botanists has begun to ask a more provocative question — whether plants, in some limited sense, can sense and respond to their surroundings in ways that look surprisingly like decision-making.",
  "The evidence is intriguing. <span class=\"mk y\">Roots growing in soil will turn away from a patch of salt long before they touch it</span>, and some vines appear to “choose” the support they climb by testing several options first. When a caterpillar chews on a leaf, chemical signals travel through the plant within minutes, and neighbouring plants may raise their own defences in response.",
  "<span class=\"mk g\" id=\"rd-s1\">Critics argue that calling this behaviour “intelligent” confuses a description of what a plant does with an explanation of how it does it.</span> A thermostat also responds to its environment, they point out, but no one suggests that it thinks. What matters, in their view, is not whether the response is useful, but whether anything is being experienced.",
  "The debate is unlikely to be settled soon. Yet it has already changed how researchers design their experiments, pushing them to measure what plants actually do over days and weeks, rather than assuming in advance that there is nothing worth measuring.",
];

PAGES.read = {
  render(el,index=Number(new URLSearchParams(location.search).get("doc"))) {
    READ.focus=READ_DOCS[index]?index:0;
    if(location.hash==="#import")queueMicrotask(()=>HANDLERS["rd-add"]());
    el.innerHTML = `${topnav("read")}
    <div class="cwrap rd-wrap">
      <aside class="slist rd-toc">
        <div class="row" style="padding:14px 14px 4px;justify-content:space-between"><button class="ibtn" data-a="rd-lib" style="padding:0 6px">${ic("folder", 14)}考研英语${ic("down", 12)}</button><button class="ibtn" data-a="rd-add">${ic("plus", 14)}添加</button></div>
        ${READ_DOCS.map(({title, progress, transcript}, i) => `<button class="sit ${i === READ.focus ? "on" : ""}" aria-current="${i === READ.focus}" title="${title}" data-a="rd-select" data-i="${i}">${ic(transcript ? "play" : "file", 16)}<span style="min-width:0"><span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${title}</span><span class="muted small">${progress}</span></span></button>`).join("")}
        <div class="sgrp" style="margin-top:10px">本篇的标注</div>
        <div style="padding:0 12px;overflow:auto;flex:1">
          ${[["y", "Roots growing in soil will turn away…", "生词：patch"], ["g", "Critics argue that calling this…", "好句 · 问过导师"], ["b", "rather than assuming in advance…", "批注：rather than 后接动名词"]].map((n) => `<div class="rd-note"><span class="rd-sw ${n[0]}"></span><div style="min-width:0"><div class="rd-nq">${n[1]}</div><div class="muted small">${n[2]}</div></div></div>`).join("")}
        </div>
      </aside>

      <main class="rd-main">
        <div class="rd-bar">
          <div style="min-width:0"><div style="font-weight:600">阅读练习 Unit 3：植物会“感知”吗</div><div class="muted small">PDF · 3 页 · 第 2 页</div></div>
          <div class="row" style="margin-left:auto;gap:4px">
            <button class="ibtn" data-a="rd-size">${ic("text", 15)}字号 ${READ.size}</button>
            <button class="ibtn" data-a="toast" data-m="原型：开始朗读本页">${ic("volume", 15)}朗读</button>
            <button class="ibtn" data-a="rd-quiz">${ic("check", 15)}就这一页测一测</button>
            <button class="ibtn" data-a="rd-more" aria-label="更多操作" title="更多操作">${ic("dots", 15)}</button>
          </div>
        </div>
        <div class="rd-scroll"><article class="rd-paper" id="rd-paper" style="font-size:${READ.size}px">
          <div class="rd-pn">p.2</div>
          ${PASSAGE.map((p, i) => `<p data-i="${i}">${p}</p>`).join("")}
          <div class="rd-pop" id="rd-pop">
            <div class="row" style="gap:6px;padding:2px 2px 8px;border-bottom:1px solid #3A3833">
              ${["y", "g", "b", "p", "v"].map((c) => `<button class="rd-c ${c}" data-a="rd-color" aria-label="颜色"></button>`).join("")}
              <span class="rd-div"></span>
              <button class="rd-ib" data-a="toast" data-m="已加下划线" aria-label="下划线">${ic("pen", 15)}</button>
              <button class="rd-ib" data-a="rd-anno" aria-label="批注">${ic("note", 15)}</button>
              <button class="rd-ib" data-a="toast" data-m="已保存引用，可从标注列表跳回" aria-label="保存引用">${ic("quote", 15)}</button>
            </div>
            <div class="row" style="gap:2px;padding-top:6px">
              <button class="rd-tb pri" data-a="rd-ask" data-k="ask">${ic("chat", 14)}提问</button>
              <button class="rd-tb" data-a="rd-ask" data-k="explain">解释</button>
              <button class="rd-tb" data-a="rd-ask" data-k="translate">翻译</button>
              <button class="rd-tb" data-a="rd-ask" data-k="guide">引导我</button>
            </div>
          </div>
        </article></div>
      </main>

      <aside class="cside rd-side"><div class="ccard">
        <div class="rtop">${av("reader", 28)}<div style="flex:1"><div style="font-weight:600">阅读伙伴</div><div class="muted small">只依据这份资料回答，讲到哪页原文跟到哪页</div></div></div>
        <div class="msgs" id="rd-msgs" style="padding:16px 18px">
          <div class="m-me"><div class="ch-quote">${ic("quote", 13)}<span>Critics argue that calling this behaviour “intelligent”…</span><span class="muted">p.2</span></div>解释一下这段</div>
          <div class="m-bot">${av("reader", 26)}<div class="bd"><div class="who">阅读伙伴</div>
            <div class="rd-ans"><p><b>主干</b>：Critics argue that <i>calling this behaviour “intelligent”</i> confuses A with B. 动名词短语 calling… 作 that 从句的主语 <a class="pg" data-a="rd-jump" data-i="2">p.2 ¶3</a>。</p>
            <p><b>意思</b>：批评者认为，把这种行为称为“智能”，是把“植物做了什么”的描述，和“它是怎么做到的”的解释混为一谈。</p>
            <p><b>做题提示</b>：这一段是作者引出的反方观点，后面用 thermostat（恒温器）类比。态度题里别把它当成作者本人的看法 <a class="pg" data-a="rd-jump" data-i="2">p.2 ¶3</a>。</p></div>
            <div class="metaacts"><button class="ibtn" data-a="toast" data-m="已存到笔记，来源链回原文">${ic("note", 14)}存到笔记</button><button class="ibtn" data-a="toast" data-m="已收进生词和好句">${ic("star", 14)}收藏这句</button></div>
          </div></div>
        </div>
        <div class="composer" style="margin:0 14px 14px">
          <div class="hm-ctx" id="rd-ctx"></div>
          <textarea placeholder="就这份资料提问…"></textarea>
          <div class="bar"><label class="rd-follow"><input type="checkbox" checked data-a="rd-follow"> 原文跟着讲解跳转</label><button class="sendbtn" data-a="toast" data-m="原型：发送" aria-label="发送">${ic("up", 15)}</button></div>
        </div>
      </div></aside>
    </div>`;
    this.select(el,READ.focus);
  },
  select(page,index) {
    const doc=READ_DOCS[index];
    if(location.hash!=="#import")rememberStudy("read",doc.title,doc.progress,{doc:index});
    if(!index)return;
    page.querySelector(".rd-bar > div").innerHTML = `<div style="font-weight:600">${doc.title}</div><div class="muted small">${doc.transcript ? "视频讲稿 · 12:40" : "阅读节选"}</div>`;
    page.querySelector(".rd-toc .sgrp").nextElementSibling.innerHTML = '<span class="muted small">还没有标注</span>';
    page.querySelector("#rd-paper").innerHTML = doc.text.map(text => `<p>${text}</p>`).join("");
    page.querySelector("#rd-msgs").innerHTML = `<div class="m-bot">${av("reader",26)}<div class="bd"><div class="who">阅读伙伴</div><p>${doc.tip}</p></div></div>`;
  },
};

Object.assign(HANDLERS, {
  "rd-select": b => {
    const index = +b.dataset.i;
    if (READ.focus === index) return;
    const page = document.getElementById("pg-read");
    PAGES.read.render(page,index);
    setupCompactPanels(page,"read");
    syncNavigation();
    appearance.paint();
    page.querySelector(".sit.on").focus({preventScroll:true});
    const paper = document.getElementById("rd-paper");
    paper.classList.add("dt-detail");
  },
  "rd-ask": (b) => {
    const k = b.dataset.k;
    const pop = document.getElementById("rd-pop");
    pop.style.display = "none";
    if (k === "ask") {
      document.getElementById("rd-ctx").innerHTML = `<span class="ctxchip">${ic("quote", 13)}Critics argue that calling…<button data-a="rd-unq">${ic("x", 12)}</button></span>`;
      toast("选中的原文已挂到输入框，接着写问题");
      return;
    }
    const label = { explain: "解释一下这段", translate: "翻译这段", guide: "一步步引导我读懂这段，先别直接告诉我答案" }[k];
    const reply = {
      explain: "上面已经讲过这一段了。要不要我再把 thermostat 那句的类比讲一遍？",
      translate: "批评者认为，把这种行为称为“智能”，混淆了对植物行为的描述和对其机制的解释。",
      guide: "先找主干：这句话的谓语动词是哪个？提示：不是 calling。想好了告诉我。",
    }[k];
    const m = document.getElementById("rd-msgs");
    m.insertAdjacentHTML("beforeend", `<div class="m-me rise"><div class="ch-quote">${ic("quote", 13)}<span>Critics argue that calling this behaviour…</span><span class="muted">p.2</span></div>${label}</div>
      <div class="m-bot rise">${av("reader", 26)}<div class="bd"><div class="who">阅读伙伴</div><div class="tx">${reply} <a class="pg" data-a="rd-jump" data-i="2">p.2 ¶3</a></div></div></div>`);
    m.scrollTop = m.scrollHeight;
  },
  "rd-lib": () => openModal(`<h3>资料库</h3><div class="row" style="margin-bottom:12px"><div style="position:relative;flex:1"><span class="hm-sic">${ic("search", 15)}</span><input class="inp" style="padding-left:34px" placeholder="搜索资料组和资料"></div><button class="btn sm" data-a="rd-newgrp">${ic("plus", 14)}新建资料组</button></div>
    <div class="rd-grps">${[["#F6D77A", "考研英语", "4 份 · 当前"], ["#A9D3B0", "高等数学", "同济七版、真题 2 份"], ["#A9C6EC", "线性代数", "1 份"], ["#F2B1C4", "课外阅读", "3 份"]].map((g, i) => `<div class="rd-grp"><span class="rd-fold" style="background:${g[0]}">${ic("folder", 16)}</span><div style="flex:1"><b style="font-weight:600">${g[1]}</b><div class="muted small">${g[2]}</div></div><button class="ibtn" data-a="rd-color2">换颜色</button><button class="ibtn" data-a="toast" data-m="原型：重命名">重命名</button>${i ? '<button class="btn sm ghost" data-a="close">开始阅读</button>' : '<span class="tag ok">当前</span>'}</div>`).join("")}</div>`, true),
  "rd-color2": (b) => { const sw = ["#F6D77A", "#A9D3B0", "#A9C6EC", "#F2B1C4", "#C9B8EE", "#F2B49B", "#B8DCD6", "#E3C59D", "#DAD3C4"]; const f = b.closest(".rd-grp").querySelector(".rd-fold"); const k = (sw.indexOf(f.dataset.c || "") + 1) % sw.length; f.dataset.c = sw[k]; f.style.background = sw[k]; },
  "rd-newgrp": () => openModal(`<h3>新建资料组</h3><div class="fld"><label>名称 <b>*</b></label><input class="inp" placeholder="比如：政治选择题"></div><div class="fld"><label>颜色</label><div class="row" style="gap:8px">${["#F6D77A", "#A9D3B0", "#A9C6EC", "#F2B1C4", "#C9B8EE", "#F2B49B", "#B8DCD6", "#E3C59D", "#DAD3C4"].map((c, i) => `<span class="rd-sw9 ${i ? "" : "on"}" style="background:${c}"></span>`).join("")}</div></div><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">创建</button></div>`),
  "rd-unq": (b) => b.closest(".ctxchip").remove(),
  "rd-jump": (b) => {
    const p = document.querySelector(`#rd-paper p[data-i="${b.dataset.i}"]`);
    const s = document.getElementById("rd-s1");
    s.classList.remove("flashmk");
    void s.offsetWidth;
    s.classList.add("flashmk");
    p.scrollIntoView({ behavior: "smooth", block: "center" });
  },
  "rd-color": (b) => { document.getElementById("rd-s1").className = "mk " + b.className.split(" ")[1]; toast("已换颜色"); },
  "rd-anno": () => openModal(`<h3>添加批注</h3><div class="ch-quote" style="background:var(--soft)">${ic("quote", 13)}<span>Critics argue that calling this behaviour “intelligent”…</span></div>
    <textarea class="ta" rows="3" placeholder="写下你的想法"></textarea><div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="close">保存</button></div>`),
  "rd-size": (b) => {
    READ.size = READ.size >= 21 ? 16 : READ.size + 1;
    document.getElementById("rd-paper").style.fontSize = READ.size + "px";
    b.innerHTML = `${ic("text", 15)}字号 ${READ.size}`;
  },
  "rd-quiz": () => {
    const doc = READ_DOCS[READ.focus];
    if (doc.question) {
      openModal(`<h3>${doc.question}</h3><div class="opts">${doc.answers.map((answer,i)=>`<button class="opt" data-a="rd-answer" data-i="${i}">${answer}</button>`).join("")}</div><div id="rd-result" role="status"></div><div class="mfoot"><button class="btn" data-a="close">继续阅读</button></div>`);
      return;
    }
    openModal(`<h3>就这一页测一测</h3><p class="muted">第 2 页 · 阅读理解</p>
    <div class="askc" style="margin:0"><div class="q">1. The critics mentioned in Paragraph 3 would most likely agree that plants ______.</div>
    <div class="opts" style="flex-direction:column">${["respond usefully but may experience nothing", "make decisions like thermostats", "are as intelligent as animals", "should not be studied over weeks"].map((o, i) => `<button class="opt">${String.fromCharCode(65 + i)}. ${o}</button>`).join("")}</div></div>
    <div id="rd-result" role="status"></div><div class="mfoot"><button class="btn" data-a="close">继续阅读</button></div>`);
    document.querySelectorAll("#modal .opt").forEach((el,i) => { el.dataset.a="rd-answer"; el.dataset.i=i; });
  },
  "rd-answer": b => {
    const doc = READ_DOCS[READ.focus];
    const correct = doc.correct ?? 0;
    const right = +b.dataset.i === correct;
    document.querySelectorAll("#modal .opt").forEach((el,i) => {
      el.classList.toggle("right",i === correct);
      el.classList.toggle("wrong",el === b && !right);
    });
    document.getElementById("rd-result").textContent = (right ? "答对了。" : "再看一遍原文。") + (doc.tip || "批评者区分了可观察的行为和主观体验。");
  },
  "rd-more": () => openModal(`<h3>这份资料还能做什么</h3><div class="more-grid">${[["note", "整理成笔记", "把划线和批注整理成一页笔记"], ["target", "生成精通之路", "用这篇的标注当素材建一条路径"], ["upload", "导出带标注的 PDF", "也可以导出 Markdown"], ["layers", "关联之前的阅读对话", "接着上次的问题继续问"]].map((x) => `<button class="more-it" data-a="close">${ic(x[0], 18)}<span><b>${x[1]}</b><br><span class="muted small">${x[2]}</span></span></button>`).join("")}</div>`),
  "rd-add": () => openModal(`<h3>添加资料</h3><p class="muted">PDF、EPUB、Word、幻灯片、音视频，也可以粘贴网页或 B 站、YouTube 链接。</p>
    <div class="rd-drop">${ic("upload", 22)}<div>拖文件到这里，或点击选择</div></div>
    <div class="fld" style="margin-top:12px"><label>或粘贴链接</label><input class="inp" placeholder="https://"></div>
    <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="rd-created">创建并开始阅读</button></div>`),
  "rd-created": () => openModal(`<h3>资料库里已经有这一份</h3><p class="muted">《阅读练习 Unit 3：植物会“感知”吗》已在“考研英语”资料组里，标注和阅读对话都在。</p><div class="mfoot"><button class="btn ghost" data-a="close">仍然新建一份</button><button class="btn" data-a="close">复用已有的那份</button></div>`),
  "rd-follow": (b) => toast(b.checked ? "讲解提到页码时，原文会跟过去" : "已关闭跟随，页码照样能点"),
});
