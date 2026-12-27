# DeepTutor — Agent-Native Architecture

## Overview

DeepTutor is an **agent-native** intelligent learning companion organized
around a two-layer plugin model — single-shot **Tools** invoked by the
LLM, and multi-stage **Capabilities** that take over a turn — exposed
through three entry points: CLI, WebSocket API, and Python SDK. All three
enter the durable turn application service before the shared turn engine
routes a normalized context to the selected capability.

## 产品定位与角色（2026-11-27 用户确认）

本项目定位是学习平台（慕课式）：学习者在学习市场里自己挑内容、加入学习、
自己安排节奏；疑问由 AI（聊天、小老师）解答。不做学校式的管理。

- 账号只有两种角色：**管理员**和**学习者**。
  - 管理员管平台：审核上架、下架、分类与标签、账号、AI 每日用量。
  - 除管理员外都是学习者。
- **作者不是角色，是针对某个内容的身份**：谁做的这门课程或精通之路，谁就是
  它的作者。同一个学习者可以同时学别人的内容，又是自己内容的作者，不需要
  切换账号或申请角色。
- 没有“老师”角色。库里旧的 `teacher`、`user` 值只为兼容，一律按学习者处理；
  新建账号和改角色只写 `admin` 或 `student`（界面和接口称“学习者”）。
  不得重新引入老师、学生、班级等角色或组织方式。
- **作者不管学生，但能看进度**：作者和管理员可以只读查看自己课程或精通之路的
  学习报告（加入者、进度、掌握情况、作答汇总、导出），只限学习者在该内容上的
  数据，看不到其私下学习、聊天和笔记。不提供点评、点名发内容、布置作业、
  截止时间催促、“需要关注”等管人功能（见 2026-11-05 的删除决定）。
- 新增或迁入功能时先判断：它是在帮学习者学，还是在加管人的功能或与学习无关
  的工具。依据见 `docs/superpowers/specs/2026-11-03-learning-platform-direction.md`、
  `2026-11-05-one-learner-role.md`、`2026-11-05-remove-homework.md`、
  `2026-11-05-remove-teacher-management.md`。

## Branch Maintenance Policy

`main` is the upstream baseline. `develop` builds on it with only necessary
local adaptations and extensions; it must not maintain a parallel implementation
of functionality already covered by `main`.

- When `main` provides the required capability, adopt its implementation directly
  and remove the corresponding local duplicate. Prefer upstream code unchanged
  over a locally rewritten equivalent.
- Retain local extensions only for requirements or safeguards that `main` does
  not yet cover. Keep these changes narrowly scoped, isolate them in dedicated
  modules where practical, and minimize edits to upstream-owned code.
- On every merge from `main`, reassess existing local extensions. If upstream
  now covers them, retire them instead of preserving both implementations.
- Verify behavioral and security coverage, not just matching feature names,
  before replacing a local implementation. Preserve required safeguards that
  upstream has not yet implemented.
- Preserve compatibility with existing local data and settings when retiring
  extensions. Add explicit compatibility handling where needed; do not silently
  discard data or broaden permissions.
- Validate both newly adopted upstream behavior and retained local extensions.
  Document any remaining differences; a conflict-free Git merge alone does not
  prove functional compatibility.

### HKUDS Source Synchronization and Backport Tracking

本项目的远程分支职责如下：

- `upstream`（`https://github.com/HKUDS/DeepTutor.git`）是港大源仓库，包含
  fork 之前港大提交的功能，是需要持续跟踪的上游来源。
- `origin` 是本项目自己的远程仓库，承载本项目的 `develop` 等本地分支。
- `main` 只用于同步和保留港大源的上游基线，不在 `main` 中承载本项目独有的
  `develop` 改动。
- `develop` 是本项目的长期维护分支。它已经包含大量本地改动，不能把港大源的
  更新直接当作可以无条件覆盖 `develop` 的实现。

处理进度和每次补迁的明细记录在 `docs/sync/hkuds-sync-log.md`（含当前已处理到的
港大提交、定向补迁对照表、验证结果和遗留风险）。同步前先读它；同步后把结果追加到
该文件，不要写进本文件。不能只依赖 `develop` 的 HEAD 判断进度，因为 `develop`
的提交历史包含本地功能和修复。

按既定范围不迁的港大内容：桌面应用与发布、上游 CI、README、监护人、模块化安装、
双布局、服务器目录浏览、维护者名单和纯格式提交。范围变化需用户确认并记入同步记录。

