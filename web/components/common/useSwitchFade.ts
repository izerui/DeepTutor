"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Fade a panel in when the learner switches it to another item
 * (docs/design/spec/motion.md: "换项只淡入 160ms，不上移").
 *
 * The first render shows directly and re-selecting the current item does not
 * replay. It animates the existing element instead of remounting it, so heavy
 * panels such as the reader keep their state and scroll position.
 */
export function useSwitchFade(ref: RefObject<HTMLElement | null>, item: unknown) {
  const previous = useRef(item);
  useEffect(() => {
    if (Object.is(previous.current, item)) return;
    previous.current = item;
    const element = ref.current;
    if (!element?.animate) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
  }, [item, ref]);
}
