# 补齐原型功能 · 子助手规则（在 brief-impl.md 基础上的修改）

先读 `docs/design/records/brief-impl.md`（设计规则、共用件、验证方式），本文件覆盖其中冲突的条目。用户原话：「那你就一口气全做完啊」——这一轮要把原型里有、产品里没有的东西**做出来**。

## 这一轮允许 / 要求
- **要加功能**：分配给你的清单里每一条都要实现成真实可用的功能（不是假数据、不是装饰）。优先用已有后端接口；确实缺数据时可以改后端（`deeptutor/` 下），但必须：保持兼容、补 pytest 测试并跑通（`.venv/bin/python -m pytest <相关测试> -q`，若仓库有 `.superpowers/run-isolated-tests.sh` 优先用它）。
- 如果某一条**做不了或不该做**（会破坏现有行为、需要产品决定、后端缺失且改动过大、原型里本来就是编的数据），不要硬做：在回报里写明原因，并给出最接近的实现（如有）。
- 产品里已有同等功能、只是位置不同的条目：按原型挪到原型的位置（保留原入口或给出等价入口，别让用户找不到）。

## 并发规则（重要）
- **不要编辑 `web/locales/*/app.json`**。新文案先在代码里用英文 key 写 `t("...")`，并把 key 和 13 种语言的翻译写进你自己的文件 `docs/design/records/i18n-<你的代号>.json`，格式：`{ "<英文 key>": { "en": "...", "zh": "...", "de": "...", "fr": "...", "hu": "...", "it": "...", "ja": "...", "ko": "...", "pl": "...", "pt": "...", "tr": "...", "uk": "...", "vi": "..." } }`。协调者统一合并。因此你跑 `npm run i18n:check` 时新 key 会报缺失，属预期，忽略；其余检查照常。
- 不要改共用件：`web/features/chat/messages/ChatMessageList.tsx`、`web/app/globals.css`、`web/components/layout/*`、`web/components/common/TutorFace.tsx`、`web/components/sidebar/*`、`web/lib/workspace-scope.ts`。需要改就写进回报。
- 不提交、不推送、不 stash、不 checkout。别的助手同时在改别的文件，typecheck/测试若在你范围外报错，记下即可。

## 回报（中文）
逐条列出清单：已实现（怎么做的、用了什么接口、是否改了后端）/ 未实现（原因）；验证命令与结果；截图清单；需要协调者做的事；你的 i18n 文件路径。