标准同步流程：

1. 同步远程引用：
   ```bash
   git fetch upstream
   git fetch origin
   ```
2. 在确认工作区没有待提交改动后，检查 `upstream/main` 相对“上次已处理提交”
   的提交范围和文件变化：
   ```bash
   git log --oneline --decorate <last-processed-hkuds-sha>..upstream/main
   git diff --stat <last-processed-hkuds-sha>..upstream/main
   git diff <last-processed-hkuds-sha>..upstream/main -- Dockerfile
   ```
3. 将 `main` 快进或按仓库既有约定同步到 `upstream/main`，保留完整的港大提交
   历史；不得把 `origin/main` 当作港大源的替代品。
4. 以提交为单位检查每个港大变更：确认它解决的问题、涉及的公共接口、数据和
   配置兼容性、权限与安全行为，以及它是否已经通过此前的本地修改间接存在。
   对每个需要同步的功能，在 `develop` 中采用港大实现或做最小范围的适配；不要
   机械地整段覆盖本地实现，也不要保留已经被港大实现取代的重复代码。
5. 在 `develop` 上验证港大更新和本地扩展。至少运行受影响的测试、必要的构建和
   IDE/静态检查；涉及路径、Dockerfile、部署或运行时行为时，遵守本文件对应的
   专项检查规则。
6. 只有在某个港大提交已经完成评估、实现或明确记录为无需同步，并完成验证后，
   才能把“已处理到的港大提交”推进到该提交。若中间提交尚未处理，不能跳过它
   直接把进度记到更晚的提交。
7. 记录本次同步的起止 SHA、已同步/无需同步/暂缓的提交、`develop` 中对应的
   本地提交或适配说明、验证命令及剩余风险。发生冲突时先理解双方行为，再解决
   冲突；不能以“能够合并”作为功能兼容的证明。

每次同步按 `docs/sync/hkuds-sync-log.md` 开头的模板记录。

每次从 `main` 合并或同步后，重新检查现有本地扩展是否已被港大源覆盖；如果已经
覆盖，应在 `develop` 中移除重复实现，同时保留港大尚未提供的兼容性、安全性和部署
保护。不得因为 `main` 更新成功就直接重置、覆盖或强制改写 `develop`。

### CI / Docker Workflow Maintenance

本项目是从上游 clone 过来的独立部署实例。上游的正式发布流程（`docker-release.yml`、
`pypi-release.yml`、`tests.yml`、`repository-hygiene.yml`）由源工程负责，本项目
不需要保留这些文件。

- **`develop-image.yml`** 是本项目自有的镜像构建工作流，独立于上游的
  `docker-release.yml`，两者触发条件、平台、build-args 完全不同，不要改名合并。
- 每次从 `main` 合并后，检查 **Dockerfile** 是否新增了 `ARG` 或构建阶段变化：
  ```bash
  git diff HEAD~1..HEAD -- Dockerfile
  ```
  如果 Dockerfile 新增了 build-arg，评估是否需要同步到 `develop-image.yml` 的
  `build-args` 中。
- `develop-image.yml` 已经传递了完整的 build-args（`DEEPTUTOR_REQUIREMENTS_FILE`、
  `DEEPTUTOR_BUILD_APT_PACKAGES`、`DEEPTUTOR_RUNTIME_APT_PACKAGES`、
  `DEEPTUTOR_RUNTIME_FONT_PACKAGES`、`DEEPTUTOR_VERIFY_DEPLOYMENT_EXTRAS`），
  覆盖范围比上游的正式发布镜像更全（含 CJK 字体、LaTeX 渲染、完整 deployment 依赖）。
- 合并 `main` 时如果 git 试图恢复上游已删除的 CI 工作流文件，应继续保持删除，
  不要恢复。

### Context Path (子路径部署) 兼容注意

本项目支持通过 `NEXT_PUBLIC_CONTEXT_PATH` 构建参数在域名子路径下部署
（如 `/kaoyan`）。basePath 烘焙在 Next.js bundle 中，运行时不可修改。

开发和合并 `main` 时必须注意以下兼容性要求：

- **新增前端路径引用时**：`fetch()`、`new WebSocket()`、`window.location.href`
  赋值必须通过 `browserPath()` 或 `apiUrl()`/`wsUrl()` 加前缀；`<img src>`
  和 SVG `<image href>` 使用 `assetPath()`；`router.push()`/`router.replace()`
  和 `<Link href>` **不要**加前缀（Next.js 自动处理）。
