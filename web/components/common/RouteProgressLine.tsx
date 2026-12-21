"use client";

/**
 * 顶部路由进度线的程序化跳转信号（motion.md「加载与重试」行）。
 *
 * 进度线本体是 globals.css 的 body::before，由 .dt-navigation-pending
 * （顶部导航 useLinkStatus）、aria-busy 和 data-loading-skeleton 触发。
 * 这里补上程序化跳转（router.push / 前进后退）的触发：包装
 * history.pushState/replaceState，pathname 变化时在 body 上置
 * data-route-pending，CSS 选择器据此显示进度线；pathname 渲染完成后
 * 双 rAF 清除，进度线补满淡出。query-only 变化不算导航。
 */
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const PENDING_ATTR = "data-route-pending";
// 跳转被取消或出错时 pathname 会回退，补丁无法区分回退和新跳转；
// 用看门狗兜底，避免进度线停在 75% 不动。
const WATCHDOG_MS = 4000;

let installed = 0;
let originalPush: typeof history.pushState | null = null;
let originalReplace: typeof history.replaceState | null = null;
let watchdog: ReturnType<typeof setTimeout> | null = null;

function markPending() {
  document.body.setAttribute(PENDING_ATTR, "");
  if (watchdog) clearTimeout(watchdog);
  watchdog = setTimeout(() => document.body.removeAttribute(PENDING_ATTR), WATCHDOG_MS);
}

function restore() {
  if (watchdog) {
    clearTimeout(watchdog);
    watchdog = null;
  }
  document.body.removeAttribute(PENDING_ATTR);
  if (originalPush) history.pushState = originalPush;
  if (originalReplace) history.replaceState = originalReplace;
  originalPush = null;
  originalReplace = null;
}

export default function RouteProgressLine() {
  const pathname = usePathname();
  const firstPathname = useRef(true);

  useEffect(() => {
    installed += 1;
    if (installed === 1) {
      originalPush = history.pushState;
      originalReplace = history.replaceState;
      const watch = (original: typeof history.pushState, args: Parameters<typeof history.pushState>) => {
        const was = location.pathname;
        original.apply(history, args);
        if (location.pathname !== was) markPending();
      };
      history.pushState = ((...args: Parameters<typeof history.pushState>) =>
        watch(originalPush!, args)) as typeof history.pushState;
      history.replaceState = ((...args: Parameters<typeof history.replaceState>) =>
        watch(originalReplace as typeof history.pushState, args as Parameters<typeof history.pushState>)) as typeof history.replaceState;
      window.addEventListener("popstate", markPending);
    }
    return () => {
      installed -= 1;
      if (installed === 0) restore();
    };
  }, []);

  useEffect(() => {
    if (firstPathname.current) {
      firstPathname.current = false;
      return;
    }
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        document.body.removeAttribute(PENDING_ATTR);
      });
    });
    return () => {
      cancelAnimationFrame(first);
      if (second) cancelAnimationFrame(second);
    };
  }, [pathname]);

  return null;
}
