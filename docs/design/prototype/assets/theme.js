// Lucide (ISC), rendered locally for the standalone prototype.
const SUN_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
const MOON_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"></path></svg>';
"use strict";

// Runs in <head> so navigation never paints a frame of the other theme.
const appearance = (() => {
  const key = "deeptutor.prototype.theme";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const modes = { system: "跟随系统", light: "浅色", dark: "深色" };
  let mode = "system";
  function restore() {
    try {
      const saved = localStorage.getItem(key);
      mode = Object.hasOwn(modes, saved) ? saved : "system";
    } catch { /* Local files can have storage disabled. */ }
    paint();
  }
  function toggle(extra = "") {
    const dark = root.dataset.theme === "dark";
    const label = dark ? "切换到浅色" : "切换到深色";
    return `<button class="theme-toggle ${extra}" title="${label}" aria-label="${label}">${SUN_ICON}${MOON_ICON}</button>`;
  }
  function paint() {
    root.dataset.theme = mode === "system" ? (system.matches ? "dark" : "light") : mode;
    document.querySelectorAll(".theme-toggle").forEach(button => {
      const dark = root.dataset.theme === "dark";
      button.title = dark ? "切换到浅色" : "切换到深色";
      button.setAttribute("aria-label", button.title);
    });
    document.querySelectorAll(".theme-options button").forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle("on", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  function options() {
    return `<div class="seg theme-options" role="group" aria-label="界面主题">${Object.entries(modes).map(([id, label]) =>
      `<button data-mode="${id}" class="${mode === id ? "on" : ""}" aria-pressed="${mode === id}">${label}</button>`).join("")}</div>`;
  }
  document.addEventListener("click", event => {
    const button = event.target.closest(".theme-toggle,.theme-options button");
    if (!button) return;
    mode = button.dataset.mode || (root.dataset.theme === "dark" ? "light" : "dark");
    try { localStorage.setItem(key, mode); } catch { /* Keep the session usable. */ }
    if (!document.startViewTransition || reduced.matches || !button.matches(".theme-toggle")) {
      paint();
      return;
    }
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(paint).ready.then(() => {
      root.animate({clipPath: [0, radius].map(r => `circle(${r}px at ${x}px ${y}px)`)},
        {duration: 380, easing: "ease-out", pseudoElement: "::view-transition-new(root)"});
    }).catch(() => {}); // A second click can skip the transition.
  });
  system.addEventListener("change", () => { if (mode === "system") paint(); });
  window.addEventListener("storage", event => { if (!event.key || event.key === key) restore(); });
  window.addEventListener("pageshow", restore);
  restore();
  return { options, paint, toggle };
})();
