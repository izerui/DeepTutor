"use strict";
/* 只改布局版：内容、按钮与原型（docs/design/prototype）保持一致，不新增功能 */
const SVG={clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',cards:'<rect x="4" y="7" width="12" height="13" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v11"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .7 3.2 2.5 3.6 5.2"/>',check:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',grid:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',gauge:'<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',filter:'<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/>',fold:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15"/>',chev:'<path d="M9 6l6 6-6 6"/>',down:'<path d="M6 9l6 6 6-6"/>'};
const ic=(k,s=16)=>`<svg class="ic" viewBox="0 0 24 24" style="width:${s}px;height:${s}px">${SVG[k]||""}</svg>`;
const AVC={calc:"#F2B8A2",linear:"#CFE0D3",eng:"#BFE0DA",bio:"#D8E6C4",research:"#D8D2EE",viz:"#EBD9B4",guide:"#C9DAEE",quiz:"#E8D3E8",mentor:"#F0CFC4",solve:"#D6E2F0",partner:"#DCD6C8",reader:"#E3DCCB"};
const av=(k,s=28)=>`<span class="dot" style="width:${s}px;height:${s}px;background:${AVC[k]||"#E3DCCB"}">••</span>`;

const PR_TABS=[["today","clock","今日复习","3"],["bank","list","题库","128"],["wrong","flag","错题","4"],["sets","cards","练习集","2"],["stats","chart","练习统计",""]];
const NEXT=[["calc","无穷小的比较","到期复习 · 高等数学","2 / 3"],["linear","行列式按第 2 行展开的符号","到期复习 · 线性代数","3 / 3"],["calc","求 y = x<sup>x</sup> 的导数","未结错题 · 高等数学 · 做完今日复习再练","错题"]];
const MK_ITEMS=[
{k:"calc",type:"课程",n:"考研数学一 · 强化 60 讲",by:"数学教研组",d:"按考纲分 60 讲，每讲配随堂题和错题回流，适合二轮强化。",meta:"强化 · 考研",learners:"12,036",new7:418,rating:4.8,rc:1326,days:40,upd:true,fav:true,joined:true},
{k:"eng",type:"练习集",n:"英语一阅读真题 2010–2024",by:"外语组 刘老师",d:"75 篇真题按题型重排，交卷后看逐题错误率和同题型的薄弱点。",meta:"强化 · 考研",learners:"8,420",new7:236,rating:4.7,rc:812,days:66,fav:true,joined:true},
{k:"linear",type:"书籍",n:"线性代数：从几何看矩阵",by:"作者 王一鸣",d:"用可拖动的二维图讲线性变换、特征向量，每节末有随堂题。",meta:"基础 · 大学",learners:"3,105",new7:97,rating:4.9,rc:402,days:21,upd:true},
{k:"bio",type:"知识库",n:"高中生物必修一 · 人教版",by:"生物教研组",d:"整本教材按页切好，选它当资料时导师回答会带页码。",meta:"基础 · 高中",learners:"2,210",new7:41,rating:4.6,rc:156,days:120},
{k:"research",type:"精通之路",n:"概率论速通 21 天",by:"作者 林老师",d:"21 个知识点的路径模板，加入后可和导师按自己的基础重排。",meta:"基础 · 考研",learners:"4,310",new7:188,rating:4.5,rc:377,days:33},
{k:"viz",type:"课程",n:"数学可视化：直观理解微积分",by:"作者 周老师",d:"每节一个交互动画，拖动参数看极限、导数和积分如何变化。",meta:"入门 · 大学",learners:"6,720",new7:302,rating:4.9,rc:690,days:12,fav:true},
{k:"guide",type:"伙伴",n:"苏格拉底学伴",by:"官方",d:"只提问不给答案，陪你把一道题自己想通，适合刷完题后复盘。",meta:"入门 · 不限",learners:"15,230",new7:655,rating:4.6,rc:2104,days:200},
{k:"quiz",type:"练习集",n:"高数每日一题 · 12 月",by:"考研数学组",d:"每天 1 道真题改编题，提交后看全站正确率和解析。",meta:"冲刺 · 考研",learners:"8,906",new7:1520,rating:4.6,rc:533,days:1,upd:true,joined:true},
{k:"calc",type:"练习集",n:"考研数学二 · 选填速练 400 题",by:"数学教研组",d:"选择填空按题型分 20 组，每组限时 25 分钟，错题自动进复习。",meta:"冲刺 · 考研",learners:"2,960",new7:410,rating:4.4,rc:211,days:4},
{k:"eng",type:"课程",n:"考研英语写作 · 20 篇范文拆解",by:"外语组 刘老师",d:"大小作文各 10 篇，逐句拆结构，交一篇习作导师按评分标准讲改法。",meta:"强化 · 考研",learners:"5,130",new7:260,rating:4.3,rc:498,days:9},
{k:"mentor",type:"精通之路",n:"考研政治 · 马原 12 关",by:"政治组 何老师",d:"马原拆成 12 个知识点，每关先讲后测，测过才放行下一关。",meta:"基础 · 考研",learners:"1,880",new7:95,rating:4.5,rc:143,days:27},
{k:"linear",type:"练习集",n:"线性代数 · 特征值专题 60 题",by:"数学教研组",d:"从定义到相似对角化分 4 级难度，做错的题会挂回对应知识点。",meta:"强化 · 考研",learners:"1,430",new7:66,rating:4.7,rc:98,days:15,upd:true},
{k:"solve",type:"课程",n:"高二物理 · 电磁感应 8 讲",by:"物理组 宋老师",d:"楞次定律到电磁感应综合题，每讲一道压轴题拆三步讲。",meta:"基础 · 高中",learners:"960",new7:33,rating:4.2,rc:61,days:48},
{k:"partner",type:"精通之路",n:"408 · 数据结构 30 天",by:"计算机组 唐老师",d:"线性表、树、图、查找、排序 30 关，每关配代码题和真题选择题。",meta:"强化 · 考研",learners:"3,380",new7:150,rating:4.6,rc:260,days:6},
{k:"eng",type:"知识库",n:"考研英语 5500 词 · 例句库",by:"外语组",d:"每个词配真题例句和出处，选它当资料时导师讲词会引原句。",meta:"入门 · 考研",learners:"7,240",new7:380,rating:4.5,rc:604,days:75}];
const MK_ACT={课程:"加入学习",练习集:"加入练习集",书籍:"加入书架",知识库:"添加到资料",精通之路:"用这条路径",伙伴:"开始对话"};
const MK_GROUPS=[["学段",["高中","大学","考研"]],["学科",["数学","英语","政治","物理","生物","计算机","通用"]],["年级",["高一","高二","大一","大二","大三","大四","不限"]],["类型",["课程","练习集","书籍","精通之路","知识库","伙伴"]],["难度",["入门","基础","强化","冲刺"]],["标签",["真题","可视化","随堂题","限时","每日一题","专题","写作","阅读","词汇"]]];
const ACCOUNTS=[["zhoulan@xinghe.edu","管理员","2025-03-02",4,"你自己"],["chenyinuo@xinghe.edu","学习者","2025-09-11",3,""],["liuqing@xinghe.edu","学习者","2025-04-12",12,"上架 4 项内容"],["wangyiming@xinghe.edu","学习者","2025-05-08",6,"上架 1 本书"],["lishu@xinghe.edu","学习者","2025-05-20",2,""],["heqing@xinghe.edu","学习者","2025-06-01",5,""],["songdi@xinghe.edu","学习者","2025-06-15",1,""],["luojing@xinghe.edu","学习者","2025-07-03",3,"上架 2 个练习集"],["tangyue@xinghe.edu","学习者","2025-07-19",4,""],["liuqiang@xinghe.edu","学习者","2025-08-02",2,""],["sunmo@xinghe.edu","学习者","2025-08-21",0,""],["gaoyan@xinghe.edu","学习者","2025-09-05",2,""]];
const AD_TABS=[["users","users","用户管理",""],["review","check","上架审核","3"],["cats","grid","分类和标签",""],["quota","gauge","AI 用量上限",""],["models","gear","模型和设置",""]];

