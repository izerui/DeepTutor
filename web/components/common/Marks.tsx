import { BookOpen, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";

/**
 * Who is speaking and what an item is, drawn the same everywhere: the tutor is
 * one smiling line mark on an accent disc; a course, path, book or subject is
 * a small tile in one of the chart colours, picked by its id so it keeps its
 * colour across pages (DESIGN.md「Colors」: 科目色).
 */

export function TutorMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      data-tutor-mark
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--avatar-line)] bg-[var(--accent)] text-[var(--primary)] ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.56} height={size * 0.56} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M8.5 13c1 1.5 2.2 2.2 3.5 2.2s2.5-.7 3.5-2.2" />
        <path d="M9.5 9.5h.01M14.5 9.5h.01" />
      </svg>
    </span>
  );
}

const TONES = ["--chart-orange", "--chart-coffee", "--chart-honey", "--chart-brick"] as const;

/** The CSS colour an item keeps, by its id. */
export function itemTone(id: string): string {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  return `var(${TONES[hash % TONES.length]})`;
}

export function ItemMark({ id, icon: Icon = BookOpen, size = 36, className = "" }: { id: string; icon?: LucideIcon; size?: number; className?: string }) {
  const style = {
    width: size,
    height: size,
    color: itemTone(id),
    background: `color-mix(in srgb, ${itemTone(id)} 14%, var(--card))`,
  } satisfies CSSProperties;
  return (
    <span aria-hidden data-item-mark className={`inline-flex shrink-0 items-center justify-center rounded-sm ${className}`} style={style}>
      <Icon size={Math.round(size * 0.46)} strokeWidth={1.8} />
    </span>
  );
}
