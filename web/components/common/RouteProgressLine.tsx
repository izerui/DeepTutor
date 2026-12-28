"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { stripBasePath } from "@/lib/workspace-scope";

// A tab can use a different URL while staying in the same view.
function isTabSwitch(destination: string) {
  const row = document.querySelector('main .dt-under-tabs:has(a[aria-current="page"])');
  return !!row && Array.from(row.querySelectorAll("a")).some(
    tab => stripBasePath(tab.pathname) === destination,
  );
}

export default function RouteProgressLine() {
  const pathname = usePathname();
  const marker = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const signal = marker.current;
    if (!signal) return;
    let timeout: number;
    const finish = () => signal.classList.remove("dt-navigation-pending");
    function start(event: Event) {
      const destination = (event as CustomEvent<string>).detail;
      const changed = destination !== pathname && !isTabSwitch(destination);
      window.clearTimeout(timeout);
      // Next calls the hook inside startTransition. A state update here
      // would wait for the suspended destination to render.
      signal?.classList.toggle("dt-navigation-pending", changed);
      // Cancelled transitions may never commit a new path.
      if (changed) timeout = window.setTimeout(finish, 4000);
    }
    window.addEventListener("dt:route-start", start);
    return () => {
      window.removeEventListener("dt:route-start", start);
      window.clearTimeout(timeout);
      finish();
    };
  }, [pathname]);

  return <span hidden ref={marker} />;
}
