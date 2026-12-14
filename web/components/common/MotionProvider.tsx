"use client";

import { LazyMotion } from "framer-motion";
import { useEffect, type ReactNode } from "react";

const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

export default function MotionProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    let frame = 0;
    let glowFrame = 0;
    let pointer: PointerEvent | null = null;
    function paintGlow() {
      glowFrame = 0;
      const event = pointer;
      pointer = null;
      if (!(event?.target instanceof Element)) return;
      const tile = event.target.closest<HTMLElement>(".dt-lift,.dt-stat");
      if (!tile?.isConnected) return;
      const box = tile.getBoundingClientRect();
      tile.style.setProperty("--highlight-x", `${event.clientX - box.left}px`);
      tile.style.setProperty("--highlight-y", `${event.clientY - box.top}px`);
    }
    function glow(event: PointerEvent) {
      if (event.pointerType !== "mouse" || reduced?.matches) return;
      pointer = event;
      if (!glowFrame) glowFrame = requestAnimationFrame(paintGlow);
    }
    function ripple(event: PointerEvent) {
      if (reduced?.matches || event.button !== 0 || !(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>(".dt-action, .dt-home-send, .dt-home-hero button");
      if (!button || button.matches(":disabled, [aria-disabled=true]")) return;
      const rect = button.getBoundingClientRect();
      button.style.setProperty("--tap-x", `${event.clientX - rect.left}px`);
      button.style.setProperty("--tap-y", `${event.clientY - rect.top}px`);
      button.animate?.([{opacity: .22, transform:"scale(0)"}, {opacity:0, transform:"scale(1)"}],
        {duration:550, easing:"cubic-bezier(.4,0,.2,1)", pseudoElement:"::after"});
    }
    function slide(event: MouseEvent) {
      if (reduced?.matches || !(event.target instanceof Element)) return;
      const group = event.target.closest(".dt-segment,.dt-theme-picker");
      const selected = "[aria-selected=true], [aria-pressed=true], [aria-current=page]";
      const old = group?.querySelector(selected);
      if (!old || !group || old.contains(event.target as Node)) return;
      const before = old.getBoundingClientRect();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = group.querySelector(selected);
        if (!next || next === old || reduced?.matches) return;
        const after = next.getBoundingClientRect();
        if (!after.width || Math.abs(before.top - after.top) > 2) return;
        next.animate?.([
          { transform:`translateX(${before.left - after.left}px) scaleX(${before.width / after.width})` },
          { transform:"none" },
        ], {duration:220, easing:"cubic-bezier(.4,0,.2,1)", pseudoElement:"::before"});
      });
    }
    document.addEventListener("pointerdown", ripple, options);
    document.addEventListener("pointermove", glow, options);
    document.addEventListener("click", slide, options);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(glowFrame);
      controller.abort();
    };
  }, []);
  return <LazyMotion features={loadFeatures} strict>{children}</LazyMotion>;
}
