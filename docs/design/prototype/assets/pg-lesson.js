"use strict";

PAGES.lesson={
  render(el){
    const key=new URLSearchParams(location.search).get("id");
    const id=Object.hasOwn(UNITS,key)?key:"derivative";
    const unit=UNITS[id];
    rememberStudy("lesson",unit.title,unit.position,{id});
    el.innerHTML=`${topnav("lesson")}<main class="pbody lesson-body">
      <div class="lesson-grid"><article>
        <div class="lesson-meta">${unit.subject}　/　${unit.position}　·　${unit.duration}</div>
        <h1>${unit.title}</h1><p>${unit.idea}</p>
        <div class="principle">${unit.formula}</div>
        <p>${unit.example}</p>
        <section id="unit-quiz"><h2>试一试</h2><p>${unit.question}</p>
          <div class="unit-choices">${unit.choices.map((choice,i)=>`<button class="opt" data-choice="${i}">${String.fromCharCode(65+i)}　${choice}</button>`).join("")}</div>
          <div id="unit-feedback" aria-live="polite"></div>
        </section>
      </article>
      <aside>
        <img src="assets/${unit.art}.webp" alt="">
        <h3>这一节</h3><a href="#unit-quiz">${ic("pen",17)}随堂检测</a>
        <button data-help>${ic("chat",17)}换个思路讲</button>
        <a href="notes.html">${ic("note",17)}整理笔记</a>
        <a href="learning.html">${ic("layers",17)}查看学习进度</a>
      </aside></div></main>`;
    const feedback=el.querySelector("#unit-feedback");
    el.querySelector(".mentor-link").href=`chat.html#${new URLSearchParams({draft:`我在学「${unit.title}」，请提示我怎么做这道题。\n${unit.question}`})}`;
    const choices=el.querySelectorAll("[data-choice]");
    for(const button of choices)button.onclick=()=>{
      const ok=+button.dataset.choice===unit.correct;
      for(const opt of choices){
        opt.classList.toggle("right",opt===button&&ok);
        opt.classList.toggle("wrong",opt===button&&!ok);
        opt.setAttribute("aria-pressed",String(opt===button));
        if(ok)opt.disabled=true;
      }
      if(ok)try{sessionStorage.setItem(`study.done.${id}`,"1");}catch{}
      feedback.innerHTML=`<h3>${ok?"答对了":"再想一想"}</h3><p>${unit.why}</p>
        ${ok?`<a class="btn" href="${FILES[unit.next]}">${({read:"读一篇文章",practice:"继续练习","book-read":"接着读教材"})[unit.next]}${ic("chev",16)}</a>`:`<button class="btn ghost" data-retry>重新作答</button>`}`;
      if(!ok)feedback.querySelector("button").onclick=()=>{
        button.classList.remove("wrong");button.setAttribute("aria-pressed","false");feedback.replaceChildren();button.focus();
      };
      feedback.scrollIntoView({block:"nearest"});
    };
    el.querySelector("[data-help]").onclick=()=>{
      openModal(`<h3>${unit.title}</h3><p>${{
        matrix:"想象把一张方格纸左右拉开一倍。一个点原来在原点左边一格，现在在左边两格。它的高度没有变。",
        derivative:"把 y² 看成两层。先求外层平方对 y 的变化率 2y，再乘里面的 y 对 x 的变化率 y′。如果 y = 3x，直接求导和分两层算都会得到 18x。",
        reading:"先拿掉修饰 book 的那一段，留下的句子仍然完整。把它换成 The book is new，句子的结构也一样。",
      }[id]}</p><div class="mfoot"><button class="btn ghost" data-a="close">回到题目</button>
      <a class="btn" href="chat.html#${new URLSearchParams({question:unit.question+" 请一步步提示我。",mode:"guide"})}">继续追问</a></div>`);
    };
  }
};
