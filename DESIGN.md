---
version: alpha
name: DeepTutor
description: 学习平台的双主题原型。浅色暖灰、深色暖黑，橙色强调操作和选中状态。保留思源宋体标题、Inter Tight 正文、伙伴头像和原文对照阅读。

colors:
  # 原型和正式前端共用的双主题色板。旧顶层参数仅用于历史对照与未迁移组件。
  prototype:
    light:
      bg: "#F1EFEC"
      band: "#ECE6E0"
      card: "#FEFDFD"
      line: "#D5D0CC"
      line2: "#E1DDD9"
      inset: "#F6F3F0"
      inset-line: "#E1DDD9"
      soft: "#F8F6F4"
      hover: "#EFEBE6"
      strong: "#C2BCB7"
      disabled: "#E3DDD7"
      ink: "#1D1A18"
      text: "#413C38"
      sub: "#57504A"
      btn: "#A74F0C"
      pressed: "#923F00"
      contrast: "#FFFFFF"
      selected: "#FBEBE1"
      ring: "#C66A28"
      ok: "#21763C"
      okbg: "#DFF6E2"
      goodline: "#9ECBA6"
      warn: "#9B4805"
      warnt: "#9B4805"
      warnbg: "#FBEBE1"
      warnline: "#E6C2AD"
      bad: "#BE2323"
      badbg: "#FFE9E5"
      badline: "#F6C3BC"
      fresh: "#FCF3EE"
      leaf: "#1F4F2D"
      leafpressed: "#173C22"
      mint: "#E2F0ED"
    dark:
      bg: "#16110E"
      band: "#1B1511"
      card: "#1F1814"
      line: "#3A2F28"
      line2: "#2E2520"
      inset: "#1B1511"
      inset-line: "#3A2F28"
      soft: "#241C18"
      hover: "#2A211C"
      strong: "#54463C"
      disabled: "#352A23"
      ink: "#EFE6DC"
      text: "#D6CABE"
      sub: "#B5A598"
      btn: "#E0955A"
      pressed: "#EDAA72"
      contrast: "#16110E"
      selected: "#33241A"
      ring: "#D98A4E"
      ok: "#7BCB8E"
      okbg: "#1C2A1F"
      goodline: "#2F5A3A"
      warn: "#E8A45C"
      warnt: "#E8A45C"
      warnbg: "#33241A"
      warnline: "#5A3D2A"
      bad: "#F08070"
      badbg: "#331C19"
      badline: "#5C2D27"
      fresh: "#2A1F18"
      leaf: "#ACD6AF"
      leafpressed: "#C2E3C4"
      mint: "#34332F"
  # 动作
  primary: "#1C1C1C"
  primary-hover: "#000000"
  on-primary: "#FFFFFF"
  # 画布与表面（背景层次见正文「Elevation & Depth」）
  canvas: "#F7F6F2"
  band: "#EFEEE8"
  surface: "#FFFFFF"
  inset: "#F3F1EB"
  inset-line: "#E4E0D6"
  surface-subtle: "#FBFAF7"
  surface-muted: "#F6F5F1"
  surface-well: "#F1EFEA"
  surface-hover: "#EFEDE7"
  control-groove: "#ECEAE3"
  nav-active: "#E9E7E0"
  surface-strong: "#E3E0D8"
  focus-halo: "#ECE9E1"
  paper: "#FFFEFA"
  face: "#D9D1C1"
  # 线
  line: "#E6E3DB"
  line-soft: "#EFECE5"
  line-strong: "#D9D5CB"
  line-hover-soft: "#CFCABF"
  line-dashed: "#C9C4B8"
  line-hover: "#BDB8AC"
  control-border: "#B5B0A4"
  ring: "#9C978B"
  # 文字
  ink: "#1B1B1A"
  ink-secondary: "#3C3A35"
  ink-tag: "#4D4A43"
  muted: "#6B6860"
  faint: "#8A867C"
  placeholder: "#A29D90"
  # 状态：完成 / 正确
  success: "#3F7A57"
  success-text: "#2C5C40"
  success-soft: "#E8EFE9"
  success-surface: "#F3F7F3"
  success-line: "#CFE0D3"
  success-hover: "#DDE9DF"
  diff-add: "#EDF4EE"
  diff-add-text: "#245437"
  # 状态：提醒 / 到期
  warning: "#B7791F"
  warning-text: "#85570F"
  warning-soft: "#FBF1DE"
  warning-surface: "#FFF9EC"
  warning-line: "#E7C78C"
  warning-line-strong: "#D9BE84"
  star: "#E9B754"
  # 状态：出错 / 危险
  error: "#B4442F"
  error-text: "#8A3523"
  error-soft: "#F8E7E2"
  error-line: "#EBC5BB"
  error-border: "#D99A8B"
  error-button-line: "#E7C9C0"
  diff-del: "#FAEDEA"
  # AI 刚更新
  fresh: "#FFF6E3"
  fresh-flash: "#FCE9B8"
  fresh-tag: "#FBE7BD"
  fresh-text: "#7A4F0C"
  fresh-line: "#EBD7AE"
  # 对话
  user-bubble: "#E2E9E3"
  # 图表
  chart-good: "#7FA88D"
  chart-good-soft: "#D7E4DA"
  chart-bad: "#C9826F"
  chart-warn: "#D9A441"
  # 深色表面（代码块、阅读划词工具条）
  surface-dark: "#1F1E1C"
  surface-dark-raised: "#2A2926"
  surface-dark-hover: "#3A3833"
  line-dark: "#55524B"
  on-dark: "#EAE6DC"
  on-dark-strong: "#F2EFE7"
  code-keyword: "#E3B778"
  code-string: "#A9CFA4"
  code-comment: "#A29D90"
  # 导师与伙伴头像色块（身份色，不表达状态）
  avatar:
    coral: "#F2B49B"
    lavender: "#C8C2E8"
    wheat: "#E7D2AA"
    sage: "#CADBCF"
    mist: "#B9D0E8"
    pink: "#F4B3C3"
    camel: "#E3C59D"
    sprout: "#C9DDBD"
    oat: "#DAD3C4"
    mint: "#B8DCD6"
    peach: "#F2C6A0"
    default: "#E6E1D6"
  # 荧光笔与资料组（用户自己挑的颜色，不表达状态）
  highlight:
    yellow: "#F6D77A"
    green: "#A9D3B0"
    blue: "#A9C6EC"
    pink: "#F2B1C4"
    violet: "#C9B8EE"
    mark-yellow: "#FBEBB0"
    mark-green: "#D6ECDA"
    mark-blue: "#DCE8F8"
    mark-pink: "#F8DCE5"
    mark-violet: "#E6DDF8"
  # 分类色（日历日程类别、收藏笔记、知识图谱节点；身份色，不表达状态）
  category:
    lavender-text: "#463E7A"
    lavender-soft: "#ECE9F7"
    lavender-surface: "#F8F7FC"
    lavender-line: "#DDD7EF"
    coral-soft: "#F7D9CC"
    mint-soft: "#DCEFEC"