- **`scopedUrl()` 不加 basePath**：它只负责添加 workspace 参数，用于 Next.js
  内部导航。需要浏览器直接请求的路径用 `browserPath(scopedUrl(path))`。
- **从浏览器 URL 提取路径后用于导航时**（如登录回跳的 `?next=` 参数），必须
  先用 `stripBasePath()` 去除前缀，否则 `router.replace()` 会双前缀。
- **后端路径分类**（如 `_learning_surface_for_path`）必须使用
  `get_route_path(request.scope)` 获取应用内路径，不能用 `request.url.path`
  或 `request.scope["path"]`——uvicorn 的 `scope["path"]` 包含 root_path 前缀。
- **上游合并后检查新增的硬编码路径**：
  ```bash
  git diff HEAD~1..HEAD -- 'web/**' | grep -E 'src="|href="|"/api/|"/ws/|"/files/'
  ```
  任何新增的绝对路径引用都需要评估是否需要加 basePath 处理。
- **热部署脚本**（`hot-deploy.sh`）会严格校验 Pod 镜像和本地构建产物的
  basePath 一致性：`basePath` 字段必须存在且为字符串，缺字段或类型不对直接
  中止。健康检查 URL 自动拼接 `${CONTEXT_PATH}/login`。
- **测试覆盖**：修改路径相关逻辑后运行：
  ```bash
  cd web && npx vitest run tests/context-path.spec.ts tests/context-path-apifetch.spec.ts
  .venv/bin/python3 -m pytest tests/api/test_context_path_auth.py tests/test_hot_deploy_script.py
  ```

## 代码地图

请求链路：CLI / WebSocket `/ws` / Python SDK → `TurnApplicationService`
（持久化与回放回合）→ `ChatOrchestrator` → 选中的能力（默认 `chat`）。
每个回合有自己的 `StreamBus`，事件由回合运行时落库后再推给前端。
运行时配置在 `data/user/settings/*.json`，项目根目录的 `.env` 不读取。

两层插件：**工具**是模型按需调用的单次功能；**能力**是接管整轮对话的多阶段流程。
清单以代码为准，不在这里抄列表：

| 要找的 | 位置 |
| --- | --- |
| 回合服务、SDK 入口 | `deeptutor/app/`（`service.py`、`facade.py`） |
| 编排入口 | `deeptutor/runtime/orchestrator.py` |
| 内置能力清单 | `deeptutor/runtime/bootstrap/builtin_capabilities.py` |
| 本地能力实现 | `deeptutor/capabilities/`、`deeptutor/agents/` |
| 能力统一结果出口 | `deeptutor/agents/_shared/capability_result.py` |
| 工具清单与开关 | `deeptutor/tools/builtin/__init__.py`（`USER_TOGGLEABLE_TOOL_NAMES`） |
| 工具挂载规则 | `deeptutor/agents/_shared/tool_composition.py` |
| 协议与上下文 | `deeptutor/core/`（`tool_protocol.py`、`capability_protocol.py`、`context.py`、`stream.py`） |
| WebSocket 入口 | `deeptutor/api/routers/unified_ws.py` |
| CLI 入口 | `deeptutor_cli/main.py` |
| 外部智能体连接 | `deeptutor/services/subagent/`（新后端在 `registry.py` 注册，模型选项在 `models.py`） |
| 安装附加包 | `pyproject.toml` 的 `[project.optional-dependencies]` |

能力的状态文案和提示词按语言放在 `deeptutor/capabilities/prompts/{en,zh}/` 或各能力目录的 `prompts/{en,zh}/` 下。

## 前端设计规则

全项目只有一套设计：`docs/design/prototype/` 的原型和从它整理出来的 `DESIGN.md`（2026-12-27 用户确认），样式和骨架对齐 PawMaaS 控制台。不要从 git 历史里的旧原型取样式。
先读 `docs/design/README.md`、`DESIGN.md`、`docs/design/spec/information-architecture.md`、`navigation-and-layout.md` 和 `motion.md`。
按 `docs/design/spec/decisions.md` 的已确认方向执行。旧规则与最近的方向冲突时，以最近方向为准并删除旧规则。不因参考工程有某个业务入口就把它搬进学习平台。
本节为唯一工作流，`CLAUDE.md` 和 `web/AGENTS.md` 只引路，保留文件名大小写。修改规则本身要有用户明确授权。