const qp=new URLSearchParams(location.search);
const S={page:qp.get("p")||"practice",w:+(qp.get("w")||1920),pick:null,done:false,user:null,filter:"全部",mtab:"all",sort:"new",fsel:{"学段":["考研"]},fold:false,pop:null,fullw:false};
const SIZES={1280:800,1440:900,1920:1080,2560:1440};

function topnav(on,admin){const n=[["home","主页"],["chat","聊天"],["learn","学习"],["read","阅读"],["practice","练习"],["market","学习市场"],["more","更多"]];if(admin)n.push(["admin","管理"]);
  return `<header class="topnav"><div class="brand"><span class="logo">••</span>DeepTutor</div><nav class="navs">${n.map(x=>`<span class="${x[0]===on?"on":""}">${x[1]}${x[0]==="more"?" ⌄":""}</span>`).join("")}</nav><div class="nav-r"><span class="fpill">考研 2027 ⌄</span>${admin?"":`<span class="fpill"><b>3</b> 项到期</span>`}<span>${admin?"周岚":"陈一诺"}</span><span class="face">${admin?"岚":"诺"}</span></div></header>`;}
function sideNav(title,tabs,on,extra,folded){
  if(folded) return `<aside class="side rail" style="width:64px;padding:14px 10px;align-items:center"><button data-a="fold" title="展开侧栏" style="justify-content:center;padding:0">${ic("fold")}</button><div style="height:8px"></div>${tabs.map((t,i)=>`<button class="${i===on?"on":""}" title="${t[2]}" style="justify-content:center;padding:0">${ic(t[1])}</button>`).join("")}</aside>`;
  return `<aside class="side"><div class="row" style="padding:0 0 0 12px"><span class="g" style="padding:6px 0">${title}</span>${folded===false?`<button data-a="fold" title="收起侧栏" style="width:32px;height:32px;margin-left:auto;padding:0;justify-content:center">${ic("fold")}</button>`:""}</div>${tabs.map((t,i)=>`<button class="${i===on?"on":""}">${ic(t[1])}<span style="flex:1">${t[2]}</span>${t[3]?`<span class="n">${t[3]}</span>`:""}</button>`).join("")}${extra||""}</aside>`;}
