---
version: alpha
name: DeepTutor
description: 自己挑、自己学的学习平台，导师随时可问。暖灰画布上放近白面板，靠细线和很轻的阴影分层；焦橙是唯一的强调色，只表示「该点这里 / 当前选中」，成功绿和失败红只表达状态并配文字。全站一套 Geist 字体，数字等宽。左侧导航 + 顶部细栏 + 主栏，看板带右侧信息栏，列表带右侧常驻详情。浅色、深色两套主题。

colors:
  # 浅色主题。深色在下面的 theme-dark，键名一一对应，深色时整套替换；没列出的两套同值
  # 动作
  primary: "#A74F0C"
  primary-hover: "#923F00"
  primary-disabled: "#AE785A"
  on-primary: "#FFFFFF"
  brand: "#C66A28"
  # 画布与表面
  canvas: "#F1EFEC"
  surface: "#FEFDFD"
  surface-subtle: "#EFEBE6"
  surface-muted: "#ECE6E0"
  control-hover: "#E3DDD7"
  accent: "#FBEBE1"
  accent-soft: "#FCF3EE"
  # 线
  line-soft: "#E1DDD9"
  line: "#D5D0CC"
  line-input: "#D2CDC8"
  line-hover: "#C2BCB7"
  accent-line: "#E6C2AD"
  accent-line-strong: "#E5BAA1"
  filter-set-line: "#DEB49B"
  avatar-line: "#EED1C0"
  # 文字
  ink: "#1D1A18"
  ink-secondary: "#413C38"
  ink-muted: "#675E58"
  # 状态
  success: "#21763C"
  success-soft: "#DFF6E2"
  success-line: "#9ECBA6"
  warning: "#9B4805"
  error: "#BE2323"
  error-soft: "#FFE9E5"
  error-line: "#F6C3BC"
  # 科目与图表（身份色：同一科目处处同色）
  chart-orange: "#C55F1D"
  chart-coffee: "#362F2A"
  chart-honey: "#E7AA5B"
  chart-brick: "#8A4431"
  chart-other: "#E4DDD6"
  chart-bar: "#D5A687"
  # 深色表面（登录左栏、代码块、轻提示、悬停说明、未保存栏）
  surface-dark: "#1B1816"
  surface-dark-raised: "#272320"
  line-dark: "#3B3734"
  on-dark: "#EAE7E4"
  on-dark-muted: "#B1A9A3"
  on-dark-accent: "#F4B581"
  success-on-dark: "#76CF8A"
  theme-dark:
    primary: "#E0955A"
    primary-hover: "#EDAA72"
    primary-disabled: "#6E4E38"
    on-primary: "#16110E"
    brand: "#D98A4E"
    canvas: "#16110E"
    surface: "#1F1814"
    surface-subtle: "#241C18"
    surface-muted: "#2A211C"
    control-hover: "#352A23"
    accent: "#33241A"
    accent-soft: "#2A1F18"
    line-soft: "#2E2520"
    line: "#3A2F28"
    line-input: "#43372F"
    line-hover: "#54463C"
    accent-line: "#5A3D2A"
    accent-line-strong: "#6E4A31"
    filter-set-line: "#7A5236"
    avatar-line: "#5A3D2A"
    ink: "#EFE6DC"
    ink-secondary: "#D6CABE"
    ink-muted: "#A8978A"
    success: "#7BCB8E"
    success-soft: "#1C2A1F"
    success-line: "#2F5A3A"
    warning: "#E8A45C"
    error: "#F08070"
    error-soft: "#331C19"
    error-line: "#5C2D27"
    chart-orange: "#E07A3A"
    chart-coffee: "#E9DCCD"
    chart-brick: "#C0654A"
    chart-other: "#4A3F37"
    chart-bar: "#A9744F"
    surface-dark: "#110D0A"
    surface-dark-raised: "#1B1511"
  # 用户自己挑的颜色（伙伴头像、荧光笔、收藏夹、日历类别），只用来区分，不表达状态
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
  highlight:
    yellow: "#F6D77A"
    green: "#A9D3B0"
    blue: "#A9C6EC"
    pink: "#F2B1C4"
    violet: "#C9B8EE"

