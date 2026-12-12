## DeepTutor 界面约定

遵守仓库根 `../AGENTS.md`「前端设计规则」。先读 `../DESIGN.md` 和 `../docs/design/README.md`；以已确认的学习平台原型为准。双主题仍在原型阶段，未经确认不要把原型样式迁入正式界面。检查命令和验收范围由根规则统一维护。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
