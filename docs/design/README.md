# DeepTutor 前端设计

全项目只有一套设计：`prototype/` 里的原型，加上从它整理出来的根目录 `DESIGN.md`。样式和骨架对齐 PawMaaS 控制台。更早的几版已删除，要看去翻 git 历史，不要从里面取样式。

**顺序**：原型 > `DESIGN.md` > `web/` 代码。先改原型给用户看，再同步规范，最后改代码。

| 位置 | 内容 |
| --- | --- |
| [`prototype/`](prototype/README.md) | 整套原型，双击 `index.html` 打开 |
| `prototype/design-preview.html` | 色板、字号、圆角和公共控件的样例，参数由脚本从 `DESIGN.md` 生成 |
| [`spec/information-architecture.md`](spec/information-architecture.md) | 入口、名字、每个功能放在哪、原型页面和正式路由的对应 |
| [`spec/navigation-and-layout.md`](spec/navigation-and-layout.md) | 骨架、按钮放哪、页面模板 |
| [`spec/motion.md`](spec/motion.md) | 什么时候动、怎么反馈 |
| [`spec/decisions.md`](spec/decisions.md) | 用户定过的方向 |
| [`spec/gaps.md`](spec/gaps.md) | 正式界面迁移进度和还差什么 |
| `frontend-effects/` | 第三方的动效词典，只在讨论效果时查名字，不是本项目的规范 |

## 检查

在 `web/` 下：

- `npm run design:check`：原型的两套颜色变量、`DESIGN.md`、`globals.css` 逐个一致；字号、圆角都在档位里；产品代码不写裸色值、不用组件库彩色、不用衬线体、不用小于 12px 的字；文案不写「暂无」「确定」。改了 `DESIGN.md` 的取值后加 `-- --write`，会重新生成预览页参数和 `globals.css` 的颜色变量。
- `npm run design:lint`：Google 官方格式检查。

在仓库根目录：

- `node docs/design/check-interaction-states.mjs`，再加 `--dark` 跑一遍：能点的都要有手型和悬停样式。`--page market` 缩小范围，`--reduced` 用减少动效模式。配置在 `design-check.config.json`。
- `python3 docs/design/prototype/tests/run_all.py`：真点原型的主要流程，再逐页查两套主题、各档宽度有没有溢出和报错。

验收截图拍在 `/tmp`，不进仓库。检查通过不代表每个状态都看过，汇报时写清实际打开了哪些。
