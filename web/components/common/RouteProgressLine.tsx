"use client";

/**
 * 顶部路由进度线的程序化跳转信号（motion.md「加载与重试」行）。
 *
 * 进度线本体是 globals.css 的 body::before，由 .dt-navigation-pending
 * （顶部导航 useLinkStatus）、aria-busy 和 data-loading-skeleton 触发。
 * 这里补两类信号：
 * - history.pushState 包装：pathname 变化才置 body[data-route-pending]
 *   （router.push 在提交时才写 pushState；等待期由 aria-busy/骨架的
 *   触发器补足，见终审裁决）
 * - popstate：前进/后退且 pathname 变化才置标记
 * query-only 变化（如市场筛选、阅读工作区的会话地址校正）不算导航。
 * 组件卸载还原被包装的方法；跳转被取消时由看门狗兜底清除。
 */
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const PENDING_ATTR = "data-route-pending";
// 跳转被取消或出错时 pathname 会回退，补丁无法区分回退和新跳转；
// 用看门狗兜底，避免进度线停在 75% 不动。
const WATCHDOG_MS = 4000;

let installed = 0;
let originalPush: typeof history.pushState | null = null;
let wrappedPush: typeof history.pushState | null = null;
let lastPathname = "";
let watchdog: ReturnType<typeof setTimeout> | null = null;

function markPending() {
  document.body.setAttribute(PENDING_ATTR, "");
  if (watchdog) clearTimeout(watchdog);
  watchdog = setTimeout(() => document.body.removeAttribute(PENDING_ATTR), WATCHDOG_MS);
}

export default function RouteProgressLine() {
  const pathname = usePathname();
  const firstPathname = useRef(true);

  useEffect(() => {
    installed += 1;
    if (typeof process !== 'undefined' && process.env.VITEST) console.error('DBG install', {installed, path: location.pathname});
    if (installed === 1) {
      lastPathname = location.pathname;
      originalPush = history.pushState;
      window.addEventListener("popstate", onPopState);
      wrappedPush = function pushStateWrapper(
        this: History,
        ...args: Parameters<typeof history.pushState>
      ) {
        const was = location.pathname;
        originalPush!.apply(this, args);
        lastPathname = location.pathname;
        if (location.pathname !== was) markPending();
      } as typeof history.pushState;
      history.pushState = wrappedPush;
    }
    return () => {
      installed -= 1;
      if (typeof process !== 'undefined' && process.env.VITEST) console.error('DBG cleanup', {installed});
      if (installed === 0) {
        window.removeEventListener("popstate", onPopState);
        if (history.pushState === wrappedPush) {
          history.pushState = originalPush!;
        }
        wrappedPush = null;
        originalPush = null;
        if (watchdog) {
          clearTimeout(watchdog);
          watchdog = null;
        }
        document.body.removeAttribute(PENDING_ATTR);
      }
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

function onPopState() {
  if (typeof process !== 'undefined' && process.env.VITEST) console.error('DBG popstate', {path: location.pathname, last: lastPathname});
  // query-only 回退（市场筛选、阅读地址校正）不算导航；pathname 变了才算。
  if (location.pathname !== lastPathname) {
    lastPathname = location.pathname;
    markPending();
  }
}
