import { installImeKeyGuard } from "@/lib/ime-key-guard";
import { installOverlayHistory } from "@/lib/overlay-history";
import { installReturnPlace } from "@/lib/return-place";
import { stripBasePath } from "@/lib/workspace-scope";

// Runs before hydration, so it sits in front of every handler the app adds.
installImeKeyGuard(window);
installOverlayHistory(window);
installReturnPlace(window);

// Next sends app-relative links and absolute history traversal URLs.
export function onRouterTransitionStart(href: string) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin) return;
  window.dispatchEvent(new CustomEvent("dt:route-start", {
    detail: stripBasePath(url.pathname),
  }));
}
