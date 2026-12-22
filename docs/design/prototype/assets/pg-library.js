"use strict";

PAGES.library={
  render(el){
    let text="";
    try{text=sessionStorage.getItem("study.passage")||"";}catch{}
    if(text&&location.hash==="#passage"){
      rememberStudy("library","我的摘录","正在精读");
      el.innerHTML=`${topnav("library")}<main class="pbody lesson-body"><div class="lesson-grid">
        <article><a href="library.html">${ic("back",16)}返回资料</a><h1>我的摘录</h1><div class="passage"></div></article>
        <aside><h3>读到这里</h3><button data-explain>${ic("chat")}请导师解释选段</button>
          <a href="notes.html">${ic("note")}打开笔记</a><button data-drop>${ic("trash")}移除摘录</button></aside>
        </div></main>`;
      el.querySelector(".passage").textContent=text;
      el.querySelector("[data-explain]").onclick=()=>{
        const selection=window.getSelection();
        const excerpt=el.querySelector(".passage").contains(selection.anchorNode)?selection.toString().trim():"";
        const params=new URLSearchParams({draft:`请解释这段话：\n${(excerpt||text).slice(0,1600)}`});
        location.href=`chat.html#${params}`;
      };
      el.querySelector("[data-drop]").onclick=()=>confirmBox("移除这段摘录？","只会清除当前标签页中的摘录。","移除摘录",()=>{
        sessionStorage.removeItem("study.passage");
        studySave(JOURNEY_KEY,studyHistory().filter(v=>v.page!=="library"));
        location.replace("library.html");
      });
      return;
    }
    el.innerHTML=`${topnav("library")}<main class="pbody"><div class="workbench library">
      <div class="desk-title"><h1>资料与笔记</h1><button class="btn" data-a="add-material">${ic("plus",16)}添加资料</button></div>
      <div class="library-layout"><section>
        <input type="search" class="inp" placeholder="搜索资料、书名或笔记" aria-label="搜索资料">
        <div class="intent-tabs">${["最近","书籍","笔记","阅读","知识库"].map(t=>`<button data-filter="${t}">${t}</button>`).join("")}</div>
        <div id="resource-list"></div>
      </section><aside class="library-tools">
        <h2>整理与创作</h2>
        ${[["notes","note","写一页笔记","整理想法、摘录和错题"],["books","book","制作一本书","把资料编成带练习的章节"],["kb","folder","建立知识库","让导师从多份资料里找依据"],["read","file","打开阅读器","对照原文做标注、提问"]].map(([p,icon,t,d])=>`<a href="${FILES[p]}">${ic(icon,20)}<span>${t}<small>${d}</small></span>${ic("chev",15)}</a>`).join("")}
      </aside></div>
    </div></main>`;
    const search=el.querySelector("input");
    const tabs=el.querySelectorAll("[data-filter]");
    let filter="最近";
    const refresh=()=>{
      const q=search.value.trim().toLowerCase();
      for(const tab of tabs)tab.setAttribute("aria-pressed",String(tab.dataset.filter===filter));
      const rows=RESOURCES.filter(([name,meta])=>(filter==="最近"||meta.includes(filter))&&(name+meta).toLowerCase().includes(q));
      const excerpt=text&&["最近","阅读"].includes(filter)&&("我的摘录"+text).toLowerCase().includes(q);
      el.querySelector("#resource-list").innerHTML=(excerpt?`<a href="#passage" class="resource-link">${ic("file")}我的摘录</a>`:"")+rows.map(resourceLink).join("")||"<p>没有匹配的资料</p>";
    };
    search.oninput=refresh;
    tabs.forEach(tab=>tab.onclick=()=>{filter=tab.dataset.filter;refresh();});
    refresh();
  }
};
window.addEventListener("hashchange",()=>PAGES.library.render(document.getElementById("pg-library")));
HANDLERS["add-material"]=()=>{
  openModal(`<h3>添加资料</h3><textarea class="ta" rows="6" placeholder="粘贴想读的文字"></textarea>
    <div class="mfoot"><a class="btn ghost" href="read.html#import">PDF、网页或视频</a>
    <button class="btn" data-a="save-passage">打开摘录</button></div>`);
};
HANDLERS["save-passage"]=()=>{
  const text=document.querySelector("#modal textarea").value.trim();
  if(!text)return toast("先粘贴一段文字",false);
  closeModal();openPassage(text);
};
