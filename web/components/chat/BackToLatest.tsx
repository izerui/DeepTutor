"use client";

import { ArrowDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

/** Further up than this, the live end is out of sight. */
const AWAY = 320;

/**
 * The way back down after reading further up (docs/design/spec/motion.md).
 * Goes in as the last child of the scrolling element; arriving at the end
 * makes the page follow the answer again (useChatAutoScroll).
 */
export function BackToLatest() {
  const { t } = useTranslation();
  const mark = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    const scroller = mark.current?.closest<HTMLElement>("[data-chat-scroll-root]");
    if (!scroller) return;
    let frame = 0;
    let top = scroller.scrollTop;
    // Only someone who went up needs a way back: a long opening page with nothing said yet has no "latest".
    let wentUp = false;
    const measure = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        const left = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
        if (scroller.scrollTop < top - 4) wentUp = true;
        else if (left <= AWAY) wentUp = false;
        top = scroller.scrollTop;
        setAway(wentUp && left > AWAY);
      });
    };
    scroller.addEventListener("scroll", measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", measure);
    };
  }, []);
  return (
    <div ref={mark} className="pointer-events-none sticky bottom-3 z-10 h-0">
      {away ? (
        <button type="button"
          className="dt-popover-in pointer-events-auto absolute bottom-0 left-1/2 inline-flex h-8 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] font-medium shadow-[var(--shadow-card)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
          onClick={() => {
            const scroller = mark.current?.closest<HTMLElement>("[data-chat-scroll-root]");
            const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
            scroller?.scrollTo({ top: scroller.scrollHeight, behavior: still ? "instant" : "smooth" });
          }}>
          <ArrowDown size={14} aria-hidden="true" />
          {t("Back to the latest")}
        </button>
      ) : null}
    </div>
  );
}
