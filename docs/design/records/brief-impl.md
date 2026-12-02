# 前端改版落地 · 子助手共同规则

你在改真实产品 DeepTutor 的前端（`/Users/liuyuhua/github/DeepTutor/web`，Next.js + Tailwind），目标是让你负责的页面**照已确认的原型**改布局和样式。用户原话：「直接做吧，全部做完了之后，我统一审查再提交。」

## 必读
1. 原型（视觉与布局基准）：`docs/design/prototype/` 里你负责页面对应的 `*.html` + `assets/pg-*.js`。设计规则见 `docs/design/records/brief-common.md` 的“硬规则/视觉”部分。
2. 已落地的样子（参考写法）：记录 `docs/design/records/implementation-log.md`。
3. 已有的共用件（优先复用，别重造）：
   - 色板只有一套暖纸色，用 CSS 变量：`--background --foreground --card --primary(黑) --secondary --muted --muted-foreground --accent --border --ring --success(-surface/-foreground) --warning(...) --destructive --info(...) --bubble-user`（`web/app/globals.css`）。**不要写死颜色、不要加深色样式**（`dark:` 已废弃，不要新增）。
   - 页面框架：`web/components/layout/FeaturePage.tsx`：`FeaturePage`、`PageHeader`、`PAGE_TITLE_CLASS`、`PAGE_DESCRIPTION_CLASS`、`PAGE_SECTION_TITLE_CLASS`、`pageActionClass()`（胶囊按钮）、`SEGMENT_TRACK_CLASS` + `segmentTabClass(selected)`（分段切换）。
   - 眼睛头像：`web/components/common/TutorFace.tsx`：`<TutorFace kind="tutor|solve|guide|quiz|research|viz|reader|warm|mint|sage|sand|stone" size={32} />`、`faceForKey(id)`（按 id 稳定取一个）。
   - 视觉要点：衬线粗体标题（`font-serif font-bold`）、黑色胶囊主按钮（`rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]`）、白色大圆角卡片（`rounded-2xl`/`rounded-[18px]` + `border-[var(--border)] bg-[var(--card)]`）、正文 ≥14px、标签 ≥12px。

## 硬规则
- **只改分配给你的文件**（及为它们新建的组件/测试）。别人的文件、共用件（globals.css、FeaturePage、TutorFace、TopNav、AppShell、nav-entries、locales 以外的共用）不要改；需要改共用件，在回报里写明由协调者改。
- **不改行为、不删功能**：只调布局与样式；所有按钮、状态（空/加载/错误/禁用）照旧可用。要加新文案就在 13 个语言的 `web/locales/*/app.json` 里都加（en 用原文，其余给出准确翻译；JSON 保持原格式，新键插在已有键后面），`npm run i18n:parity` 必须通过。
- **不提交、不推送、不 stash、不 checkout 别的文件**。
- 原型里有而产品没有的功能：不要加，在回报里列出。

## 验证（必须做）
在 `web/` 下：
- `npm run typecheck`（别的助手同时在改，若报错不在你的文件里，记下即可）
- `npx vitest run <与你改动相关的 tests/*.spec.ts(x)>`，并最后跑一次 `npx vitest run` 全量；`npm run test:node`
- `npx eslint <你改的文件>`：不得有 error
- 截图：用隔离环境 `scripts/learning_e2e/run.sh`，**必须用你自己的端口**避免冲突：`BP=<后端> FP=<前端> MP=<模型>`（简报里给出）。写一个场景脚本（参考 `/tmp/dt-visual/visual.mjs`、`/tmp/dt-visual/subject2.mjs`：注册账号→登录→用 API 造数据→打开页面→截图；第一个页面先开 `/start` 预热，首次编译偶发 “Invalid or unexpected token” 是已知老问题）。运行：`cd /Users/liuyuhua/github/DeepTutor && REPO=$PWD SHOT_DIR=<截图目录> SCENARIO=<脚本> BP=.. FP=.. MP=.. bash scripts/learning_e2e/run.sh`。截图放 `/tmp/<你的目录>/`（不要存进仓库），每张都亲眼看，修掉重叠、溢出、对齐问题再截。也看一张 390 宽手机尺寸。

## 回报（中文，简短）
每个页面：改了什么、对照原型还差什么（及原因）、验证结果（命令＋结果）、截图清单、需要协调者改共用件的地方、原型有而产品没有的功能清单。
