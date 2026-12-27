/**
 * Single settings worth finding by name (⌘K): the page each is on, and other
 * words people look for it by. ``title`` is the row's own i18n key — the row is
 * found by it once its page is open.
 */
export interface SettingsItem {
  title: string;
  page: string;
  words: string;
}

export const SETTINGS_ITEMS: readonly SettingsItem[] = [
  { title: "Theme", page: "appearance", words: "dark light night colour 深色 浅色 夜间 主题 颜色" },
  { title: "Interface language", page: "general", words: "language 语言 英文 中文 日文 界面" },
  { title: "Model output language", page: "general", words: "language answer reply 语言 回答 回复 导师" },
  { title: "Text size", page: "appearance", words: "font bigger 字号 字体 大小" },
  { title: "Line spacing", page: "appearance", words: "font 行距 行高" },
  { title: "Syntax theme", page: "appearance", words: "code 代码 高亮" },
  { title: "Show line numbers", page: "appearance", words: "code 代码 行号" },
  { title: "Wrap long lines", page: "appearance", words: "code 代码 换行" },
  { title: "Recent activities", page: "starters", words: "start suggestions 对话 开场 建议" },
  { title: "Suggest my next message", page: "starters", words: "suggestions 对话 建议 下一句" },
  { title: "Background task model", page: "task-models", words: "title model 后台 模型 标题" },
  { title: "Max file size (MB)", page: "attachments", words: "upload 附件 上传 大小" },
  { title: "Backend port", page: "network", words: "port 端口" },
  { title: "Check for updates", page: "about", words: "version 版本 更新" },
];

/** Asks the settings page to bring one row into view and mark it for a moment. */
export const SETTING_PARAM = "item";

export const settingHref = (item: SettingsItem): string =>
  `/settings/${item.page}?${SETTING_PARAM}=${encodeURIComponent(item.title)}`;
