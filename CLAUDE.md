# CLAUDE.md

项目约定只维护一份，在 `AGENTS.md`（所有编码 agent 共用）。这里直接引用，不重复写；要改约定请改 `AGENTS.md`。

@AGENTS.md

## 界面任务

- 按 `AGENTS.md`「原型和验收」执行，先核对 `docs/design/spec/` 的页面、决定、动效和差异。交互修改需要深浅两套巡检，具体命令见 `docs/design/README.md`。

- 动界面（页面、组件、样式、文案）之前，先读根目录的 `DESIGN.md`（设计规范：颜色、字号、圆角、间距、骨架、组件、文案）和 `docs/design/README.md`（原型与检查）。`DESIGN.md` 较长，不在这里整份引用，做界面任务时再读。
- 优先级：原型（`docs/design/prototype/`）> `DESIGN.md` > 现有代码。先改原型并给用户确认，再同步 `DESIGN.md`，最后改 `web/` 的代码。
- 代码里颜色用 `web/app/globals.css` 的变量（如 `bg-[var(--card)]`、`bg-[var(--primary)]`、`text-[var(--muted-foreground)]`、`text-success`），不写 `bg-[#…]`，不用组件库彩色（`red-600`、`amber-500`、`sky-500` 等）；字号、圆角只用规范档位，最小 12px；全站只用 Geist，不用衬线体。
- 新文案同时补齐 13 种语言（`web/locales/*/app.json`，由 `npm run i18n:check` 检查）；空状态写「还没有…」，按钮不写「确定」。
- 说完成之前在 `web/` 下跑 `npm run design:check` 和 `npm run design:lint`：前者必须通过，后者 0 个错误（预期内的提示见 `DESIGN.md`「Known Gaps」）。
