"use strict";

const HOME = { intent:"topic", mode:"tutor", sources:new Set(), drafts:{topic:"", question:"",material:""} };
const STARTS = {
  topic:["target","学个主题","想学什么？比如，零基础学线性代数","开始学习"],
  question:["chat","问道题","把没看懂的地方写下来…","去提问"],
  material:["file","读份资料","粘贴一段原文，或从资料库选择…","开始精读"],
};
const REVIEWS = [
  ["高等数学","两个重要极限","求极限 lim<sub>x→0</sub> (1 + 2x)<sup>1/x</sup>"],
  ["高等数学","无穷小的比较","当 x → 0 时，1 − cos x 与哪一项等价？"],
  ["线性代数","行列式按行展开","按第 2 行展开时，代数余子式的符号怎么定？"],
];
function reviewList(){
  const {queue,passed}=reviewState();
  if(!queue.length)return `<div class="review-complete">${ic("check",22)}<b>今天的复习已完成</b><p>共 3 道题，答对 ${passed} 道</p><a class="link" href="practice.html#wrong">回看错题</a></div>`;
  return queue.map(i=>`<div class="desk-row">
    <button data-a="home-today" data-i="${i}">${ic("clock",17)}<span><b>${REVIEWS[i][1]}</b><small>${REVIEWS[i][0]} · 约 3 分钟</small></span></button>
    <a data-a="launch-review" href="practice.html?question=${i}">复习${ic("chev",14)}</a>
  </div>`).join("");
}
PAGES.home = {
  render(el) {
    const fresh=isIntroduction();
    const date=new Intl.DateTimeFormat("zh-CN",{month:"long",day:"numeric",weekday:"long"}).format(new Date());
    el.innerHTML=`${topnav("home")}
      <main class="pbody" id="home-body">
        <div class="workbench ${fresh?"first-visit":"return-visit"}">
          ${fresh?"":`<section class="welcome">
            <img class="summit" src="assets/summit.webp" alt="">
            <article class="resume"></article>
          </section>`}
          ${studyWays()}
          <div class="desk">
          <section class="start-panel">
            ${fresh?'<img class="summit" src="assets/summit.webp" alt="">':""}
            <div class="start-copy">
              ${fresh?"<h1>你想先学什么？</h1>":"<h2>开始新的学习</h2>"}
              <div class="intent-tabs">${Object.entries(STARTS).map(([key,[icon,name]])=>`<button data-a="intent" data-key="${key}">${ic(icon,17)}${name}</button>`).join("")}</div>
              <div class="askbox">
                <textarea rows="1" id="home-ask" aria-label="学习内容"></textarea>
                <div class="hm-ctx" id="home-ctx"></div>
                <div class="bar">
                  <button class="ibtn" data-a="home-attach" title="添加资料" aria-label="添加资料">${ic("clip",17)}</button>
                  <button class="ibtn" data-a="home-res">${ic("folder",16)}选资料</button>
                  <button class="ibtn" data-a="home-mode">导师模式${ic("down",14)}</button>
                  <input type="file" hidden id="home-file" accept="image/*,.pdf,.txt,.md">
                  <button class="btn" data-a="home-send"></button>
                </div>
              </div>
              <div class="start-examples"></div>
            </div>
          </section>
          ${fresh?"":`<section class="today">
            <div class="desk-title"><h2>今日复习</h2>${surfaceLink("calendar",ic("cal",15)+date)}</div>
            <div id="review-list"></div>
            <a class="link" id="to-mistakes" href="practice.html#wrong">订正错题</a>
          </section>`}
          </div>
          <div id="start-answer" tabindex="-1" hidden></div>
          ${fresh?`<section class="first-tracks"><div class="desk-title"><h2>从一节短课开始</h2>${surfaceLink("market","浏览课程")}</div>
            <div class="topic-shelf">${Object.entries(UNITS).slice(0,3).map(([id,u])=>unitTile(id,u)).join("")}</div></section>`:`
          <section><div class="desk-title"><h2>最近打开</h2>${surfaceLink("learning","我的学习"+ic("chev",14))}</div>
            <div class="recent-strip"></div></section>`}
          <section class="picks"><div class="desk-title"><h2>探索新内容</h2>${surfaceLink("market","学习市场"+ic("chev",14))}</div>
            <div class="topic-shelf">${[6,10,14].map(id=>catalogTile(MK_ITEMS.find(x=>x.id===id))).join("")}</div>
          </section>
        </div>
      </main>`;
    const ask=el.querySelector("#home-ask");
    ask.onkeydown=e=>{
      if(e.key!=="Enter"||e.shiftKey||e.isComposing||HOME.intent==="material")return;
      e.preventDefault();
      this.submit();
    };
    el.querySelector("#home-file").onchange=async e=>{
      const file=e.target.files[0];
      if(!file)return;
      if(/\.(txt|md)$/i.test(file.name)){
        this.intent("material");
        ask.value=await file.slice(0,50000).text();
      }else{
        this.intent("question");
        HOME.sources.add(file.name);
        this.sources();
        toast("演示中只保留附件名称");
      }
      e.target.value="";
    };
    const params=new URLSearchParams(location.search);
    const draft=studyLoad("study.draft",null);
    if(draft && Object.hasOwn(STARTS,draft.intent)){
      HOME.drafts=draft.drafts;
      HOME.intent=draft.intent;
      HOME.mode=draft.mode;
      HOME.sources=new Set(draft.sources);
      ask.value=HOME.drafts[draft.intent];
    }
    this.intent(params.get("layout")==="ask"?"question":HOME.intent);
    addEventListener("pagehide",()=>{
      HOME.drafts[HOME.intent]=ask.value;
      const intent=ask.value.trim()||HOME.intent==="question"&&HOME.sources.size?HOME.intent:"topic";
      studySave("study.draft",{...HOME,intent,sources:[...HOME.sources]});
    });
    if(params.has("topic")){ask.value=params.get("topic");this.submit();}
    if(!fresh){
      const refresh=()=>{
        const [last,...recent]=resumeItems();
        el.querySelector(".resume").innerHTML=`
          <small>${last.done?"已通过随堂检测":"接着学"}　/　${studyText(last.subject)}</small>
          <h1>${studyText(last.title)}</h1>
          <p>${studyText(last.position)}${last.duration?` · ${last.duration}`:""}</p>
          <div class="resume-action"><a class="btn" href="${last.done?FILES[last.next]:last.href}">${ic("play",15)}${last.done?SURFACES[last.next]:last.action}</a>
            ${last.done?`<a href="${last.href}">重看讲解</a>`:`<a href="learning.html#record">学习记录${ic("chev",14)}</a>`}
          </div>`;
        const strip=el.querySelector(".recent-strip");
        strip.parentElement.hidden=!recent.length;
        strip.innerHTML=recent.slice(0,3).map(continueLink).join("");
        el.querySelector("#review-list").innerHTML=reviewList();
        el.querySelector("#to-mistakes").hidden=!reviewState().queue.length;
      };
      refresh();
      addEventListener("pageshow",e=>{if(e.persisted)refresh();});
    }
  },
  intent(key) {
    const ask=document.querySelector("#home-ask");
    HOME.drafts[HOME.intent]=ask.value;
    HOME.intent=key;
    ask.value=HOME.drafts[key]||"";
    ask.placeholder=STARTS[key][2];
    ask.rows=key==="material"?3:1;
    document.querySelectorAll("[data-a=intent]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.key===key)));
    document.querySelector("[data-a=home-mode]").hidden=key!=="question";
    document.querySelector("[data-a=home-mode]").innerHTML=MODES.find(m=>m.k===HOME.mode).n+ic("down",14);
    document.querySelector("[data-a=home-send]").innerHTML=STARTS[key][3]+ic("chev",16);
    document.querySelector(".start-examples").innerHTML=key==="material"
      ?`<a href="read.html">试读一篇英语阅读</a><a href="library.html">打开我的资料</a>`
      :(key==="topic"?["线性代数","隐函数求导","英语长难句"]:["为什么要乘 y′？","怎么理解矩阵变换？"]).map(t=>`<button data-a="home-chip">${t}</button>`).join("");
    document.querySelector("#start-answer").hidden=true;
    this.sources();
  },
  sources(){
    const host=document.getElementById("home-ctx");
    host.replaceChildren();
    if(HOME.intent!=="question")return;
    HOME.sources.forEach(name=>{
      const chip=document.createElement("button");
      chip.className="ctxchip";chip.dataset.a="home-unctx";chip.dataset.name=name;
      chip.textContent=name;chip.insertAdjacentHTML("beforeend",ic("x",13));host.append(chip);
    });
  },
  submit(){
    const ask=document.getElementById("home-ask");
    const q=ask.value.trim();
    if(HOME.intent==="material"){
      if(!q)return go("library");
      if(openPassage(q))ask.value="";
      return;
    }
    if(HOME.intent==="question"){
      if(!q){ask.focus();return toast("先写下你的问题",false);}
      const params=new URLSearchParams({question:q,mode:HOME.mode});
      HOME.sources.forEach(name=>params.append("source",name));
      ask.value="";
      HOME.sources.clear();
      this.sources();
      location.href=`chat.html#${params}`;
      return;
    }
    const answer=document.getElementById("start-answer");
    const match=Object.entries(UNITS).find(([,u])=>u.match.test(q));
    const hits=MK_ITEMS.filter(item=>q&&(item.n+item.d+item.tags.join("")).toLowerCase().includes(q.toLowerCase()));
    const explore=`market.html?q=${encodeURIComponent(q)}`;
    const prompt=new URLSearchParams({question:`我想学${q}，请先了解我的基础，再带我学第一个知识点。`,mode:"guide"});
    answer.hidden=false;
    answer.innerHTML=`<div class="desk-title"><h2></h2><button class="ibtn" aria-label="收起" data-a="hide-start">${ic("x")}</button></div>
      ${match?`<p>${match[1].prompt}</p>`:""}
      <div class="topic-shelf">${match?unitTile(...match):!q?Object.entries(UNITS).slice(0,3).map(([id,u])=>unitTile(id,u)).join(""):""}
      ${hits.slice(0,match?1:2).map(catalogTile).join("")}
      ${q?`<a class="topic-tile guided" href="chat.html#${prompt}">${av("guide",40)}<h3>让导师带我入门</h3><small>先聊聊基础，再定第一步</small></a>`:""}</div>
      <div class="answer-actions">${q?`<a href="${explore}">在课程里查找${ic("chev",14)}</a>`:""}<a href="mastery-new.html?topic=${encodeURIComponent(q)}">新建精通目标${ic("chev",14)}</a></div>`;
    answer.querySelector("h2").textContent=match?`先学「${match[1].title}」`:q?`我想学 ${q}`:"选一个主题试学";
    answer.focus({preventScroll:true});
    answer.scrollIntoView({block:"nearest"});
  },
};

Object.assign(HANDLERS,{
  intent:b=>{PAGES.home.intent(b.dataset.key);document.getElementById("home-ask").focus();},
  "home-chip":b=>{document.getElementById("home-ask").value=b.textContent;PAGES.home.submit();},
  "home-send":()=>PAGES.home.submit(),
  "hide-start":()=>{document.getElementById("start-answer").hidden=true;document.getElementById("home-ask").focus();},
  "home-attach":()=>document.getElementById("home-file").click(),
  "home-unctx":b=>{HOME.sources.delete(b.dataset.name);PAGES.home.sources();},
  "home-mode":()=>openModal(`<h3>希望导师怎么帮你？</h3>${MODES.map(m=>`<button class="more-it" data-a="home-pick" data-k="${m.k}">${av(m.k,30)}<span>${m.n}<br><small>${m.d}</small></span></button>`).join("")}`),
  "home-pick":b=>{
    HOME.mode=b.dataset.k;
    document.querySelector("[data-a=home-mode]").innerHTML=MODES.find(m=>m.k===HOME.mode).n+ic("down",14);
    closeModal();
  },
  "home-res":()=>{
    if(HOME.intent!=="question")return go("library");
    openModal(`<h3>提问时带上的资料</h3>${RESOURCES.map(([name,meta])=>`<label class="li"><input type="checkbox" value="${name}" ${HOME.sources.has(name)?"checked":""}>${name}<small>${meta}</small></label>`).join("")}
      <div class="mfoot"><button class="btn ghost" data-a="close">取消</button><button class="btn" data-a="home-apply">使用所选资料</button></div>`);
  },
  "home-apply":()=>{
    for(const field of document.querySelectorAll("#modal input")) HOME.sources[field.checked?"add":"delete"](field.value);
    PAGES.home.sources();closeModal();
  },
  "home-today":b=>{
    const i=+b.dataset.i;
    const [subject,title,question]=REVIEWS[i];
    openModal(`<div id="home-pane"><h3>${title}</h3><small>${subject} · 约 3 分钟</small><p class="hm-qt">${question}</p>
      <div class="mfoot"><button class="btn ghost" data-a="close">返回</button><a class="btn" href="practice.html?question=${i}">开始复习</a></div></div>`);
  },
});