typography:
  display-hero:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 52px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: 0.01em
  display-number:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 1.1
  display-xl:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.01em
  display-lg:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 38px
    fontWeight: 700
    lineHeight: 1.25
  section-title:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.2
  headline-lg:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.2
  page-title:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1.2
  headline-md:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.25
  headline-sm:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.25
  title-xl:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.25
  title-lg:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.3
  title-md:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.3
  title-sm:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 19px
    fontWeight: 700
    lineHeight: 1.2
  card-title:
    fontFamily: "Noto Serif SC, Songti SC, STSong, serif"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
  body-xl:
    fontFamily: "Inter Tight, PingFang SC, system-ui, sans-serif"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.6
  body-lg:
    fontFamily: "Inter Tight, PingFang SC, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.8
  body-md-plus:
    fontFamily: "Inter Tight, PingFang SC, system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.6
  body-md:
    fontFamily: "Inter Tight, PingFang SC, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Inter Tight, PingFang SC, system-ui, sans-serif"
    fontSize: 13.5px
    fontWeight: 400
    lineHeight: 1.55
  label-md:
    fontFamily: "Inter Tight, PingFang SC, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.45
  label-sm:
    fontFamily: "Inter Tight, PingFang SC, system-ui, sans-serif"
    fontSize: 12.5px
    fontWeight: 400
    lineHeight: 1.45
  caption:
    fontFamily: "Inter Tight, PingFang SC, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
  code:
    fontFamily: "SF Mono, ui-monospace, Menlo, monospace"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.65

rounded:
  tag: 6px
  xxs: 3px
  xs: 5px
  sm: 8px
  md: 10px
  lg: 12px
  xl: 14px
  2xl: 16px
  3xl: 18px
  4xl: 22px
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  xxl: 28px
  section: 48px
  page-x: 36px
  topnav-height: 60px
  sidebar-width: 232px
  desktop-min-width: 1280px
  mobile:
    page-x: 18px
    touch-target: 44px

motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease
  menu-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: ease-out
  panel-slide:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.32, 0.72, 0, 1)
  check-pop:
    duration: 350ms
    delay: 0ms
    timingFunction: ease-out
  fresh-flash:
    duration: 1200ms
    delay: 0ms
    timingFunction: ease-out
  spinner:
    duration: 800ms
    delay: 0ms
    timingFunction: linear

