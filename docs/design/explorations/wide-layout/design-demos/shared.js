"use strict";
const DOT = ["#F2B8A2","#CFE0D3","#D8D2EE","#BFE0DA","#EBD9B4","#C9DAEE"];
const Q = { tag:"到期复习", meta:"今日复习 1 / 3 · 高等数学 · 两个重要极限", q:"求极限　lim<sub>x→0</sub> (1 + 2x)<sup>1/x</sup>", opts:["1","e","e<sup>2</sup>","2"] };
const QUEUE = [["两个重要极限","到期复习 · 高等数学","1 / 3",0],["无穷小的比较","到期复习 · 高等数学","2 / 3",0],["行列式按第 2 行展开的符号","到期复习 · 线性代数","3 / 3",1],["求 y = x<sup>x</sup> 的导数","未结错题 · 高等数学","错题",0],["长难句：calling… 作主语","未结错题 · 考研英语","错题",3]];
const MARKET = [["练习集","高数每日一题 · 12 月","考研数学组 · 冲刺 · 考研","每天 1 道真题改编题，提交后看全站正确率和解析。","4.6","8,906"],["练习集","考研数学二 · 选填速练 400 题","数学教研组 · 冲刺 · 考研","选择填空按题型分 20 组，每组限时 25 分钟，错题自动进复习。","4.4","2,960"],["精通之路","408 · 数据结构 30 天","计算机组 · 强化 · 考研","线性表、树、图、查找、排序 30 天，每关配代码题和真题选择题。","4.6","3,380"],["课程","考研英语写作 · 20 篇范文拆解","外语组 · 强化 · 考研","大小作文各 10 篇，逐句拆结构，交一篇习作导师按评分标准讲改法。","4.3","5,130"],["课程","数学可视化：直观理解微积分","作者 周老师 · 入门 · 大学","每节一个交互动画，拖动参数看极限、导数和积分如何变化。","4.9","6,720"],["练习集","线性代数 · 特征值专题 60 题","数学教研组 · 强化 · 考研","从定义到相似对角化分 4 级难度，做错的题会挂回对应知识点。","4.7","1,430"],["书籍","线性代数：从几何看矩阵","作者 王一鸣 · 基础 · 大学","用可拖动的二维图讲线性变换、特征向量，每节末有随堂题。","4.9","3,105"],["精通之路","考研政治 · 马原 12 关","政治组 · 冲刺 · 考研","马原拆成 12 个知识点，每关先讲后测，过了才放行下一关。","4.5","1,880"],["精通之路","概率论速通 21 天","作者 林老师 · 基础 · 考研","21 个知识点的路径模板，加入后可和导师按自己的基础重排。","4.5","4,310"],["课程","考研数学一 · 强化 60 讲","数学教研组 · 强化 · 考研","按考纲分 60 讲，每讲配随堂题和错题回流，适合二轮强化。","4.8","12,036"],["课程","高二物理 · 电磁感应 8 讲","物理组 · 基础 · 高中","楞次定律到电磁感应综合题，每讲一道压轴题拆三步讲。","4.2","960"],["练习集","英语一阅读真题 2010–2024","外语组 · 强化 · 考研","75 篇真题按题型重排，交卷后看逐题错误率和同题型的薄弱点。","4.7","8,420"]];
const USERS = [["zhoulan@xinghe.edu","管理员","2025-03-02","4","—"],["chenyinuo@xinghe.edu","学习者","2025-09-11","3","—"],["liuqing@xinghe.edu","学习者","2025-04-12","12","上架 4 项内容"],["wangyiming@xinghe.edu","学习者","2025-05-08","6","上架 1 本书"],["lishu@xinghe.edu","学习者","2025-05-20","2","—"],["heqing@xinghe.edu","学习者","2025-06-01","5","—"],["songdi@xinghe.edu","学习者","2025-06-15","1","—"],["luojing@xinghe.edu","学习者","2025-07-03","3","上架 2 个练习集"],["tangyue@xinghe.edu","学习者","2025-07-19","4","—"],["liuqiang@xinghe.edu","学习者","2025-08-02","2","—"],["sunmo@xinghe.edu","学习者","2025-08-21","0","—"],["gaoyan@xinghe.edu","学习者","2025-09-05","2","—"]];
const S = { page: new URLSearchParams(location.search).get("p") || "practice", w: +(new URLSearchParams(location.search).get("w") || 1920), pick:null, sel:0, msel:null, extra:{} };
const SIZES = { 1280:800, 1440:900, 1920:1080, 2560:1440 };

