# DeepTutor 前端设计

前端改版的原型和设计记录放在这里。设计规范是仓库根目录的 `DESIGN.md`（Google DESIGN.md 格式：开头是机器可读的设计参数，后面是说明）。

**工作方式**：顺序是「原型 > DESIGN.md > 代码」。样式或布局要调整时，先改这里的原型，给用户看过确认，再同步 `DESIGN.md`，最后落到 `web/`。

**检查**（在 `web/` 下运行）：
- `npm run design:check`：原型里的每个颜色、字号、圆角都在 `DESIGN.md` 里；预览页参数没过期；代码的颜色变量和 `DESIGN.md` 一致；产品代码不写死色值、不用组件库彩色、不用小于 12px 的字；文案不写「暂无」「确定」。改了 `DESIGN.md` 的参数后用 `npm run design:check -- --write` 重新生成预览页。
- `npm run design:lint`：Google 官方的 DESIGN.md 格式检查。

## 目录

| 位置 | 内容 | 进 git |
|---|---|---|
| `prototype/` | 整版原型：目录页加 23 个产品页，入口 `prototype/index.html`，用浏览器直接打开 | 是 |
| `prototype/design-preview.html` | 设计规范预览：全部色板、字号、圆角和常用组件 | 是 |
| `prototype-overview/` | 早期总览版（不参加规范检查），8 屏，入口 `prototype-overview/index.html` | 是 |
| `records/` | 设计记录，见下表 | 是 |

### records/

| 文件 | 内容 |
|---|---|
| `direction-approved.md` | 方向选择和用户的历次决定（主题、导航等） |
| `implementation-log.md` | 落到 `web/` 的每一轮：改了什么、怎么验证的、还差什么 |
| `polish-log.md` | 总览版的打磨记录 |
| `features.md` | 做原型时依据的产品功能盘点 |
| `brief-common.md`、`brief-features.md`、`brief-impl.md` | 分工给子助手时的共同说明 |
| `i18n-merge/` | 落地时各组新增文案的翻译清单，已合并进 `web/locales`，留作记录 |

## 原型怎么组织

- 共用部分在 `prototype/assets/`：
  - `base.css`：设计系统，包括颜色、背景层次、宽屏适配。字体直接引用 `web/app/fonts/` 里打包的 Inter Tight 和思源宋体，和产品共用同一批文件。
  - `learn.css`：学习类页面共用的样式。
  - `icons.js`：图标和眼睛头像。
  - `shell.js`：导航、弹窗、抽屉、确认框、页面跳转。
  - `data.js`：演示数据，虚构的考研学生"陈一诺"。
- 每个页面一对文件：`<键>.html` 加上 `assets/pg-<键>.js`。
- 页面里的"原型开关"只用来演示空状态、错误、作者和管理员视角，不属于产品。
- 设计视口 1440×900。宽屏规则（按用途定宽，见 `DESIGN.md`「宽屏」）用 1280、1440、1920、2560 四种宽度检查。
- 不在仓库里存截图（2026-12-02 已清理）：验收截图临时拍在 `/tmp` 下，看完即弃。

## 页面分组

| 分组 | 页面 |
|---|---|
| 开始 | 登录 / 注册、主页 |
| 聊天与阅读 | 聊天、沉浸阅读 |
| 学习 | 个性化学习、科目与精通之路、新建精通目标、书籍、逐页阅读书籍 |
| 练习 | 练习与错题复习、练习集、我的课程 |
| 资料与工具 | 笔记（含收藏夹、Dito）、知识库、伙伴、日历与任务、学习空间 |
| 市场 | 学习市场、内容介绍页 |
| 账号与管理 | 个人资料、设置、管理 |
| 其他 | 手机端 |

## 双主题（2026-12-12，正式前端迁移中）

学习路径回归：根目录执行 `CHROME_CHANNEL=chrome node docs/design/check-learning.mjs`，覆盖首页发送、聊天页码、弹窗焦点、阅读资料切换、答题、手机重练、市场 15 项详情及阅读与试读按钮的内部宽度。市场和详情共享 `prototype/assets/catalog.js`。

交互巡检可加 `--reduced`，使用减少动效模式等待页面更新和加载结束，逐页打印进度。这个模式不能验收动画时机，另跑 `check-motion.mjs`。

动效回归：在根目录运行 `node docs/design/check-motion.mjs`，本机 Chrome 加 `CHROME_CHANNEL=chrome`。检查切换与重复点击、精通对话、首页和登录效果范围，以及减少动态效果。

| 查什么 | 位置 |
| --- | --- |
| 页面归属和宽屏模式 | [信息架构](spec/information-architecture.md) |
| 双主题方向与参考取舍 | [决定记录](spec/decisions.md) |
| 未迁入和待验证项 | [差异清单](spec/gaps.md) |
| 动效时机、交互参数 | [动效表](spec/motion.md) |

交互巡检在根目录运行 `node docs/design/check-interaction-states.mjs` 和 `node docs/design/check-interaction-states.mjs --dark`，可加 `--page market` 缩小范围。沿用 Open Web Agents 的脚本，使用 `web` 的 Playwright，临时服务只提供原型和字体。`design-check.config.json` 只配置交互巡检；设计参数检查仍使用 `web` 原有脚本。

视觉与交互参照 MaaS 和 Open Web Agents。保留学习任务、伙伴头像、宋体标题和对照阅读。用户已确认开始迁入正式实现，范围见 `spec/gaps.md`。`prototype-overview/` 仅供历史对照。

- `prototype/assets/theme.js` 在首屏绘制前读取主题；`base.css` 定义两套颜色，`interaction.css` 管理公共反馈和宽屏布局。
- [动效规则](spec/motion.md) 记录触发条件；`frontend-effects/` 是效果词典，不是必做清单。
- 根目录执行 `node docs/design/check-themes.mjs`。使用本机 Chrome 时加 `CHROME_CHANNEL=chrome`。检查顶栏切换、跨页记忆、恢复系统跟随、各页脚本与横向溢出。它不能替代对弹窗、学习流程的人工验收。

## 对比页

原型改动要用户确认时，可以在 `review/` 下临时放“改前 / 改后”的对比页（不进 git），确认后删掉。2026-12-02 那一版已删除。