components:
  page:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
  band-section:
    backgroundColor: "{colors.band}"
    padding: 48px 36px
  top-nav:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.muted}"
    height: 60px
  nav-item:
    textColor: "{colors.muted}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: 36px
    padding: 0 14px
  nav-item-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.ink}"
  nav-item-active:
    backgroundColor: "{colors.nav-active}"
    textColor: "{colors.ink}"
  side-nav-item:
    textColor: "{colors.prototype.light.text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: 38px
  side-nav-item-active:
    backgroundColor: "{colors.prototype.light.card}"
    textColor: "{colors.prototype.light.ink}"
    rounded: "{rounded.sm}"
  button-primary:
    backgroundColor: "{colors.prototype.light.btn}"
    textColor: "{colors.prototype.light.contrast}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: 40px
    padding: 0 16px
  button-primary-hover:
    backgroundColor: "{colors.prototype.light.pressed}"
    textColor: "{colors.on-primary}"
  button-small:
    backgroundColor: "{colors.prototype.light.btn}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: 36px
    padding: 0 12px
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: 40px
  button-ghost-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.ink}"
  button-ok:
    backgroundColor: "{colors.success}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    height: 40px
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.error}"
    rounded: "{rounded.sm}"
    height: 40px
  button-disabled:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
  icon-button:
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    size: 30px
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: 36px
    padding: 0 12px
  text-input-error:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  segmented-track:
    backgroundColor: "{colors.control-groove}"
    rounded: "{rounded.sm}"
    padding: 3px
  segmented-item-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tag}"
    height: 30px
  tag:
    backgroundColor: "{colors.control-groove}"
    textColor: "{colors.ink-tag}"
    typography: "{typography.caption}"
    rounded: "{rounded.tag}"
    height: 22px
    padding: 0 8px
  tag-ok:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success-text}"
    rounded: "{rounded.tag}"
  tag-warn:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning-text}"
    rounded: "{rounded.tag}"
  tag-bad:
    backgroundColor: "{colors.error-soft}"
    textColor: "{colors.error}"
    rounded: "{rounded.tag}"
  tag-dark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.tag}"
  fresh-tag:
    backgroundColor: "{colors.fresh-tag}"
    textColor: "{colors.fresh-text}"
    rounded: "{rounded.full}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 18px 20px
  card-large:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.3xl}"
    padding: 20px
  inset-block:
    backgroundColor: "{colors.inset}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 12px 14px
  market-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.3xl}"
    padding: 20px
  list-item-hover:
    backgroundColor: "{colors.prototype.light.hover}"
    rounded: "{rounded.sm}"
  # 会话列表，不使用内容选中条
  list-item-active:
    backgroundColor: "{colors.prototype.light.card}"
    textColor: "{colors.prototype.light.ink}"
    rounded: "{rounded.sm}"
  content-item-active:
    backgroundColor: "{colors.prototype.light.selected}"
    textColor: "{colors.prototype.light.ink}"
  content-item-active-dark:
    backgroundColor: "{colors.prototype.dark.selected}"
    textColor: "{colors.prototype.dark.ink}"
  content-selection-bar:
    backgroundColor: "{colors.prototype.light.btn}"
    width: 3px
    rounded: "{rounded.full}"
  content-selection-bar-dark:
    backgroundColor: "{colors.prototype.dark.btn}"
    width: 3px
    rounded: "{rounded.full}"
  banner-ok:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success-text}"
    rounded: "{rounded.xl}"
    padding: 12px 16px
  banner-warn:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning-text}"
    rounded: "{rounded.xl}"
    padding: 12px 16px
  banner-info:
    backgroundColor: "{colors.inset}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 12px 16px
  progress-track:
    backgroundColor: "{colors.control-groove}"
    rounded: "{rounded.full}"
    height: 6px
  progress-fill:
    backgroundColor: "{colors.success}"
    rounded: "{rounded.full}"
  toast:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
  modal:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.3xl}"
    width: 520px
    padding: 26px 28px
  modal-title:
    textColor: "{colors.ink}"
    typography: "{typography.title-lg}"
  menu:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 6px
  ask-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.3xl}"
    padding: 14px 16px
  quick-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 34px
  user-bubble:
    backgroundColor: "{colors.user-bubble}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    padding: 10px 14px
  quiz-card:
    backgroundColor: "{colors.inset}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 14px 16px
  quiz-option:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  quiz-option-correct:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success-text}"
    rounded: "{rounded.md}"
  quiz-option-wrong:
    backgroundColor: "{colors.error-soft}"
    textColor: "{colors.error}"
    rounded: "{rounded.md}"
  fresh-section:
    backgroundColor: "{colors.fresh}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
  code-block:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.on-dark}"
    typography: "{typography.code}"
    rounded: "{rounded.lg}"
    padding: 14px 16px
  reader-toolbar:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.on-dark-strong}"
    rounded: "{rounded.lg}"
  reader-page:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body-lg}"
  user-face:
    backgroundColor: "{colors.face}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.full}"
    size: 34px
  tutor-avatar:
    backgroundColor: "{colors.avatar.lavender}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: 32px
---

# DeepTutor 设计规范