function topnav(on, admin){
  const n = [["home","主页"],["chat","聊天"],["learn","学习"],["read","阅读"],["practice","练习"],["market","学习市场"],["more","更多"]];
  if (admin) n.push(["admin","管理"]);
  return `<header class="topnav"><div class="brand"><span class="logo">••</span>DeepTutor</div><nav class="navs">${n.map(x=>`<span class="${x[0]===on?"on":""}">${x[1]}</span>`).join("")}</nav><div class="nav-r"><span>考研 2027</span><span>陈一诺</span><span class="face">诺</span></div></header>`;
}
function side(title, items, on){
  return `<aside class="side"><div class="g">${title}</div>${items.map((t,i)=>`<button class="${i===on?"on":""}">${t[0]}${t[1]?`<span class="n">${t[1]}</span>`:""}</button>`).join("")}</aside>`;
}
const PR_SIDE = [["今日复习","3"],["题库","128"],["错题","4"],["练习集","2"],["练习统计",""]];
const AD_SIDE = [["用户管理",""],["上架审核","3"],["分类和标签",""],["AI 用量上限",""],["模型和设置",""]];
function qCard(){
  return `<section class="card" style="padding:28px 32px"><div class="q-top"><span class="tag warn">${Q.tag}</span><span class="muted small">${Q.meta}</span><div class="prog"><i style="width:33%"></i></div></div>
  <div class="q">${Q.q}</div><div class="opts">${Q.opts.map((o,i)=>`<button class="opt ${S.pick===i?"pick":""}" data-a="pick" data-i="${i}"><span class="l">${"ABCD"[i]}</span><span>${o}</span></button>`).join("")}</div>
  <div class="q-ft"><button class="btn">提交并查看答案</button><button class="btn ghost">暂时跳过</button><span class="muted small" style="margin-left:auto">也可以用自己的话写过程</span></div></section>`;
}
function history(){
  return `<div class="h2" style="font-size:14px">这道题的来历</div><div class="tl">
  <div><i style="background:var(--bad)"></i><div><b>11 月 20 日 · 答错</b><div class="muted small">把 1/x 当常数直接代入</div></div></div>
  <div><i style="background:var(--ok)"></i><div><b>11 月 26 日 · 答对</b><div class="muted small">复习 1 次</div></div></div>
  <div><i style="border:2px solid var(--warn)"></i><div><b>今天 · 第 2 次复习</b><div class="muted small">再答对就结案</div></div></div></div>
  <div style="height:1px;background:var(--line);margin:18px 0"></div>
  <div class="h2" style="font-size:14px">知识点掌握 · 两个重要极限</div>
  <div class="ev"><span class="tag ok">对</span><span class="tag bad">错</span><span class="tag ok">对</span><span class="tag ok">对</span></div>
  <div class="muted small">最近 4 次作答 3 次对。答对排到 12 月 8 日复习，答错明天再练。</div>`;
}
function mcard(m,i){
  return `<div class="card mc ${S.msel===i?"sel":""}" data-a="msel" data-i="${i}"><div style="display:flex;align-items:center;gap:8px"><span class="dot" style="background:${DOT[i%6]}">••</span><span class="tag">${m[0]}</span><span class="muted" style="margin-left:auto">☆</span></div><div class="t">${m[1]}</div><div class="muted small">${m[2]}</div><div class="d">${m[3]}</div><div class="f"><span class="small">★ ${m[4]}</span><span class="muted small">${m[5]} 人在学</span><button class="btn sm" style="margin-left:auto">加入学习</button></div></div>`;
}
function filters(){
  const g=[["学段",["高中","大学","考研"]],["学科",["数学","英语","政治","物理","计算机"]],["类型",["课程","练习集","书籍","精通之路"]],["难度",["入门","基础","强化","冲刺"]]];
  return g.map(x=>`<div style="margin-bottom:14px"><div class="muted small" style="margin-bottom:6px">${x[0]}</div><div class="chips">${x[1].map((c,j)=>`<span class="${x[0]==="学段"&&j===2?"on":""}">${c}</span>`).join("")}</div></div>`).join("");
}
function usersTable(cols){
  const all=["用户名","角色","注册时间","学习空间","作为作者"];
  const idx=cols||[0,1,2,3,4];
  return `<table class="tb"><thead><tr>${idx.map(k=>`<th>${all[k]}</th>`).join("")}</tr></thead><tbody>${USERS.map((u,i)=>`<tr class="${S.sel===i?"sel":""}" data-a="usel" data-i="${i}">${idx.map(k=>`<td>${k===1&&u[1]==="管理员"?`<span class="tag" style="background:var(--btn);color:#fff">管理员</span>`:u[k]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function userDetail(){
  const u=USERS[S.sel];
  return `<div style="display:flex;gap:12px;align-items:center"><span class="face" style="width:44px;height:44px">${u[0][0].toUpperCase()}</span><div><div style="font-weight:600">${u[0]}</div><div class="muted small">${u[1]} · ${u[2]} 注册</div></div></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0">${[["学习空间",u[3]],["作为作者",u[4]],["今日 AI 用量","38 / 200"],["上次登录","今天 09:12"]].map(s=>`<div style="background:var(--inset);border-radius:12px;padding:12px"><div class="muted small">${s[0]}</div><div style="font-weight:600;margin-top:2px">${s[1]}</div></div>`).join("")}</div>
  <div style="display:flex;flex-direction:column;gap:8px"><button class="btn ghost sm">改为管理员</button><button class="btn ghost sm">重设密码</button><button class="btn ghost sm" style="color:var(--bad)">停用账号</button></div>`;
}

function boot(name, note, render){
  const bar=document.createElement("div"); bar.id="bar"; document.body.prepend(bar);
  const embed=new URLSearchParams(location.search).has("embed"); if(embed){bar.style.display="none";document.getElementById("viewport").style.padding="0";}
  window.addEventListener("message",e=>{const d=e.data||{};if(d.page)S.page=d.page;if(d.w)S.w=+d.w;draw();});
  const vp=document.getElementById("viewport");
  function draw(){
    bar.innerHTML=`<span class="nm">${name}</span>${[["practice","练习"],["market","学习市场"],["admin","管理"]].map(p=>`<button class="${S.page===p[0]?"on":""}" data-p="${p[0]}">${p[1]}</button>`).join("")}<span class="sep"></span>${Object.keys(SIZES).map(w=>`<button class="${S.w==w?"on":""}" data-w="${w}">${w}</button>`).join("")}<span class="note">${note}</span>`;
    const st=document.getElementById("stage");
    st.style.width=S.w+"px"; st.style.height=SIZES[S.w]+"px";
    st.innerHTML=render(S.page,S.w);
    const sc=Math.min(1,(vp.clientWidth)/S.w);
    st.style.transform=`scale(${sc})`; vp.style.height=(SIZES[S.w]*sc+(embed?0:36))+"px";
  }
  bar.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.p){S.page=b.dataset.p;}if(b.dataset.w){S.w=+b.dataset.w;}draw();});
  document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b||b.closest("#bar"))return;const a=b.dataset.a,i=+b.dataset.i;
    if(a==="pick")S.pick=i; if(a==="usel")S.sel=i; if(a==="msel")S.msel=S.msel===i?null:i; if(a==="toggle")S.extra[b.dataset.k]=!S.extra[b.dataset.k]; draw();});
  window.addEventListener("resize",draw); draw();
}