### 原型和验收

- 先盘点入口、业务状态和差异，再改公共控件和页面。全新方向提供三个可运行方案供选择；已经选定的方向直接迭代。发现正式界面有用的功能在原型缺失，登记到 `docs/design/spec/gaps.md`，补画后再核实，不能因此删正式功能。
- 共用按钮、输入、表格、菜单、弹窗、抽屉、提示和动效只维护一套。页面组合控件，按用途安排宽度。新页面同时覆盖深浅主题、悬停、按下、键盘焦点和禁用。首次进入、刷新、重试、切换记录分开验证；修改时机同步更新动效表和设计规范。
- 根目录跑 `node docs/design/check-interaction-states.mjs` 及加 `--dark` 的版本。逐页点页签及配置里的弹层；新增入口登记在 `design-check.config.json`。改过原型再跑 `python3 docs/design/prototype/tests/run_all.py`。排除误报要核实真实点击目标并写明理由，不排除整页。
- 逐屏检查正常、加载、空、出错，检查 1440 桌面与 375 手机内容，另测 1280、1080、860、768 和 1920。检查通过不代表业务路径全覆盖。汇报实际打开的状态、剩余差异和未验项目。

**原型是界面设计的唯一源头**，根目录 `DESIGN.md` 是从原型整理出来的规范（Google DESIGN.md 格式：开头是机器可读的颜色、字号、圆角、间距、动效、组件参数，正文是用法、背景层次、宽屏、文案规则）。写界面代码时按它执行。
优先级：原型 > `DESIGN.md` > 现有代码。所有界面改动按这个流程：

1. 功能新增或修改，先在 `docs/design/prototype/` 里改原型（取值参照 `DESIGN.md`），给用户看过确认。
2. 改动涉及颜色、字号、圆角、组件样式时，同步更新 `DESIGN.md` 和 `web/app/globals.css` 的颜色变量。
3. 再改 `web/` 里的代码：颜色用 `globals.css` 的变量，不写裸色值，不用组件库的彩色（`red-600`、`amber-500`、`sky-500` 之类）；字号、圆角只用规范档位，最小 12px；全站只用 Geist，不用衬线体；主按钮和选中只用焦橙 `--primary`，不用蓝紫色表示信息或强调。
   双主题：默认跟随系统，可选浅色、深色，正式前端同步实现。新页面检查两种主题、各档宽度和减少动效，规则见 `docs/design/spec/motion.md`。
4. `DESIGN.md` 与原型对不上时以原型为准修正 `DESIGN.md`；代码与 `DESIGN.md` 对不上时改代码。
5. 界面文案按 `DESIGN.md`「Voice & Content Strategy」：空状态写「还没有…」，不写「暂无」；按钮写说明结果的动词短语，不写「确定」；新文字同时补齐 13 种语言（`web/locales/*/app.json`）。
6. 改过原型或 `DESIGN.md` 后，在 `web/` 下跑 `npm run design:check`（原型、`DESIGN.md`、代码的颜色变量逐个一致，字号圆角在档位里，产品代码不写裸色值、不用组件库彩色、不用衬线体、不用小于 12px 的字；改了取值加 `-- --write` 重新生成预览页参数和 `globals.css` 颜色变量）和 `npm run design:lint`（Google 官方格式与对比度检查；颜色未被组件引用、不可用按钮对比度、`motion` 未识别这几类提示是预期内的）。

字体随仓库分发在 `web/app/fonts/`（Geist、Geist Mono，原型共用同一批文件），构建不连外网。规范预览页是 `docs/design/prototype/design-preview.html`；目录和检查命令见 `docs/design/README.md`。

## Learning Loop Acceptance

`bash scripts/learning_e2e/run.sh` starts a throwaway stage (copied `deeptutor/`
and `web/`, synthetic data only, a scripted model from `mock_llm.py`) and drives a
real browser through the learner's main path in `scenario.mjs`: quote a passage in
chat, answer a mastery question wrong, see the mistake reach the question bank with
its objective, practise it to mastered (resolved + review evidence on the path),
and read the course page's ranked next step. Every step is checked on screen and
against the backend's records. Run it after changes to chat, mastery, practice or
courses; extend the scenario when a new link in the loop is added. The dev
frontend can drop the first send of a new mastery session (React strict mode);
the scenario retries it, production does not need to.
Run one stage at a time: with a second stage still running, the chat and
mastery steps failed on every run (2026-12-15). To compare pages that are empty
on a fresh stage, `KEEP=1 SCENARIO="$PWD/scripts/learning_e2e/showcase.mjs" bash
scripts/learning_e2e/run.sh` fills one with demo content through the API, and
`web/tests/e2e/showcase-content.audit.ts` checks it.

