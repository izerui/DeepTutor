/* 主题：在 <head> 里先跑，页面画出来之前就把 <html data-theme> 定成 light 或 dark，换页不会先闪一下另一套。
   用户选的存在 localStorage dt.theme（light / dark）；没选就跟随系统，系统切换时跟着变。
   顶栏的太阳/月亮按钮、设置里的三选一都调这里。 */
(function () {
  const KEY = "dt.theme", root = document.documentElement, sys = matchMedia("(prefers-color-scheme: dark)");
  const read = () => { try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "system"; } catch { return "system"; } };
  const listeners = [];
  function paint() {
    const m = read();
    root.dataset.theme = m === "system" ? (sys.matches ? "dark" : "light") : m;
    listeners.forEach((f) => f(m, root.dataset.theme));
  }
  function set(m) {
    try { if (m === "light" || m === "dark") localStorage.setItem(KEY, m); else localStorage.removeItem(KEY); } catch { /* 本地文件可能禁用存储 */ }
    paint();
  }
  sys.addEventListener("change", paint);
  // 别的标签页改了主题，这里同步
  addEventListener("storage", (e) => { if (e.key === KEY) paint(); });
  window.DTTheme = { mode: read, set, toggle: () => set(root.dataset.theme === "dark" ? "light" : "dark"), onChange: (f) => listeners.push(f) };
  paint();
})();
