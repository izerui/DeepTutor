/* 主题：在 <head> 里先跑，页面画出来之前就把 <html data-theme> 定成 light 或 dark，换页不会先闪一下另一套。
   用户选的存在 localStorage dt.theme（light / dark）；没选就跟随系统，系统切换时跟着变。
   顶栏按钮按「跟随系统 → 浅色 → 深色」轮换，设置里是三选一，都调这里。
   set(偏好, 按钮)：传了按钮时，新主题从按钮处圆形扩散铺满（View Transitions；不支持的浏览器或减少动态效果时直接换）。 */
(function () {
  const KEY = "dt.theme", root = document.documentElement, sys = matchMedia("(prefers-color-scheme: dark)");
  const read = () => { try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "system"; } catch { return "system"; } };
  const resolve = (m) => (m === "system" ? (sys.matches ? "dark" : "light") : m);
  const listeners = [];
  function paint() { root.dataset.theme = resolve(read()); listeners.forEach((f) => f(read(), root.dataset.theme)); }
  function set(m, from) {
    const change = () => { try { if (m === "light" || m === "dark") localStorage.setItem(KEY, m); else localStorage.removeItem(KEY); } catch { /* 本地文件可能禁用存储 */ } paint(); };
    if (resolve(m) === root.dataset.theme || !from || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
    const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    root.style.setProperty("--vt-x", x + "px"); root.style.setProperty("--vt-y", y + "px");
    root.style.setProperty("--vt-r", Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + "px");
    root.classList.add("theme-vt");
    document.startViewTransition(change).finished.finally(() => root.classList.remove("theme-vt"));
  }
  const NEXT = { system: "light", light: "dark", dark: "system" }, LABEL = { system: "跟随系统", light: "浅色", dark: "深色" };
  sys.addEventListener("change", paint);
  addEventListener("storage", (e) => { if (e.key === KEY) paint(); }); // 别的标签页改了主题，这里同步
  window.DTTheme = { mode: read, set, cycle: (from) => set(NEXT[read()], from), next: () => NEXT[read()], label: (m) => LABEL[m], onChange: (f) => listeners.push(f) };
  paint();
})();
