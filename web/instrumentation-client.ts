import { stripBasePath } from "@/lib/workspace-scope";

// Next sends app-relative links and absolute history traversal URLs.
export function onRouterTransitionStart(href: string) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin) return;
  window.dispatchEvent(new CustomEvent("dt:route-start", {
    detail: stripBasePath(url.pathname),
  }));
}