typography:
  display:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.3
  readout:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.02em
  page-title:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.3
  page-title-mobile:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.3
  title-lg:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.02em
  title-md:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.4
  title-dialog:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.4
  body-reading:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.85
  title-panel:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
  body-md:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  label-md:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  body-sm:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.6
  caption:
    fontFamily: "Geist, PingFang SC, Hiragino Sans GB, Source Han Sans SC, Noto Sans SC, Microsoft YaHei, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
  code:
    fontFamily: "Geist Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.65

rounded:
  xxs: 2px
  xs: 4px
  tag: 6px
  sm: 8px
  md: 10px
  lg: 12px
  xl: 16px
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  xxl: 32px
  # 骨架
  sidebar-width: 232px
  sidebar-collapsed-width: 64px
  topbar-height: 56px
  detail-width: 344px
  rail-width: 320px
  rail-width-narrow: 288px
  list-padding: 20px
  dashboard-padding: 24px
  content-max-width: 1520px
  panel-gap: 16px
  # 控件与表格
  button-height: 40px
  button-sm-height: 36px
  button-xs-height: 30px
  control-height: 36px
  icon-button-size: 36px
  tag-height: 22px
  chip-height: 30px
  sidebar-item-height: 38px
  table-head-height: 40px
  table-row-height: 48px
  # 断点
  breakpoint-sheet: 1080px
  breakpoint-drawer: 860px
  breakpoint-mobile: 640px
  mobile:
    page-x: 16px
    touch-target: 44px

motion:
  press:
    duration: 100ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  state-change:
    duration: 150ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  menu-enter:
    duration: 160ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  detail-switch:
    duration: 160ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  drawer-slide:
    duration: 220ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  tab-ink:
    duration: 240ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  dialog-enter:
    duration: 240ms
    timingFunction: cubic-bezier(0.34, 1.28, 0.64, 1)
  chart-grow:
    duration: 350ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  theme-spread:
    duration: 550ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  row-flash:
    duration: 1600ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)

components:
  page:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
  sidebar:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink-secondary}"
    width: 232px
  sidebar-item:
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 38px
    padding: 0 10px
  sidebar-item-hover:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
  sidebar-item-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
  topbar:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    height: 56px
    padding: 0 20px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 40px
    padding: 0 16px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-primary-disabled:
    backgroundColor: "{colors.primary-disabled}"
    textColor: "{colors.on-primary}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 40px
    padding: 0 16px
  button-outline-hover:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink}"
  button-ghost:
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: 40px
  button-ghost-hover:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
  button-danger:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    height: 40px
  icon-button:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.sm}"
    size: 36px
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: 36px
    padding: 0 12px
  filter-set:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: 36px
  segmented-track:
    backgroundColor: "{colors.surface-muted}"
    rounded: "{rounded.sm}"
    padding: 3px
  segmented-item-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.tag}"
    height: 30px
  tab-ink:
    backgroundColor: "{colors.primary}"
    height: 2px
  switch-on:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.full}"
    width: 36px
    height: 20px
  tag:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.tag}"
    height: 22px
    padding: 0 8px
  tag-ok:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success}"
    rounded: "{rounded.tag}"
  tag-error:
    backgroundColor: "{colors.error-soft}"
    textColor: "{colors.error}"
    rounded: "{rounded.tag}"
  tag-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary-hover}"
    rounded: "{rounded.tag}"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 16px 20px 20px
  readout-value:
    textColor: "{colors.ink}"
    typography: "{typography.readout}"
  notice:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.sm}"
    padding: 10px 14px
  table-head:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    height: 40px
  table-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    height: 48px
  table-row-hover:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink}"
  table-row-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.ink}"
  detail-pane:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    width: 344px
  progress-track:
    backgroundColor: "{colors.surface-muted}"
    rounded: "{rounded.full}"
    height: 6px
  progress-fill:
    backgroundColor: "{colors.brand}"
    rounded: "{rounded.full}"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    width: 600px
  dialog-title:
    textColor: "{colors.ink}"
    typography: "{typography.title-dialog}"
  menu:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 4px
  toast:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.on-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 11px 16px
  tooltip:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.on-dark}"
    typography: "{typography.caption}"
    rounded: "{rounded.tag}"
  message-tutor:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    padding: 9px 12px
  message-mine:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    padding: 9px 12px
  composer:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 8px 10px
  code-block:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.on-dark}"
    typography: "{typography.code}"
    rounded: "{rounded.sm}"
