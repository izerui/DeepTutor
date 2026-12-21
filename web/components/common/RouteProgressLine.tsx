"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

// Once the path commits, the page's busy regions take over the same CSS line.
export default function RouteProgressLine() {
  const pathname = usePathname();
  const marker = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const signal = marker.current;
    if (!signal) return;
    let timeout: number;
    const finish = () => signal.classList.remove("dt-navigation-pending");
    function start(event: Event) {
      const changed = (event as CustomEvent<string>).detail !== pathname;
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
