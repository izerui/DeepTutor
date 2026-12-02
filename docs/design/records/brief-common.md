# 整版原型 · 共同规则（每个子助手必读）

你在为 **DeepTutor**（AI 导师学习平台：聊天、精通之路、练习、沉浸阅读、笔记、知识库、书籍、伙伴、学习市场、管理）做**整版高保真原型**。用户已经确认了总览版的视觉方向（参考 open-web-agents 的 dir-2「对话搭建」），原话：「补齐整版吧」。所有界面文案用中文。

## 必读
1. `docs/design/records/features.md`：从代码盘点的完整功能清单。**你负责的页面里，清单上对应的每个字段、操作、状态（空 / 加载 / 错误 / 禁用 / 只读 / 运行中）都要出现，一个不漏**；需要新后端才能做的标 `<span class="need-backend">需后端</span>`。
2. 已完成的页面（在 `docs/design/prototype/`）（截图已于 2026-12-02 清理）：视觉与交互基准。**样板页**：`prototype/learn.html` ＋ `prototype/assets/pg-learn.js`（左列表＋中间对话＋右侧档案卡）、`prototype/assets/pg-admin.js`（侧导航＋表格＋抽屉）、`prototype/assets/pg-practice.js`。照它们的结构写。
3. 共用层（**必须使用，不许修改**）：
   - `prototype/assets/base.css`、`learn.css`：设计系统。可用类：`.topnav .btn(.sm .ghost .danger .dis) .tag(.ok .warn .bad .dark .line) .inp .ta .fld .seg .card .stat .tb(表格) .side(侧导航) .main .ph(页头) .bwrap .blist .bl-it .bmain .bhead .stages .stg .bcols .bchat .msgs .m-me .m-bot .composer .bright .rtop .rscroll .prof .sec/.sec-h/.sec-b(可展开档案节) .askc .opts .opt .steps .toolsum .lst .li .hit .launch .lc .drawer .dsec .chips .chip .mgrid .mcard .hm-modes .radio .more-grid .more-it .ctxchip .pg(页码链接) .need-backend .prog .chk .spin .rise .pop`。
   - `prototype/assets/shell.js`：`topnav(键, {admin})`、`av(头像键, 尺寸)`（键见文件顶部 AV）、`ic(图标名, 尺寸)`（名字见 `icons.js`）、`toast(文字, ok)`、`openModal(html, wide)` / `closeModal()`、`confirmBox(标题, 说明, 按钮字, 回调)`、`openDrawer(容器, html)` / `closeDrawer()`、`go(页面键)`（页面键见 `FILES`）、`HANDLERS`（事件委托：元素写 `data-a="名字"`，在 `Object.assign(HANDLERS, {...})` 里注册；`data-a="go" data-p="页面键"` 直接跳页，`data-a="toast" data-m="文字"`、`data-a="close"`、`data-a="xdrawer"` 已内置）、`PAGES[键] = { render(el) {...} }`。
   - `prototype/assets/data.js`：演示数据（学习者 陈一诺，考研 2027 空间，科目高等数学 / 线性代数 / 考研英语；管理员 周岚；MARKET、SUBJECTS、OUTLINE、TODAY、SESSIONS、ACCOUNTS）。**只读，不要改**；自己需要的数据写在自己的 js 里。
   - 需要共用层改动，在最终回复里写明，由协调者统一改。

## 页面怎么建
每个页面一对文件：`prototype/<文件名>.html` ＋ `prototype/assets/pg-<键>.js`。HTML 照抄这个模板（只改两处 `<键>` 和标题）：
```html
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>标题 · DeepTutor 原型</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/base.css">
<link rel="stylesheet" href="assets/learn.css">
</head>
<body data-page="<键>">
<div id="board"><section class="page" id="pg-<键>"></section><div id="toast"></div><div id="modal"></div></div>
<script src="assets/icons.js"></script>
<script src="assets/shell.js"></script>
<script src="assets/data.js"></script>
<script src="assets/pg-<键>.js"></script>
</body>
</html>
```
页面键和文件名已在 `shell.js` 的 `FILES` 里登记好，用登记的那个。页面自己的样式写在 js 里注入一个 `<style>`（类名用页面前缀，如 `.mk-`、`.bk-`，避免冲突），或写在 html 的 `<style>` 里。原生 JS，`"use strict"`。

## 硬规则
- **只写分配给你的文件**。不改 `base.css / learn.css / shell.js / icons.js / data.js` 和别人的页面。**严禁改 `web/` 和仓库其他文件。**
- 顶部导航用 `topnav(键)`：主页 `home`、聊天 `chat`、学习 `learning`、阅读 `read`、练习 `practice`、市场 `market`；收在“更多”里的页面传自己的键（`partners notes kb books courses practice-sets calendar space`），导航会高亮“更多”并显示页面名；管理员页面传 `topnav("admin", {admin:true})`；设置、个人资料传 `topnav("")`。
- 所有按钮、页签、筛选、展开、弹窗、抽屉都要真能点；危险操作用 `confirmBox`；运行 / 生成 / 加载用 `setTimeout` 模拟出“进行中→完成”；控制台零报错。跨页跳转用 `data-a="go" data-p="页面键"`。
- 视觉：沿用 dir-2——暖灰白底、衬线大标题（`.serif` / `font-family:var(--serif)`）、带眼睛的圆头像 `av()`、黑色胶囊主按钮、灰绿完成色、白色大圆角卡片。不要引入新的主色。
- 视口 1440×900（最小宽 1280），内容区内部滚动（`.pbody` / `.main` / `.rscroll` 这类有 overflow 的容器）。
- 可读性：正文 ≥14px，标签 ≥12px，对比度 ≥4.5:1；不用 emoji 当图标（用 `ic()`，缺的图标在自己 js 里 `Object.assign(P, {...})` 补 SVG path）；不用 Lorem；不加模板装饰（标题上方全大写小标签、按钮尾巴「→」、无序内容编号 01/02）。
- 演示内容要可信：考研学生的真实学习场景。**不编真实人名、真实考试原文**；作者用“数学教研组”“刘老师”这类。
- 账号只有管理员和学习者；“作者”是内容身份。**不要做布置作业、催截止、点评、点名这类管人的功能**。

## 验证（必须做）
用 agent-browser（PATH 里有），**用你自己的会话名**（简报里给出）：
```
agent-browser --session <名> set viewport 1440 900
agent-browser --session <名> open file:///Users/liuyuhua/github/DeepTutor/docs/design/prototype/<文件>.html
agent-browser --session <名> eval "HANDLERS['某个动作'](document.querySelector('...'))"   # 或 click
agent-browser --session <名> screenshot /tmp/<目录>/<键>[-状态].png
agent-browser --session <名> errors
```
注意：zsh 下不要把命令放进变量再展开，直接写全。截图一律绝对路径。**每张截图都亲眼看**，修掉重叠、溢出、截断、对齐、对比度问题再截；每页至少截默认状态＋1～2 个关键交互状态。最后 `agent-browser --session <名> close`。

## 回报（最终回复，中文，简短）
每个页面：覆盖了 features.md 的哪些条目、刻意没做或做不了的、截图文件清单、需要协调者改共用层的地方。
