"use strict";
/* ===== 原型目录 ===== */
const DIR = [
  { g: "开始", items: [["login", "登录 / 注册", "第一个注册的账号成为管理员"], ["home", "学习桌", "学主题、问问题、读资料"], ["lesson","随堂学习","读讲解、做检测、看反馈"],["library","资料与笔记","查找、阅读、整理自己的资料"]] },
  { g: "聊天与阅读", items: [["chat", "聊天", "回答带页码、右侧原文跟随、小老师追问、随堂检测"], ["read", "沉浸阅读", "选段工具条、阅读伙伴、就这一页测一测"]] },
  { g: "学习", items: [["learning", "我的学习", "继续学、学习计划、学习记录"], ["learn", "科目与精通之路", "和课程助手改大纲，右侧档案实时更新"], ["flow", "新建精通目标", "六步演示：写目标到排上复习"], ["books", "书籍", "书库与新建书籍三步"], ["book-read", "逐页阅读书籍", "插图、交互页、页内测验、询问本页"]] },
  { g: "练习", items: [["practice", "练习与错题复习", "今日复习、错因诊断、掌握证据"], ["practice-sets", "练习集", "作答、编辑、成绩与每题错误率"], ["courses", "我的课程", "在学 / 创作、课时、学习报告"], ["reports", "学习报告", "我做的课程和精通之路，各自的只读报告"]] },
  { g: "资料与工具", items: [["notes", "笔记", "块式笔记、Dito 助手、收藏夹、Anki 导出"], ["kb", "知识库", "建库、索引引擎、文档与任务日志"], ["partners", "伙伴", "伙伴对话、五步创建、群组讨论"], ["calendar", "日历与任务", "日历三种视图、任务看板"], ["space", "学习空间", "聊天历史、人格、技能、记忆"]] },
  { g: "市场", items: [["market", "学习市场", "筛选、排序、收藏、我上架的"], ["market-detail", "内容介绍页", "加入、试读、评价、举报、作者视角"]] },
  { g: "账号与管理", items: [["profile", "个人资料", "头像、密码、学习进度、会话交接"], ["settings", "设置", "学习者 / 管理员可见分区"], ["admin", "管理", "用户、上架审核、分类和标签、用量上限"]] },
  { g: "其他", items: [["mobile", "手机端", "主页、聊天做题、练习复习"]] },
];

PAGES.index = {
  render(el) {
    el.innerHTML = `<div class="pbody ix-body">
      <div class="ix-hero">
        <div class="avrow">${["tutor", "solve", "guide", "quiz", "research", "viz"].map((k) => av(k, 52)).join("")}</div>
        <h1 class="serif">DeepTutor 学习平台</h1>
        <p class="muted">${DIR.reduce((n, g) => n + g.items.length, 0)} 个学习与管理页面 · 学习者 陈一诺 · 管理员 周岚</p>
        <div style="margin-bottom:20px">${appearance.options()}</div>
        <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap"><a class="btn" href="home.html?ai=on">打开学习桌</a><a class="btn ghost" href="home.html?start=new&ai=on">第一次学习</a><a class="btn ghost" href="home.html?ai=off">未开通 AI 的账号</a><a class="btn ghost" href="mobile.html">手机预览</a></div>
      </div>
      ${DIR.map((g) => `<section class="ix-sec"><h2>${g.g}</h2><div class="ix-grid">${g.items.map((it) => `<a class="ix-card" href="${FILES[it[0]]}">
        ${ic(NAVS.find(n=>n.k===it[0]||n.children.includes(it[0]))?.icon || "file",22)}
        <div class="ix-t">${it[1]}</div><div class="muted small">${it[2]}</div></a>`).join("")}</div></section>`).join("")}
    </div>`;
  },
};

const ixStyle = document.createElement("style");
ixStyle.textContent = `
.ix-body{padding:0 72px 80px}
.ix-hero{display:flex;flex-direction:column;align-items:center;text-align:center;padding:56px 0 24px}
.ix-hero h1{font-size:44px;margin:20px 0 8px}
.ix-hero p{max-width:680px;margin:0 0 20px;font-size:15px}
.ix-hero a.btn{text-decoration:none}
.ix-sec h2{font-family:var(--serif);font-size:24px;margin:34px 0 14px}
.ix-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:16px}
.ix-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 12px 14px;text-decoration:none;color:inherit;transition:box-shadow .2s,transform .2s}
.ix-card:hover{box-shadow:0 10px 30px rgba(60,50,30,.08);transform:translateY(-2px)}
.ix-thumb{position:relative;aspect-ratio:16/10;border-radius:10px;overflow:hidden;background:var(--band);display:grid;place-items:center;margin-bottom:10px;border:1px solid var(--line2)}
.ix-thumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top left}
.ix-thumb span{font-family:var(--serif);font-weight:700;font-size:18px;color:var(--sub)}
.ix-t{font-weight:600;margin-bottom:2px}`;
document.head.appendChild(ixStyle);
