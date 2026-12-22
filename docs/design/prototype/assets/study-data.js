"use strict";
const UNITS={
  matrix:{subject:"线性代数",position:"第 1 节",art:"matrix",match:/线代|线性代数|矩阵|向量/,title:"矩阵怎样改变一个向量？",duration:"约 4 分钟",
    prompt:"用平面上的一个点，看懂矩阵与向量相乘。",
    idea:"把一个向量看成从原点出发的箭头。矩阵给出一条规则，告诉我们它会被送到哪里。先看看把横坐标放大两倍、纵坐标保持不变的变换。",
    formula:"(x, y) → (2x, y)",example:"点 (2, 3) 变成 (4, 3)。横向变宽了，离横轴的距离没有变。",
    question:"用同一个变换，点 (−1, 4) 会到哪里？",choices:["(−2, 4)","(−1, 8)","(−2, 8)"],correct:0,why:"横坐标 −1 乘以 2 得到 −2，纵坐标 4 不变。",next:"book-read"},
  derivative:{subject:"高等数学",position:"第 6 关",art:"calculus",match:/高数|高等数学|导数|求导|微积分|隐函数/,title:"隐函数求导，为什么要乘 y′？",duration:"约 5 分钟",
    prompt:"从圆的方程出发，找出切线的斜率。",
    idea:"圆上的点满足 x² + y² = 25。在点 (3, 4) 附近，横坐标改变时，纵坐标也跟着变。对 x 求导时，要把 y 看成 x 的函数。由复合函数求导法则，y² 的导数是 2y 乘以 y′。",
    formula:"2x + 2y · y′ = 0",example:"移项再除以 2y，就有 y′ = −x / y。代入点 (3, 4)，切线斜率是 −3/4。",
    question:"在同一个圆上的点 (4, 3)，切线斜率是多少？",choices:["−3/4","−4/3","4/3"],correct:1,why:"斜率是 −x / y，把 x = 4，y = 3 代入可得 −4/3。",next:"practice"},
  reading:{subject:"考研英语",position:"第 1 节",art:"language",match:/英语|英文|长难句|阅读|语法/,title:"先找到长句的主干",duration:"约 3 分钟",
    prompt:"读一句带定语从句的英语，找到真正的谓语。",
    idea:"先找修饰名词的部分，把它暂时拿掉，再读剩下的句子。下面的 that grows by the window 说明是哪一株植物。",
    formula:"The plant that grows by the window needs light.",example:"去掉修饰语，得到 The plant needs light. 句子的主干是主语、谓语和宾语。",
    question:"The book that I borrowed is useful. 主句谓语动词是哪个？",choices:["borrowed","useful","is"],correct:2,why:"that I borrowed 修饰 book。主句是 The book is useful。",next:"read"},
};
const RESOURCES=[
  ["线性代数：从几何看矩阵","书籍 · 第 3 章","book-read","matrix"],
  ["第 2 章 导数","笔记 · 高等数学","notes","calculus"],
  ["植物会“感知”吗？","英语阅读 · Unit 3","read","language"],
  ["高等数学 · 同济七版","知识库 · 教材","kb","data"],
];
const JOURNEY_KEY="study.history";
function studyLoad(key,fallback){
  try{return JSON.parse(sessionStorage.getItem(key))??fallback;}catch{return fallback;}
}
function studySave(key,value){
  if(window.top!==window)return;
  try{sessionStorage.setItem(key,JSON.stringify(value));}catch{/* Storage may be disabled in a local preview. */}
}
function studyHistory(){
  const visits=studyLoad(JOURNEY_KEY,[]);
  return Array.isArray(visits)?visits.filter(v=>v&&["lesson","book-read","read","courses","practice","library"].includes(v.page)):[];
}
function rememberStudy(page,title,position,params={}){
  const key=page==="lesson"?`lesson:${params.id}`:page;
  const entry={key,page,title,position,params};
  studySave(JOURNEY_KEY,[entry,...studyHistory().filter(v=>v.key!==key)].slice(0,10));
}
function studyDestination(entry){
  const {page,title,position,params}=entry;
  const query=new URLSearchParams(params);
  const href=FILES[page]+(page==="library"?"#passage":query.size?`?${query}`:"");
  if(page==="lesson"){
    const unit=UNITS[params.id];
    const done=unitDone(params.id);
    return {...unit,done,href,action:done?"重看讲解":"继续学习"};
  }
  const [subject,art,action]={
    "book-read":["书籍","matrix","继续读书"],
    read:["沉浸式阅读","language","继续阅读"],
    courses:["我的课程","calculus","回到课时"],
    practice:["练习","data","继续练习"],
    library:["资料与笔记","language","继续精读"],
  }[page];
  return {subject,art,action,title,position,href};
}
function reviewState(){
  const state=studyLoad("study.review",null);
  return state?.day===new Date().toDateString()?state:{day:new Date().toDateString(),queue:[0,1,2],passed:0,attempts:0};
}
function resumeItems(){
  const history=studyHistory().filter(v=>v.page!=="practice"||reviewState().queue.length);
  if(!history.length)history.push({page:"lesson",params:{id:"derivative"}});
  return history.map(studyDestination);
}
function studyText(value){
  const node=document.createElement("span");
  node.textContent=value;
  return node.innerHTML;
}
function continueLink(item){
  return `<a class="resource-link" href="${item.href}"><img src="assets/${item.art}.webp" alt=""><span><b>${studyText(item.title)}</b><small>${studyText(item.subject)} · ${studyText(item.position)}</small></span>${ic("chev",16)}</a>`;
}
function unitDone(id){
  try{return sessionStorage.getItem(`study.done.${id}`)==="1";}catch{return false;}
}
function unitTile(id,u){
  return `<a class="topic-tile" href="lesson.html?id=${id}"><img src="assets/${u.art}.webp" alt=""><h3>${u.title}</h3><small>${u.subject} · ${u.duration}</small></a>`;
}
function catalogTile(item){
  return `<a class="topic-tile" href="market-detail.html?id=${item.id}"><img src="assets/${coverFor(item.k)}.webp" alt=""><h3>${item.n}</h3><small>${item.type} · ${item.diff} · ${item.by}</small></a>`;
}
function resourceLink([name,meta,key,art]){
  return `<a class="resource-link" href="${FILES[key]}"><img src="assets/${art}.webp" alt=""><span><b>${name}</b><small>${meta}</small></span>${ic("chev",16)}</a>`;
}
function openPassage(text){
  try {sessionStorage.setItem("study.passage",text);}
  catch {toast("浏览器未能保存这段文字",false);return false;}
  location.href="library.html#passage";
  return true;
}
