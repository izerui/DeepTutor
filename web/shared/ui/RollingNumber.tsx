"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** "1,234", "46%", "3.2k" — one number, with whatever stands around it. */
const NUMBER = /^(\D*?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\D*)$/;
const numberIn = (text: string) => {
  const found = NUMBER.exec(text);
  return found ? Number(found[2].replaceAll(",", "") + (found[3] ?? "")) : null;
};

/**
 * A figure that rolls: from 0 when it first appears, from what it was when it
 * changes, so one sees that the number changed (docs/design/spec/motion.md).
 * The text in the page is the real value from the start; only what is painted
 * runs behind, and anything that is not a single number stands as it is.
 */
export default function RollingNumber({ value }: { value: ReactNode }) {
  const node = useRef<HTMLSpanElement>(null);
  const last = useRef(0);
  const text = typeof value === "number" || typeof value === "string" ? String(value) : null;
  useLayoutEffect(() => {
    const host = node.current;
    const to = text === null ? null : numberIn(text);
    if (!host || text === null || to === null) return;
    const from = last.current;
    last.current = to;
    if (from === to || !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [, before, whole, fraction = "", after] = NUMBER.exec(text)!;
    const digits = Math.max(0, fraction.length - 1);
    const show = (now: number) => `${before}${whole.includes(",") ? now.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }) : now.toFixed(digits)}${after}`;
    const start = performance.now();
    let frame = 0;
    const paint = (at: number) => {
      const part = Math.min(1, Math.max(0, (at - start) / 700));
      host.dataset.rolling = part < 1 ? show(from + (to - from) * (1 - 2 ** (-10 * part))) : "";
      if (part < 1) frame = requestAnimationFrame(paint);
      else delete host.dataset.rolling;
    };
    paint(start);
    return () => {
      cancelAnimationFrame(frame);
      delete host.dataset.rolling;
    };
  }, [text]);
  return text === null ? <>{value}</> : <span ref={node} className="dt-rolling">{value}</span>;
}
