"use client";

import { useEffect, useRef } from "react";

const GAP = 20;
/** How far the pointer reaches. */
const REACH = 120;
/** One ring, from a press or the opening. */
const RING_MS = 1600;

interface Dot {
  x: number;
  y: number;
  dx: number;
  dy: number;
  glow: number;
}

/**
 * The dots behind the sign-in page's dark half (prototype login.html): they
 * make way for the pointer and light up near it, and a press sends a ring
 * outwards. Drawing stops as soon as nothing moves. Under reduced motion the
 * dots stand still.
 */
export function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    const pen = canvas?.getContext("2d");
    if (!canvas || !box || !pen) return;
    const color = getComputedStyle(box).getPropertyValue("--on-dark-accent").trim();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots: Dot[] = [];
    let pointer: { x: number; y: number } | null = null;
    let rings: { x: number; y: number; at: number }[] = [];
    let frame = 0;
    let width = 0;
    let height = 0;

    const draw = (now: number) => {
      pen.clearRect(0, 0, width, height);
      pen.fillStyle = color;
      let moving = Boolean(pointer);
      rings = rings.filter((ring) => now - ring.at < RING_MS);
      for (const dot of dots) {
        let toX = 0;
        let toY = 0;
        let glow = 0;
        const push = (from: { x: number; y: number }, near: number, by: number) => {
          const x = dot.x - from.x;
          const y = dot.y - from.y;
          const length = Math.hypot(x, y) || 1;
          toX += (x / length) * near * by;
          toY += (y / length) * near * by;
          glow = Math.max(glow, near);
        };
        if (pointer) {
          const near = 1 - Math.hypot(dot.x - pointer.x, dot.y - pointer.y) / REACH;
          if (near > 0) push(pointer, near, 14);
        }
        for (const ring of rings) {
          const age = now - ring.at;
          const near = Math.max(0, 1 - Math.abs(Math.hypot(dot.x - ring.x, dot.y - ring.y) - age * 0.62) / 60) * (1 - age / RING_MS);
          if (near > 0) push(ring, near, 18);
        }
        dot.dx += (toX - dot.dx) * 0.16;
        dot.dy += (toY - dot.dy) * 0.16;
        dot.glow += (glow - dot.glow) * 0.16;
        if (Math.abs(dot.dx) + Math.abs(dot.dy) + dot.glow > 0.02) moving = true;
        pen.globalAlpha = 0.16 + dot.glow * 0.7;
        pen.beginPath();
        pen.arc(dot.x + dot.dx, dot.y + dot.dy, 1 + dot.glow * 1.1, 0, 7);
        pen.fill();
      }
      frame = moving || rings.length ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const place = () => {
      const scale = window.devicePixelRatio || 1;
      ({ width, height } = box.getBoundingClientRect());
      canvas.width = width * scale;
      canvas.height = height * scale;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      dots = [];
      for (let y = GAP / 2; y < height; y += GAP) for (let x = GAP / 2; x < width; x += GAP) dots.push({ x, y, dx: 0, dy: 0, glow: 0 });
      cancelAnimationFrame(frame);
      frame = 0;
      draw(performance.now());
    };
    const watch = new ResizeObserver(place);
    watch.observe(box);
    if (still) return () => watch.disconnect();

    const at = (event: PointerEvent) => {
      const edge = box.getBoundingClientRect();
      return { x: event.clientX - edge.left, y: event.clientY - edge.top };
    };
    const onMove = (event: PointerEvent) => {
      pointer = at(event);
      wake();
    };
    const onLeave = () => {
      pointer = null;
    };
    const onPress = (event: PointerEvent) => {
      rings.push({ ...at(event), at: performance.now() });
      wake();
    };
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    box.addEventListener("pointerdown", onPress);
    const opening = window.setTimeout(() => {
      rings.push({ x: 140, y: height * 0.38, at: performance.now() });
      wake();
    }, 900);
    return () => {
      window.clearTimeout(opening);
      cancelAnimationFrame(frame);
      watch.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
      box.removeEventListener("pointerdown", onPress);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 -z-[1] h-full w-full" />;
}