const PR_EXTRA=`<div style="padding:16px 12px 0;margin-top:10px;border-top:1px solid var(--line)"><div class="muted small">复习范围</div><select class="inp" style="height:34px;margin-top:6px;width:100%"><option>全部科目</option><option>只看高等数学</option></select></div><button class="btn ghost sm" style="margin:14px 12px 0">${ic("upload",14)}导入题目</button>`;

function qCard(){
  const ok=S.pick===2;
  return `<section class="card" style="padding:28px 32px"><div class="q-top"><span class="tag warn">到期复习</span><span class="muted small">今日复习 1 / 3 · 高等数学 · 两个重要极限</span><div class="prog"><i style="width:33%"></i></div></div>
  <div class="q">求极限　lim<sub>x→0</sub> (1 + 2x)<sup>1/x</sup></div>
  <div class="opts">${["1","e","e<sup>2</sup>","2"].map((o,i)=>`<button class="opt ${S.done?(i===2?"right":i===S.pick?"wrong":""):S.pick===i?"pick":""}" data-a="pick" data-i="${i}"><span class="l">${"ABCD"[i]}</span><span>${o}</span></button>`).join("")}</div>
  ${S.done?`<div class="res"><div class="row"><span class="tag ${ok?"ok":"bad"}">${ok?"答对了":"还差一点"}</span><span class="muted small">${ok?"这道错题达到结案条件":"错因已记下，这道题留在错题里"}</span></div>
    <div class="sol"><div class="muted small">解析</div>凑成第二个重要极限的形式：(1 + 2x)<sup>1/x</sup> = [(1 + 2x)<sup>1/(2x)</sup>]<sup>2</sup> → e<sup>2</sup>。</div>
    <div class="row" style="margin-top:16px">${ok?`<button class="btn">我已掌握 · 下一题</button><button class="btn ghost" data-a="again">本轮再练一次</button>`:`<button class="btn" data-a="again">本轮再练一次</button><button class="btn ghost">稍后再练</button><button class="btn ghost">问导师</button>`}<span class="muted small" style="margin-left:auto">下次复习：${ok?"12 月 8 日":"明天"}</span></div></div>`
  :`<div class="q-ft"><button class="btn" style="${S.pick==null?"opacity:.45":""}" data-a="submit">提交并查看答案</button><button class="btn ghost">暂时跳过</button><span class="muted small" style="margin-left:auto">也可以用自己的话写过程</span></div>`}</section>`;}