---

# DeepTutor 设计规范

全项目只有这一套设计。开头 `---` 之间是机器可读的正式取值，正文讲怎么用。格式遵循 Google 的 [DESIGN.md 规范](https://github.com/google-labs-code/design.md)，样式和骨架对齐 PawMaaS 控制台。

- **顺序**：原型 `docs/design/prototype/` > 本文件 > 产品代码 `web/`。对不上时，以前面的为准修后面的。
- **看得见的样例**：`docs/design/prototype/design-preview.html`，直接用原型的公共样式画出来。
- **检查**：在 `web/` 下跑 `npm run design:check`（三方取值是否一致）和 `npm run design:lint`（官方格式）。
- 入口和名字见 `docs/design/spec/information-architecture.md`，动效和反馈见 `docs/design/spec/motion.md`。

## Overview

像一张安静、信息清楚的工作台，不是花哨的学习 App，也不是冷冰冰的黑白后台。

- **一个强调色**：焦橙只回答「该点哪里」「现在选中的是哪个」。一屏只有一个实心橙按钮。
- **靠线和层次分区**：暖灰画布、近白面板、一根细线、很轻的阴影。不用大色块和渐变。
- **信息密度适中**：列表用表格，一行 48px；点一行，右侧详情栏就换成它，不弹窗、不跳页。
- **数字好读**：数字等宽，右对齐；大数字放在读数带里。
- **两套主题**：默认跟随系统，可选浅色、深色。两套一起设计、一起验收。

## Colors

取值见开头 `colors:`。不要在页面里新写相近的颜色；确实需要时先在原型里用，再补进这里。

| 名字 | 用在 |
| --- | --- |
| `primary` / `primary-hover` | 主按钮、链接、选中图标、页签下划线、开关打开、键盘焦点框 |
| `brand` | 进度条、输入框聚焦的边框、图表里要强调的那一根 |
| `canvas` | 页面底色和顶栏 |
| `surface` | 面板、表格、详情栏、输入框、弹窗、菜单 |
| `surface-subtle` | 左侧导航的底、表格行悬停、分组行、自己发的消息 |
| `surface-muted` | 控件的槽：分段、进度条、普通标签；按钮和导航项悬停 |
| `accent` | 选中的行、选中的选项、批量操作条、改动后闪一下 |
| `accent-soft` | 已设值的筛选框、提示条、改过没保存的设置行 |
| `line-soft` / `line` | 面板和行的分隔 / 控件边框 |
| `ink` / `ink-secondary` / `ink-muted` | 正文和标题 / 次一级正文 / 说明、表头、单位 |

- **状态色只表达状态，并且要配文字**：绿是完成、做对；红是失败、做错、危险操作；`warning` 是提醒和到期。没有「信息蓝」，一般提示用 `accent-soft`。
- **科目色**：高数 `chart-orange`、线代 `chart-coffee`、概率 `chart-honey`、英语 `chart-brick`、其他 `chart-other`。同一科目在圆点、图表、日历里同色。新科目按这个顺序取。
- **用户自选色**（`avatar`、`highlight`）只用来区分，不表示状态，也不用在按钮上。
- 对比度：正文和说明文字对所在底色都不低于 4.5:1。最浅的文字就是 `ink-muted`，不再按百分比调淡（`design:check` 会拦）；要更安静就减字号、减字重或不写。

## Typography

全站一套 **Geist**，中文落到苹方等系统黑体；代码、可复制的串用 **Geist Mono**。两份字体在 `web/app/fonts/`，原型和产品共用，构建不连外网。不用衬线体；公式除外，由公式排版器决定。

| 名字 | 字号 / 字重 | 用在 |
| --- | --- | --- |
| `display` | 32 / 600 | 登录页左栏标题、练习卷成绩 |
| `headline-lg` | 28 / 600 | 登录表单标题、计时、单个大数字 |
| `readout` | 26 / 600 | 读数带的数字、文档标题 |
| `page-title` | 24 / 600 | 页面标题（手机 22） |
| `title-lg` | 20 / 600 | 详情栏里的数字、对话标题 |
| `title-md` | 18 / 600 | 阅读正文里的小标题 |
| `title-dialog` | 17 / 600 | 弹窗、抽屉、详情栏标题 |
| `body-reading` | 16 / 400 | 讲义、书、写作的正文，行高 1.85 |
| `title-panel` | 15 / 600 | 面板标题 |
| `body-md` / `label-md` | 14 / 400、500 | 默认正文 / 按钮、页签、导航 |
| `body-sm` | 13 / 400 | 说明、面板里的次要信息 |
| `caption` | 12 / 400、500 | 表头、标签、时间、计数 |

- 最小 12px。放不下就删字或换行，不缩字。
- 字重只用 400、500、600；品牌字可用 700。
- 数字用 `tabular-nums`。大标题字距收紧 0.01–0.02em，正文不动。

## Layout

### 骨架

所有页面共用一个外壳（原型 `assets/shell.js`）：

- **左侧导航 232px**，可折叠到 64px。分组：学习（今天、我的学习、错题本、问导师、资料库）、发现（学习市场）、安排（日历）、作者（我做的）、管理（平台管理，只有管理员看得到）。底部是设置、折叠、账号。
- **顶部细栏 56px**：位置路径、⌘K 搜索、今日 AI 用量、问导师（⌘J）、主题、通知、头像。
- **主栏**，按用途只有三种：

| 类型 | 主栏 | 右侧 | 例子 |
| --- | --- | --- | --- |
| 列表页 | 页头、页签、筛选条、表格、分页 | 344px 常驻详情，默认显示第一行 | 我的学习、错题本、资料库、市场、平台管理 |
| 看板页 | 读数带、清单、图表 | 320px 信息栏 | 今天、日历 |
| 单栏页 | 表单或正文 | 无，或者是导师 | 设置、写作、学习现场 |

- 内容最宽 1520px，通常居中。带页签的列表从主栏左边距开始排，右侧详情出现或消失时标题、页签和列表左边缘不动。正文、表单保持阅读宽度，不随屏幕拉长。
- 浏览器标签页的标题写「正在看的东西 · 所在的页 · DeepTutor」，例如「极限第 3 关专练 · 练习卷 · DeepTutor」。页面主标题统一用 `PageTitle`，标题会跟着它走；问候语和几个页共用的标题不进标签页。
- 间距用 4 的倍数。面板之间 16px，列表页四周 20px，看板页 24px。
- **按钮位置**：页头右端是本页主按钮，左边最多两个描边按钮，其余收进「⋯」。弹窗和抽屉底部右对齐，取消在左、动作在右。

### 筛选和表格

- 常用筛选放一行，其余进「更多筛选」；已选条件列成可删的小标签。
- 点表头排序：降序、升序、恢复。表头滚到顶时停住。
- 筛选、页签、时间范围写进地址：刷新不丢，后退能退回去。

## Elevation & Depth

| 层 | 是什么 | 怎么画 |
| --- | --- | --- |
| 0 | 画布、顶栏 | `canvas` |
| 0.5 | 左侧导航 | `surface-subtle`，右边一根 `line-soft` |
| 1 | 面板、表格、详情栏 | `surface` + `line-soft` + 卡片阴影 |
| 2 | 面板里的块：分组行、引用、代码串 | `surface-subtle`，不再加阴影 |
| 3 | 菜单、弹窗、抽屉 | `surface` + `line` + 浮层阴影 |

- 三档阴影：控件 `0 1px 2px rgba(0,0,0,.05)`；卡片 `0 1px 2px rgba(40,25,10,.04), 0 4px 14px rgba(40,25,10,.04)`；浮层 `0 2px 6px rgba(40,25,10,.07), 0 14px 36px rgba(40,25,10,.12)`。深色换成更深的黑色阴影。
- 遮罩是 `surface-dark` 40%。
- 面板悬停不上移。能点的行和卡片靠底色和边框变化表示。

## Shapes

- 控件 8、面板 12、标签和分段内项 6、菜单和输入区 10、手机底部面板 16；进度条、图表柱顶 2；占位灰条 4。
- 圆形只用于头像、状态点、计数、筛选小标签、开关。按钮不做成胶囊。
- 导师的消息左上角收成 4，自己的消息右上角收成 4。

## Motion & Micro-interaction

时机表、反馈规则的完整版在 `docs/design/spec/motion.md`。原则：

- 只在五种时候动：打开页面、换条件、换一条记录、改动了一行、浮层进出。平时不动。
- 内容到了就整块出现，不逐行浮现；换条件时旧内容调淡留着，不清空。
- 展示类动效（逐字浮现、暖光、点阵）只在登录页；彩纸只在过关、做完当天清单、成绩变好时用。
- 系统或设置里开了「减少动画」，除加载占位外全部关掉。

## Voice & Content Strategy

- **语气**：平实、具体。说清楚发生了什么、接下来会怎样。称呼用「你」，不用感叹号和营销腔。
- **名字**（一个东西只用一个词）：

| 用这个 | 不用这个 |
| --- | --- |
| 今天 | 学习桌、首页、工作台 |
| 我的学习 | 我的课程、我的科目 |
| 学习路线 | 精通之路、掌握路径 |
| 书 | 书籍 |
| 错题本 | 练习、题库 |
| 练习卷 | 练习集、试卷 |
| 问导师、导师 | 聊天、机器人、AI 助手 |
| 学习伙伴 | 好友、人设 |
| 资料库 | 笔记区、书房 |
| 笔记本 | 笔记区 |
| 知识库 | 文档库 |
| 导师记得的事 | 记忆 |
| 外部助手 | 子智能体 |
| 学习市场 | 商店、广场 |
| 我做的 | 创作中心 |

- **按钮**：写点了会发生什么，例如「加入学习」「删除这份资料」。不写「确定」「提交」「OK」。
- **能撤销的直接做**，提示里给 6 秒「撤销」；**不能撤销的先确认**，写清会删掉什么、保留什么，按钮写动作本身。
- **空状态**：说明这里会出现什么，加一个下一步。写「还没有…」，不写「暂无」。
- **出错**：哪里失败、为什么、怎么办，例如「上传失败：文件超过 50MB，可以拆成几份再传」。
- **数字和时间**：一万以上写「1.8 万」，以下用千分位；数字和中文单位之间空一格；今天写「今天 14:32」，今年写「11 月 28 日」，跨年写「2026-11-08」。
- 其他 12 种语言按意思写，新文字同时补齐 13 种（`web/locales/*/app.json`）。

## Components

参数见开头 `components:`，样例见 `@docs/design/prototype/design-preview.html`。这里只写参数表达不了的规则。

### 按钮
- 高 40；工具条、面板里用 36；行内、标签旁用 30。实心橙一屏一个，其余描边或纯文字。
- 按下缩到 0.97–0.98，主按钮有涟漪。
- 禁用：实心按钮换成 `primary-disabled` 底；描边、文字、图标按钮变淡到 45%，悬停不再变化。

### 输入和选择
- 高 36（登录页 44）。聚焦：`brand` 边框加 3px 光圈。填错：红边、左右晃一下、原因写在下面、光标放回去。
- 选项多时用可打字筛选的下拉，不用原生长列表。
- 开关立即生效；要保存的设置改了哪项标哪项，底部出现「N 项没保存」。

### 分段和页签
- 分段切换同一份内容的不同看法，页签切换不同内容。选中的底块和下划线滑过去。
- 同组页面切换时保持标题和页签位置。宽屏标题行至少 40px，窄屏把当前页的操作放在页签下方，按钮换行不挤动页签。

### 表格和详情
- 选中行：`accent` 底加左侧 3px 橙线。勾选行：`accent-soft` 底，上方出现批量操作条。
- ↑ ↓ 换行，回车打开。手机上每行变成两行一张的卡片，点开从底部升起详情。

### 读数带
- 一排格子共用一个面板，格子间一根细线。标签 13、数字 26、说明 12。

### 浮层
- 菜单从触发按钮旁落下；弹窗居中；表单多时用右侧抽屉（440–560px）。
- Esc 和浏览器后退先关最上面一层。没保存就关会先问。

### 导师
- 导师的消息是白底细框，自己的消息是 `surface-subtle`。回答逐字写出，可以随时停。
- 任何页面按 ⌘J 都能从右边拉出，自动带上正在看的内容。

### 四种状态
- **加载**：真实版式不动，文字换成灰条。跨页面导航超过 180 毫秒才显示顶部 2px 进度条，同组页签和局部加载只在内容区反馈。
- **空**：图标、一句话、一个下一步。
- **出错**：说明加「重试」，重试后先回到占位。
- **没开通 AI**：入口照常显示并带锁，说清等管理员开通、现在能用什么。

## Do's and Don'ts

**要**
- 一屏一个主按钮，写清结果。
- 状态同时用颜色和文字表示。
- 深浅两套、1440 和 375 两种宽度都看过才算做完。
- 复用公共控件；新样式先进原型的公共样式，再进页面。

**不要**
- 不用蓝色、紫色表示信息或强调，不用渐变底，不用绿色当主按钮。
- 不用组件库自带的彩色（`red-600`、`amber-500` 之类），不写裸色值。
- 不用衬线体，不用小于 12px 的字，不用全大写的小标题。
- 不把能放进右侧详情的东西做成弹窗。
- 不写「暂无」「确定」。

## Responsive Behavior

| 宽度 | 变化 |
| --- | --- |
| ≤1180 | 看板右侧信息栏收到 288px |
| ≤1080 | 详情栏变成从底部升起的面板；信息栏挪到主栏下面；导航收到 200px |
| ≤860 | 导航变成抽屉，顶栏左边出现菜单按钮；搜索收成图标 |
| ≤640 | 手机：底部五个入口（今天、我的学习、错题本、问导师、资料库），表格变卡片，可点区域至少 44px，左右边距 16px |

验证宽度：1440、1280、1080、860、768、375，另看 1920。

## Iteration Guide

1. 先改原型，用到新取值时同步加进本文件开头。
2. 改动较大时给用户看过再继续。
3. 改了取值跑 `npm run design:check -- --write`，会重新生成预览页的参数和 `web/app/globals.css` 的两套颜色变量。
4. 改代码：用颜色变量，不写色值；新文字补齐 13 种语言。
5. `design:check`、`design:lint`、类型检查、单元测试、翻译检查都过，再截图看深浅两套。

## Known Gaps

- 产品代码已全部按这一套迁移；有意和原型不同的地方见 `docs/design/spec/gaps.md`。
- 第三方品牌标志、AI 生成图示的配色（`svg-theme.css`）属于别人的品牌或学习内容，不受本规范约束，例外写在 `web/scripts/check-design-tokens.mjs`。
- 用户自选的色板（任务、日历、笔记本、课程封面、伙伴头像、阅读纸色）保留原有取值，代码里用 `design:user-palette` 圈出。
- `design:lint` 的预期提示：部分颜色没被组件参数引用（线、图表、用户自选色）；不可用按钮的对比度低于 4.5:1（WCAG 对不可用控件不作要求）；`motion` 官方工具还不识别。