`bash scripts/demo/run.sh` uses the same stage to record the user-facing demos
(Chinese UI, captions, cursor) into `docs/guide/demos/`: listing → review → join
→ report, the learning loop, chat quotes and Little Tutor, favorites → notes →
Anki → calendar. `DEMO_FLOWS=loop,chat` re-records some flows. Captions must only
claim what the run verifies; regenerate after changing those screens.

## Production k3s Deployment (生产环境)

Use these fixed entry points when the user asks to inspect the deployed service:

- kubeconfig: `/Users/liuyuhua/.kube/config_k3s`
- namespace: `prod`
- Deployment: `deeptutor`
- Pod selector: `app=deeptutor`
- application container: `deeptutor`
- deployed image: `serv999.com/ghcr/izerui/deeptutor:develop`
- Kubernetes manifest: `/Users/liuyuhua/IdeaProjects/kubernetes/cluster/k3s/init/prod/deeptutor/app.yaml`

```bash
export KUBECONFIG=/Users/liuyuhua/.kube/config_k3s
kubectl -n prod get pods -l app=deeptutor
kubectl -n prod logs deploy/deeptutor --since=30m
```

### Debugging & Troubleshooting (线上调试)

Always set `KUBECONFIG` first:
```bash
export KUBECONFIG=/Users/liuyuhua/.kube/config_k3s
POD=$(kubectl -n prod get pods -l app=deeptutor -o jsonpath='{.items[0].metadata.name}')
```

Common operations:
```bash
# View recent backend logs (filter by keyword)
kubectl -n prod logs $POD -c deeptutor --since=10m | grep -i "error\|fail\|warning"

# Tail logs in real time
kubectl -n prod logs $POD -c deeptutor -f

# Check process status inside the Pod
kubectl -n prod exec $POD -c deeptutor -- ps aux

# Exec into the Pod for interactive debugging
kubectl -n prod exec -it $POD -c deeptutor -- bash

# Check a specific Python file on the Pod
kubectl -n prod exec $POD -c deeptutor -- cat /app/deeptutor/path/to/file.py

# Check frontend build on the Pod
kubectl -n prod exec $POD -c deeptutor -- cat /app/web/.next/BUILD_ID

# Restart backend only (supervisor auto-restarts)
kubectl -n prod exec $POD -c deeptutor -- bash -c 'kill $(pgrep -f uvicorn)'

# Restart frontend only
kubectl -n prod exec $POD -c deeptutor -- bash -c 'kill -9 $(pgrep -f next-server)'

# View Pod events and resource usage
kubectl -n prod describe pod $POD
kubectl -n prod top pod $POD
```

When investigating bugs reported by the user, check the Pod logs first to find backend errors, then correlate with the frontend behavior.

### Hot Deploy (热部署)

When the user says "热部署" or "hot deploy", run the hot-deploy script to push local changes to the running Pod without rebuilding the image.

```bash
# Deploy both frontend and backend
./scripts/hot-deploy.sh

# Backend only (seconds, just cp Python files + restart uvicorn)
./scripts/hot-deploy.sh backend

# Frontend only (requires local npm run build, ~1-2 min)
./scripts/hot-deploy.sh frontend
```

How it works:
- **Backend**: archive and atomically replace the complete local `deeptutor/` package, including untracked additions and local deletions, then restart uvicorn. The previous package is retained until `/health/ready` is stable and is restored automatically on failure.
- **Frontend**: intended only for application-code debugging. It compares `package.json`, lockfiles, and `next.config.*` with a content manifest embedded in the running image and refuses deployment when they differ; those changes require a Linux-targeted image build. Otherwise it builds locally, preserves the Pod's image-provided Linux `node_modules`, and replaces only `server.js`, `.next`, and `public`.
- **Combined deployment**: prepares and uploads both artifacts before changing either service. Backend and frontend backups are retained until both versions pass stable health checks; a frontend failure triggers coordinated frontend and backend rollback.
- Process manager: supervisord (PID 1), programs: `backend` (uvicorn) and `frontend` (node server.js).