function nextList(){return `<section><div class="pr-h">接下来</div>${NEXT.map(r=>`<div class="pr-ni">${av(r[0])}<div style="flex:1"><div style="font-weight:500">${r[1]}</div><div class="muted small">${r[2]}</div></div><span class="muted small">${r[3]}</span></div>`).join("")}</section>`;}
function origin(){return `<div class="card pr-box"><div class="pr-h">这道题的来历</div><div class="row">${av("calc",34)}<div><div style="font-weight:600">精通之路 · 第 2 关</div><div class="muted small">高等数学 › 函数、极限与连续</div></div></div>
  <div class="tl"><div><i style="background:var(--bad)"></i><div><b>11 月 20 日 · 答错</b><div class="muted small">把 1/x 当常数直接代入</div></div></div><div><i style="background:var(--ok)"></i><div><b>11 月 26 日 · 答对</b><div class="muted small">复习 1 次</div></div></div><div><i style="border:2px solid var(--warn)"></i><div><b>今天 · 第 2 次复习</b><div class="muted small">再答对就结案</div></div></div></div></div>`;}
function mastery(){return `<div class="card pr-box"><div class="pr-h">知识点掌握</div><div class="row" style="justify-content:space-between"><b style="font-weight:600">两个重要极限</b><span class="tag ok">掌握了</span></div>
  <div class="ev">${["对","错","对","对",""].map(x=>`<span class="tag ${x==="对"?"ok":x==="错"?"bad":""}" style="${x?"":"border:1px dashed var(--inset-line);background:#fff"}">${x}</span>`).join("")}</div><div class="muted small">最近 4 次作答 3 次对。今天这次的结果会记进来：答对排到 12 月 8 日复习，答错明天再练。</div></div>`;}
function prHead(){return `<div class="ph"><div><h1 class="h1">练习</h1><div class="muted">每天练习一点，让学过的内容记得更久。</div></div></div>`;}

function mkHead(withSearch=true){return `<div class="ph"><div><h1 class="h1">学习市场</h1><div class="muted">作者上架的课程、练习集、书籍、精通之路、知识库和伙伴。加入后会出现在你的科目和练习里。</div></div>${withSearch?`<div class="r"><div style="position:relative"><span style="position:absolute;left:12px;top:11px;color:var(--sub)">${ic("search",15)}</span><input class="inp" style="padding-left:34px;width:300px" placeholder="搜索标题、简介、作者或标签"></div></div>`:""}</div>`;}
function mkTabs(){return `<div class="row" style="margin-bottom:16px"><div class="seg">${[["all","全部"],["fav","我的收藏"],["mine","我上架的"]].map(t=>`<button class="${S.mtab===t[0]?"on":""}" data-a="mtab" data-k="${t[0]}">${t[1]}</button>`).join("")}</div><span class="muted small" style="margin-left:auto">排序</span><div class="seg">${[["new","最新上架"],["hot","最多人学"],["top","评分最高"]].map(t=>`<button class="${S.sort===t[0]?"on":""}" data-a="sort" data-k="${t[0]}">${t[1]}</button>`).join("")}</div></div>`;}
function mkCard(m){return `<div class="card mk-card"><div class="row" style="gap:8px">${av(m.k)}<span class="tag">${m.type}</span>${m.upd?`<span class="tag warn">有更新</span>`:""}${m.joined?`<span class="tag ok">已加入</span>`:""}<span class="star ${m.fav?"on":""}">${m.fav?"★":"☆"}</span></div>
  <div class="t">${m.n}</div><div class="muted small">${m.by} · ${m.meta}</div><div class="ds">${m.d}</div>
  <div class="st"><span>★ ${m.rating} <span class="muted">(${m.rc})</span></span><span><b>${m.learners}</b> <span class="muted">人在学</span></span></div><div class="fresh">近 7 天新加入 ${m.new7}</div>
  <div class="acts">${m.joined?`<button class="btn ghost sm">▷ 继续学习</button>`:`<button class="btn sm">${MK_ACT[m.type]}</button>`}<span class="muted small" style="margin-left:auto">${m.days<=1?"今天上架":m.days+" 天前上架"}</span></div></div>`;}
function mkGrid(min=270){const list=S.mtab==="fav"?MK_ITEMS.filter(m=>m.fav):MK_ITEMS;return `<div class="muted small" style="margin-bottom:10px"><b style="color:var(--ink)">${list.length} 项内容</b></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(${min}px,1fr));gap:16px">${list.map(mkCard).join("")}</div>`;}
function mkFilters(){return MK_GROUPS.map(g=>`<div class="fgrp"><div class="muted small">${g[0]}</div><div class="chips">${g[1].map(c=>`<span class="${(S.fsel[g[0]]||[]).includes(c)?"on":""}" data-a="fchip" data-g="${g[0]}" data-c="${c}" style="cursor:pointer">${c}</span>`).join("")}</div></div>`).join("");}

function adHead(){return `<div class="ph"><div><h1 class="h1">用户管理</h1><div class="muted">12 个账号，1 位管理员。“作者”不是账号类型：谁上架了内容，谁就是那份内容的作者。</div></div><div class="r"><button class="btn ghost">${ic("upload",15)}导入用户</button><button class="btn">${ic("plus",15)}添加用户</button></div></div>
  <div class="row" style="margin-bottom:14px"><div style="position:relative;width:300px"><span style="position:absolute;left:12px;top:11px;color:var(--sub)">${ic("search",15)}</span><input class="inp" style="padding-left:34px;width:100%" placeholder="搜索用户"></div><div class="seg">${["全部","管理员","学习者"].map(f=>`<button class="${S.filter===f?"on":""}" data-a="afilter" data-k="${f}">${f}</button>`).join("")}</div><label class="row" style="margin-left:auto;gap:6px"><input type="checkbox" checked>开放注册</label></div>`;}
function adTable(compact){const rows=ACCOUNTS.filter(a=>S.filter==="全部"||a[1]===S.filter);
  const cols=compact?["用户名","角色"]:["用户名","角色","注册时间","学习空间","作为作者"];
  return `<div class="card" style="overflow:hidden"><table class="tb"><thead><tr>${cols.map(c=>`<th>${c}</th>`).join("")}<th></th></tr></thead><tbody>${rows.map(a=>`<tr class="${S.user===a[0]?"sel":""}" data-a="user" data-u="${a[0]}"><td><div class="row"><span class="av">${a[0][0].toUpperCase()}</span>${a[0]}${a[4]==="你自己"?'<span class="tag line">你自己</span>':""}</div></td><td>${a[1]==="管理员"?'<span class="tag dark">管理员</span>':"学习者"}</td>${compact?"":`<td class="muted">${a[2]}</td><td>${a[3]}</td><td class="muted">${a[4]&&a[4]!=="你自己"?a[4]:"—"}</td>`}<td style="text-align:right"><span class="chev">${ic("chev")}</span></td></tr>`).join("")}</tbody></table></div>`;}
function adDetail(dock){const a=ACCOUNTS.find(x=>x[0]===S.user);if(!a)return "";const admin=a[1]==="管理员";
  return `<aside class="drawer ${dock?"dock":""}"><div class="dh"><span class="av" style="width:40px;height:40px;font-size:15px">${a[0][0].toUpperCase()}</span><div><div style="font-weight:600;font-size:16px">${a[0]}</div><div class="muted small">${a[1]} · 注册于 ${a[2]}</div></div><button class="x" data-a="xuser">×</button></div>
  <div class="db"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px"><div class="stat"><div class="muted small">学习空间</div><div class="n">${a[3]}</div></div><div class="stat"><div class="muted small">今天 AI 用量</div><div class="n">38%</div></div></div>
  <div class="dsec"><h4>角色</h4><div class="row" style="justify-content:space-between"><span>${a[1]}</span><button class="btn sm ghost">${admin?"改为学习者":"提升为管理员"}</button></div></div>
  <div class="dsec"><h4>作为作者</h4><div class="muted">${a[4]&&a[4]!=="你自己"?a[4]+"。作者能只读查看自己内容的学习报告。":"还没有上架内容。"}</div></div>
  <div class="dsec"><h4>每天 AI 用量上限</h4><div class="row"><input class="inp" style="flex:1;width:auto" placeholder="跟随全局：200000 tokens"><button class="btn sm">保存</button></div></div>
  <div class="dsec"><h4>重置密码</h4><div class="muted" style="margin-bottom:8px">生成一次性密码，旧密码立即失效。</div><button class="btn sm ghost">生成一次性密码</button></div>
  <div class="dsec"><h4>删除账号</h4><div class="muted" style="margin-bottom:8px">账号下的学习空间、对话和资料一并删除，不能恢复。</div><button class="btn sm danger" ${a[4]==="你自己"?'disabled style="opacity:.4"':""}>删除</button></div></div></aside>`;}

function boot(name,note,render){
  const bar=document.createElement("div");bar.id="bar";document.body.prepend(bar);
  const vp=document.getElementById("viewport");const embed=qp.has("embed");
  if(embed){bar.style.display="none";vp.style.padding="0";}
  function draw(){
    bar.innerHTML=`<span class="nm">${name}</span>${[["practice","练习"],["market","学习市场"],["admin","管理"]].map(p=>`<button class="${S.page===p[0]?"on":""}" data-p="${p[0]}">${p[1]}</button>`).join("")}<span class="sep"></span>${Object.keys(SIZES).map(w=>`<button class="${S.w==w?"on":""}" data-w="${w}">${w}</button>`).join("")}<span class="note">${note}</span>`;
    const st=document.getElementById("stage");st.style.width=S.w+"px";st.style.height=SIZES[S.w]+"px";st.innerHTML=render(S.page,S.w);
    const sc=Math.min(1,vp.clientWidth/S.w);st.style.transform=`scale(${sc})`;vp.style.height=(SIZES[S.w]*sc+(embed?0:36))+"px";
    if(embed)parent.postMessage({h:SIZES[S.w]*sc,id:qp.get("id")},"*");
  }
  bar.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.p)S.page=b.dataset.p;if(b.dataset.w)S.w=+b.dataset.w;draw();});
  window.addEventListener("message",e=>{const d=e.data||{};if(d.page)S.page=d.page;if(d.w)S.w=+d.w;if(d.page||d.w)draw();});
  document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b||b.closest("#bar"))return;const a=b.dataset.a;
    if(a==="pick"&&!S.done)S.pick=+b.dataset.i; if(a==="submit"&&S.pick!=null)S.done=true; if(a==="again"){S.done=false;S.pick=null;}
    if(a==="user")S.user=S.user===b.dataset.u?null:b.dataset.u; if(a==="xuser")S.user=null; if(a==="afilter")S.filter=b.dataset.k;
    if(a==="mtab")S.mtab=b.dataset.k; if(a==="sort")S.sort=b.dataset.k; if(a==="fold")S.fold=!S.fold; if(a==="fullw")S.fullw=!S.fullw;
    if(a==="pop")S.pop=S.pop===b.dataset.k?null:b.dataset.k;
    if(a==="fchip"){const g=b.dataset.g,c=b.dataset.c,l=S.fsel[g]=S.fsel[g]||[];const i=l.indexOf(c);i<0?l.push(c):l.splice(i,1);}
    draw();});
  window.addEventListener("resize",draw);draw();
}