本文件是界面的设计规范。开头 `---` 之间是机器可读的设计参数（颜色、字号、圆角、间距、动效、组件），是正式取值；正文解释怎么用。格式遵循 Google 的 [DESIGN.md 规范](https://github.com/google-labs-code/design.md)，参考了 [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) 里的范例。

- **原型说了算**：顺序是「原型 > DESIGN.md > 代码」。改设计时先改原型 `docs/design/prototype/` 并给用户看过确认，再同步本文件，最后改产品代码 `web/`。本文件和原型对不上时，以原型为准修正本文件。
- **可视化预览**：`docs/design/prototype/design-preview.html` 把全部色板、字号、圆角和常用组件排在一页上，色板部分由脚本从本文件生成。
- **检查**：在 `web/` 下运行 `npm run design:check`（原型、预览页、代码和本文件是否一致）和 `npm run design:lint`（Google 官方格式检查）。
- 原型目录说明见 `docs/design/README.md`；历次决定见 `docs/design/records/`。

## Overview

DeepTutor 是一个陪人学习的平台：聊天提问、按课程学、读书划重点、做练习、在学习市场找资料。界面要像一张安静的书桌——

- **正式前端迁移中**：`colors.prototype.light` 和 `colors.prototype.dark` 为共用色板。`web` 下的 `npm run design:check -- --write` 会同步预览页和 `globals.css` 的双主题变量。原有顶层色值和下文未迁移的白底、黑字描述仅对应旧版。
- **暖灰和暖黑**：按钮、卡片、浮层使用三档阴影。橙色表示操作和选中，绿色表示完成，琥珀表示提醒，红色表示错误。头像、荧光笔和封面不随主题反色。
- **衬线标题**：大标题、卡片名、统计数字用思源宋体，正文用 Inter Tight（英文和数字）+ 苹方（中文）。
- **对话为中心**：聊天页左边是对话列表，中间是对话，相关的卡片（随堂检测、引用、工具结果）在对话里或旁边更新。
- **导师有脸**：每个导师和伙伴是一个带两只眼睛的圆形色块（`TutorFace`），只作装饰，含义写在旁边的文字里。
- **界面主题**：默认跟随系统。顶栏快速切换；账号菜单和设置的外观页可恢复跟随系统。阅读器纸色独立于全局主题。

## Colors

全部颜色见开头 `colors:`。不要在页面里新写相近的暖灰色值；需要新颜色时先在原型里用、确认后补进这里。

### 动作与画布
- 原型用 `btn`、`contrast`、`pressed` 表示主操作、按钮文字和悬停色。
- `canvas` 页面底色（第 0 层）；`band` 色带，比底色深一点的分区背景，例如主页「今天该做的」。
- `surface` 白：卡片、面板、弹窗、菜单（第 1 层）。

### 表面层次（从浅到深）
- `surface-subtle` 白卡片上需要极轻区分的底（表格斑马纹、日历今天）。
- `surface-muted` 页面上的次级区域（回复、引用的底）。
- `inset` 卡片里的块（第 2 层）：引用、公式框、工具摘要、统计块、随堂检测、推荐提示。边框用 `inset-line`。
- `surface-well` 图标底、头像占位、浅凹槽。
- `surface-hover` 列表和按钮的悬停底。
- `control-groove` 分段切换、进度条的底槽，也是普通标签的底。
- `nav-active` 顶部导航选中底。
- `surface-strong` 不可用按钮的底、较重的悬停底。
- `focus-halo` 输入框聚焦时外圈 3px 光晕。
- `paper` 阅读器里书页的纸色。
- `face` 用户头像底色。

### 线
- `line` 默认边框；`line-soft` 卡片内分隔线。
- `line-strong` 较重的分隔、空心图形描边；`line-hover-soft` 卡片悬停边框。
- `line-dashed` 虚线框（新建、拖放区）；`line-hover` 悬停时加深的边框；`control-border` 复选框、单选框外框。
- `ring` 聚焦时的边框色。

### 文字
- `ink` 正文和标题；`ink-secondary` 次一级的正文（卡片说明）；`ink-tag` 标签文字和图标。
- `muted` 次要说明；`faint` 更弱的辅助信息；`placeholder` 输入框占位文字、不可用日期。
- 说明文字（原型 `sub`，代码 `--muted-foreground`）对页面底色和卡片都保持约 7:1：浅色 `#57504A`，深色 `#B5A598`。2026-12-22 从约 5.5:1 加深，因为 12–13px 的说明字多、成片时显得发灰。

### 状态色（只表达状态）

| 状态 | 主色（图标、圆点、描边） | 浅底上的文字 | 浅底 | 更浅的面 | 细线 |
| --- | --- | --- | --- | --- | --- |
| 完成 / 正确 | `success` | `success-text` | `success-soft` | `success-surface` | `success-line` |
| 提醒 / 到期 | `warning` | `warning-text` | `warning-soft` | `warning-surface` | `warning-line` |
| 出错 / 危险 | `error` | `error-text` | `error-soft` | — | `error-line` |

- 输入框出错用 `error-border` 边框 + `error-soft` 光晕；危险按钮是白底红字，边框 `error-button-line`。
- 改动对比：新增 `diff-add` / `diff-add-text`，删除 `diff-del` / `error-text`。
- 评分星星用 `star`。
- **没有「信息蓝」**。一般性提示用第 2 层的 `inset` 底加 `ink` 文字；「进行中」「生成中」用琥珀。

### AI 刚更新
AI 刚改过的区块用 `fresh` 暖黄底，出现时用 `fresh-flash` 闪一下；「刚更新」标签用 `fresh-tag` 底、`fresh-text` 字；边框用 `fresh-line`。

### 对话
用户消息是 `user-bubble` 淡绿气泡；导师消息不加气泡。

### 图表
掌握度、正确率等图表的柱和条用 `chart-good`（好）、`chart-bad`（差）、`chart-warn`（一般），浅色背景条用 `chart-good-soft`。比状态色更柔和，因为面积大。

### 深色表面
代码块、阅读划词工具条用 `surface-dark`；上面的按钮悬停用 `surface-dark-hover`，深色块里再分一层用 `surface-dark-raised`，分隔线 `line-dark`，文字 `on-dark` / `on-dark-strong`。代码高亮只用 `code-keyword`、`code-string`、`code-comment` 三色。

### 身份色
- **头像色**（`avatar.*`）：每个导师、伙伴固定一种，处处一致。
- **荧光笔与资料组**（`highlight.*`）：用户自己挑的颜色。笔的色板用 `yellow` 等，划在文字上的底色用 `mark-*`。
- **分类色**（`category.*`）：日历的日程类别、收藏的笔记、知识图谱节点。

身份色只用来区分，不要拿来表示状态，也不要用在按钮上。

## Typography

### 字体
- **衬线**：`"Noto Serif SC", "Songti SC", "STSong", serif`。思源宋体 700 随仓库分发（`web/app/fonts/`，按字切成 101 片，一页只下载用到的几片），原型和产品用同一批文件。
- **无衬线**：`"Inter Tight", "PingFang SC", system-ui, -apple-system, "Helvetica Neue", sans-serif`。Inter Tight 只含拉丁字母，负责英文和数字；中文落到苹方。同样随仓库分发。
- **等宽**：`"SF Mono", ui-monospace, Menlo, monospace`。
- 日文、韩文界面在产品里另有字体栈（`web/app/globals.css` 的 `:lang(ja)` / `:lang(ko)`），衬线、无衬线的分工不变。

### 层级

| 名字 | 字号 | 字体 | 用在 |
| --- | --- | --- | --- |
| `display-hero` | 52px | 衬线 | 主页大标题 |
| `display-number` | 48px | 衬线 | 成绩、分数等大号数字 |
| `display-xl` | 44px | 衬线 | 首页、登录、市场的页头大字 |
| `display-lg` | 38px | 衬线 | 书籍、内容详情的标题 |
| `section-title` | 36px | 衬线 | 区块大标题（「今天该做的」「学习市场新上架」） |
| `headline-lg` | 32px | 衬线 | 个人页、笔记标题 |
| `page-title` | 30px | 衬线 | 页面标题（产品：窄于 640px 时 28px，否则 32px） |
| `headline-md` / `headline-sm` | 28 / 26px | 衬线 | 次级大标题、统计数字 |
| `title-xl` / `title-lg` | 24 / 22px | 衬线 | 个人名片、弹窗标题 |
| `title-md` / `title-sm` | 20 / 19px | 衬线 | 面板标题 |
| `card-title` | 18px | 衬线 700 | 卡片标题 |
| `body-xl` | 17px | 无衬线 | 强调正文 |
| `body-lg` | 16px | 无衬线 | 阅读正文、手机端正文 |
| `body-md-plus` | 15px | 无衬线 | 弹窗、登录页说明 |
| `body-md` | 14px | 无衬线 | 默认正文，行高 1.55 |
| `body-sm` | 13.5px | 无衬线 | 紧凑正文 |
| `label-md` | 13px | 无衬线 | 小按钮、表单标签 |
| `label-sm` | 12.5px | 无衬线 | 次要说明 |
| `caption` | 12px | 无衬线 | 时间、计数、标签文字 |

### 原则
- **最小 12px**。不用 10–11.5px 的小字；地方不够就删字或换行，不缩字。
- 字号只用上表的档位。
- 衬线只用于标题、卡片名和大号数字，正文和按钮一律无衬线。
- 数字较多的地方（表格、统计）可以用 `font-variant-numeric: tabular-nums` 对齐。

## Layout

### 骨架
- **主导航**：左侧 208px，三组，每个去处只出现一次：学习桌、我的学习、学习市场；学习方式（书籍、精通之路、练习、沉浸式阅读）；我的资料（笔记、知识库）。底部是学习日历、设置，管理只向管理员展示。学习者可以在「学习方式」旁的自定义里隐藏某种方式。第三层工作台（聊天、读书、精通会话、阅读、笔记编辑）收成 60px 图标栏；浏览页也可以手动收起。手机切到底栏：学习桌、在学、问导师、市场、菜单（菜单打开完整左栏），学习方式放到学习桌首屏。「我的学习」的几页（概览、我的课程、我的科目、学习报告）在进入该区域时于左栏缩进展开。64px 页头放当前位置、搜索（⌘K）、配色、通知、问导师与账号。账号菜单放个人资料、学习空间、子智能体、设置、配色、退出。完整规则见 `docs/design/spec/navigation-and-layout.md`。
- **对话列表**：只在聊天页左侧出现。
- **左侧栏**（管理、学习空间、设置等）：宽 220–240px，右侧细线；导航项高 38px、圆角 8px、字重 500。选中项用面板底色和轻阴影，图标变橙，文字用正文色。
- **页面标题区**：标题和说明在左，操作按钮靠右，底边对齐。
- **学习桌**：续学横幅在顶；下面左边「开始新的学习」，右边「今天」；再往下是公告、学习市场新上架、收藏更新、最受欢迎。

### 间距
- 元素之间的间隔用 4 的倍数档位（`spacing` 的 xxs–xxl）。
- 组件外框要落在规范尺寸上（按钮 40/32px、输入框 38px、标签 22px），内边距可以为了凑整用奇数。
- 页面左右留白 36px（手机 18px），色带区上下 48px。

### 宽屏
全部铺满，以学习市场为准（2026-12-02 定稿，取代同日的「三档居中」和「按用途定宽」）。

- **外框照聊天页**：顶栏铺满；带侧栏的页面侧栏贴屏幕左边、宽度不变。
- **内容区铺满**：不设最大宽度，左右只留页面边距 `page-x` 36px（手机 18px），和学习市场一致。各页不再各自加边距。
- **卡片网格**：按内容区宽度加列，屏幕越宽列越多，卡片本身不拉长；卡片少时宽度不变，右边留空。
- **不随屏幕变宽的**：正文、说明文字、表单、输入框、聊天消息，在各自的位置保持阅读宽度。
- **工作台类保持原有分栏**：聊天、阅读、笔记、科目页；日历铺满整屏。
- 验证宽度：1280、1440、1920、2560。
- 原型里：页面边距用 `base.css` 的 `--page-gutter`（36px）。
- 产品里：页面外框 `FeaturePage` / `PageContainer` 铺满，边距 `px-6 md:px-9`；卡片网格 `pageGridClass` 按内容区宽度加列（≥1280、≥1400、≥1760、≥2160 各加一档）。

## Elevation & Depth

背景按层交替，每一层都要和外面那层分得出来：

| 层 | 是什么 | 颜色 |
| --- | --- | --- |
| 0 | 页面底色；分区色带 | `canvas`；`band` |
| 1 | 卡片、面板、弹窗 | `surface`（白） |
| 2 | 卡片里的块：引用、公式框、工具摘要、统计块、随堂检测、推荐提示 | `inset` |
| 3 | 第 2 层块里的按钮、选项等控件 | 回到 `surface`（白） |

- 相邻两层不能同色，也不能只差一点点。例如不能在白卡片里放 `surface-subtle` 这种几乎看不出的颜色当一块。
- 同一层并排的块靠边框区分。例如白面板上的白色输入框，用边框分开。
- 例子：主页「今天该做的」是色带（0）上的内容面板（1），左侧清单是第 2 层。当前任务使用 `content-item-active` 和独立的 `content-selection-bar`，深色用对应的 `-dark` 参数。上下各留 8px，不沿外框弯曲。
- **三档阴影**：按钮和输入框用控件阴影 `--shadow-control`；卡片、统计格和提问框用卡片阴影 `--shadow-card`，边框改用较浅的 `line2`；可点卡片悬停、菜单、弹出层和弹窗用浮层阴影 `--shadow-raised`，可点卡片同时上移 2px。弹窗遮罩 `rgba(27,27,26,.28)`。浅色阴影是暖棕色，深色主题改用更深的黑色阴影，取值见 `web/app/globals.css`。
- 产品里：卡片里的块直接写 `bg-[var(--inset)]`。`globals.css` 有一条全局规则：白卡片里用了页面底色 `bg-[var(--background)]` 的块，自动换成第 2 层颜色。

## Shapes

- 圆角只用 `rounded` 的档位：3（进度条、图表柱）、5（小色块）、8（小图标底）、10（输入框、选项）、12（块、代码块）、14（提示条、菜单、小卡片）、16（卡片）、18（大卡片、弹窗、市场卡片）、22（登录大卡片）。
- 原型控件和导航 8px，标签 6px，通用卡片 12px。头像和发送按钮保留圆形。
- 圆形（头像、圆点）用 `50%`。
- 用户气泡右下角收小：`14px 14px 4px 14px`。

## Motion & Micro-interaction

双主题原型以 `docs/design/spec/motion.md` 为准。下表保留迁移前的参数供对照。

| 名字 | 时长 | 用在 |
| --- | --- | --- |
| `state-change` | 150ms | 悬停、选中、颜色变化 |
| `menu-enter` | 180ms | 菜单、下拉出现 |
| `surface-enter` | 250ms | 新卡片、新消息淡入上移 |
| `panel-slide` | 300ms | 侧面板滑出、对话栏让位（两者共用同一时长和曲线） |
| `check-pop` | 350ms | 勾选、答对时的小弹跳 |
| `fresh-flash` | 1200ms | AI 刚更新的区块闪一下 |
| `spinner` | 800ms | 加载转圈 |

- 学习内容不做装饰性循环。课时、设置和引用切换只淡入 160ms，重选不重播。精通对话仅新增消息入场。学习桌静态呈现学习意图、续学位置和今日复习。扫光限定在登录页提交按钮。
- 用户系统设置了减少动效时，侧面板等滑动直接到位（产品里 `--viewer-dur: 0ms`）。

## Voice & Content Strategy

- **语气**：平实、具体，像一位耐心的老师。说清楚发生了什么、接下来会怎样；不用感叹号，不用营销腔（「强大」「一键搞定」），不卖萌。称呼用「你」，不用「您」。
- **说结果，不说操作**：「加入后，这门课会出现在你的科目和练习里。」而不是「点击加入按钮即可加入」。
- **术语**（一个概念只用一个词）：

| 用这个 | 不用这个 | 说明 |
| --- | --- | --- |
| 导师 | 机器人、Bot、AI 助手 | 陪学的那个角色 |
| 伙伴 | 好友、机器人 | 可以单聊、组群讨论的智能角色 |
| 学习市场 / 市场 | 商店、广场 | |
| 课程、课时 | 课堂、章节课 | |
| 练习集 | 题库、试卷 | 「题库」只指知识库里的题目来源 |
| 知识库 | 资料库、文档库 | 上传资料、建索引供导师检索 |
| 随堂检测 | 小测验、Quiz | 对话里出的题 |
| 掌握 / 待复习 | 熟练度、复习队列 | |

- **按钮**：写说明结果的动词短语——「加入」「开始学习」「删除这本书」「用这些资料」「改角色」。不用「确定」「OK」「提交」这类空泛词；取消就写「取消」。
- **危险操作**：确认框写清会删除什么、保留什么，例如「会删除这本书和里面的 12 条笔记。原始资料保留在知识库里。」按钮直接写动作。
- **空状态**：说明这里会出现什么 + 一个直接的下一步，例如「还没有笔记。读书或聊天时划一句话，就会出现在这里。」统一用「还没有…」，不用「暂无…」「暂无数据」。
- **出错**：说清哪里失败、原因、下一步，例如「上传失败：文件超过 50MB。可以拆成几份再传。」
- **数字、日期、单位**：
  - 时间：今天写「今天 14:32」，昨天写「昨天」，今年更早写「11 月 28 日」，跨年和表格里写「2026-11-08 14:32」；一分钟内写「刚刚」。
  - 大数：一万以上写「1.8 万」，以下用千分位「1,280」。
  - 数字和中文单位之间留一个空格：「12 题」「3 节」；百分号连写「75%」。
  - 全角中文标点；引用界面上的按钮或名称用「」。
- 其他 12 种语言按同样的意思写，不逐字翻译；新文字要同时补齐 13 种语言（`web/locales/*/app.json`）。

## Components

组件的正式样式在开头 `components:` 参数里，可视化样例在 `@docs/design/prototype/design-preview.html`，真实页面里的用法见对应原型页。下面补充参数表达不了的规则。

### 按钮 → `@docs/design/prototype/design-preview.html#button`
- 主操作取 `--leaf`（正式前端变量 `--action`），导航选中也用它。橙色保留给文字链接、内容定位、提醒和焦点。高 40px，左右 16px，14px 字重 500。一页只有一个主按钮，放在标题行右侧；次要按钮在它左边；更多操作收进 ⋯；列表行的操作放进行尾 ⋯。
- 小按钮高 36px、14px；次要按钮使用内容表面和 `line` 边框；危险按钮红字；完成后「去下一步」可以用绿色按钮 `button-ok`。
- 图标按钮 30px 圆形，无底色，悬停 `surface-hover`。
- 不可用：实心和带边框的按钮换成 `disabled` 底、`muted` 字，不整体变半透明；纯文字按钮只调淡文字。鼠标和键盘都不能触发。
- 按下：按钮缩小到 97%，实心操作按钮 98%；整行列表项不缩放。键盘焦点统一为 2px 橙色描边，外移 2px。

### 输入 → `@docs/design/prototype/design-preview.html#input`
- 输入框、下拉选择框高 36px、圆角 8px，聚焦橙边和 3px 光圈。多行输入框圆角 8px。
- 学习桌输入框使用内容表面，12px 圆角。上方选择学习意图，底部工具随意图变化，主按钮写明结果。

### 标签与分段 → `@docs/design/prototype/design-preview.html#tag`
- 标签 22px 高、12px 字；中性用 `control-groove` 底，状态用对应浅底深字，描边款白底 `line` 边框。
- 分段切换：3px 内边距，选项 30px 高，选中项使用内容表面、字重 500、轻阴影。

### 卡片与块 → `@docs/design/prototype/design-preview.html#card`
- 通用卡片和市场卡片使用内容表面、12px 圆角和细阴影。可点卡片悬停时浮起 2px。
- 卡片里的块用 `inset`，见「Elevation & Depth」。
- 市场卡片：头像、类型标签、衬线标题、作者、两行简介、学习人数和评分、「加入 / 开始学习」+「详情」。

### 列表与导航 → `@docs/design/prototype/design-preview.html#list`
- 导航、聊天和伙伴会话选中用面板底色与轻阴影，不加竖条。阅读双行项约 54px 高，选中时资料图标变橙。
- 阅读资料、书籍章节和页码、笔记目录、聊天引用、今日任务、科目、课程和课时选中时使用主题橙色底，左侧独立绘制 3px 宽的直条，上下各留 8px，两端微圆，不沿卡片圆角弯曲。标题保持原字重和正文色。未选中项悬停只变底色。表格选中行保留通高标记。
- 日历选中日期用主色实底，今天用细圈，非当月日期仍须可读。知识库引擎为单选控件，使用强调色细边和选中底色，不使用列表竖条。
- 主导航项选中使用浅绿底与深绿色文字（深色主题反转明度），字重 600。

### 状态反馈 → `@docs/design/prototype/design-preview.html#feedback`
- 提示条 14px 圆角，内边距 12px 16px，分 ok / warn / info 三种；info 用 `inset` 底，不用蓝色。
- 勾选圈、进度条、转圈、轻提示（底部居中）。

### 浮层 → `@docs/design/prototype/design-preview.html#overlay`
- 弹窗使用面板底色、12px 圆角，宽 520px（内容多时加宽），内边距上下 26px、左右 28px；标题衬线 22px；底部按钮靠右，「取消」在左、动作在右。打开时焦点进入弹窗，Tab 不离开弹窗，关闭时返回仍在页面上的触发按钮。

### 对话与学习 → `@docs/design/prototype/design-preview.html#chat`
- 用户消息淡绿气泡，导师消息不加气泡、左侧有头像。
- 随堂检测卡片是第 2 层，选项白色；答对变 `success-soft`，答错变 `error-soft`。
- 引用、工具摘要放在 `inset` 块里。

### 书页里的插图、交互与动画 → `@docs/design/prototype/book-read.html`
- 插图、交互页不加外框卡片：限宽居中（约 560px），图注 12px 常规字、居中在下；章节目录用说明的第一句命名。
- 动画讲解（2026-12-16 选定）：16:9 播放器（`soft` 底、细边框、12px 圆角），播放时字幕在画面下方，右下角显示时间、底边是进度条；下面一行图注，再列带时间点的要点，点要点跳到那里，正在播的要点用 `success-soft` 底。

### 头像 → `@docs/design/prototype/design-preview.html#avatar`
- 色块 + 两只眼睛，五种眼睛样式（圆点、胶囊、白眼、圆眼、侧眼），颜色取自头像色板。
- 用户头像是 `face` 底加名字最后一个字。

## Do's and Don'ts

**要**
- 用开头参数里的颜色名和字号档位；产品代码里用对应的颜色变量。
- 卡片里的块用第 2 层颜色，让层次一眼分得出来。
- 状态同时用颜色和文字 / 图标表达，不只靠颜色。
- 按钮写清会发生什么。
- 宽屏时让卡片网格加列，而不是拉宽卡片。

**不要**
- 不用蓝色、紫色表示信息或强调，不用渐变。
- 不用通用组件库的鲜艳颜色（如 Tailwind 的 `red-600`、`amber-500`、`emerald-500`）。
- 不用小于 12px 的字。
- 不给卡片另配阴影，统一用卡片阴影；明确不要阴影的地方写 `shadow-none`。
- 不写「暂无…」「确定」。
- 不在白卡片里放几乎看不出差别的底色。

## Responsive Behavior

- 桌面按 1280px 起设计；窄于 768px 切换成手机布局（原型 `mobile.html`）。
- 手机端：页面左右 18px；正文 16px；可点区域至少 44px；顶部导航换成底部标签栏。
- 页面标题窄于 640px 时 28px。
- 宽屏规则见「Layout · 宽屏」。

## Iteration Guide

1. **先改原型**：在 `docs/design/prototype/` 里改，用到新颜色、新字号时同步加进本文件开头的参数。
2. **给用户看**：改动较大时做改前改后对比，确认后再继续。
3. **同步本文件**：参数和正文都要更新；运行 `npm run design:check -- --write` 重新生成预览页的参数块。
4. **改代码**：`web/app/globals.css` 的颜色变量和本文件一致；页面里用颜色变量，不写色值。
5. **检查**：`npm run design:check` 和 `npm run design:lint` 都要通过，再加上类型检查、单元测试、翻译一致性检查，并在测试环境里截图看过。

## Known Gaps

- **代码检查管到的范围**：颜色、字号（含 CSS）、组件代码里的圆角类名、「暂无」「确定」。`rgb()` 写法的颜色只查是否蓝紫色（色相 190°–300°）。CSS 文件里的 `border-radius`、随文字缩放的 `em` 字号还不查。
- **规范外颜色的两类例外**（`web/scripts/check-design-tokens.mjs` 里写明）：
  - 第三方品牌标志（聊天渠道、AI 厂商）和 AI 生成图示的配色坡道（`svg-theme.css`），属于别人的品牌或学习内容；
  - 用户自己挑的色板保留原有取值，代码里用 `design:user-palette` 注释圈出：任务颜色、日历颜色、笔记本颜色、课程封面、头像与伙伴头像底色、笔记文字颜色、笔记页头封面、阅读器的护眼 / 夜间纸色。其中几套默认色（笔记本默认靛蓝、日历默认蓝）仍是蓝紫色，原型里也没有对应页面，以后要统一时先在原型里画。
- 阅读器的护眼、夜间纸色是产品已有功能，原型没有画，规范只登记为用户自选色板。
- 官方检查（`npm run design:lint`）0 个错误，有三类预期内的提示：
  - 约 70 个颜色「没被组件引用」：边框色、身份色、图表色、深色表面等在组件参数里表达不了，用法写在正文里；
  - 不可用按钮的文字对比度 4.22:1，低于 4.5:1。WCAG 对不可用控件不作要求，保留；
  - `motion` 参数官方工具还不识别。
- 原型里还有少量早期页面遗留的样式类（来自参考原型，当前页面没用到），以后清理。
- Windows 上的字体效果没有实际核实过（字体已打包，按理和 Mac 一致）。
- 正式界面已启用双主题；色板一致不代表每个页面的独立控件、弹层、图表都已逐项验收，进度见 `docs/design/spec/gaps.md`。
