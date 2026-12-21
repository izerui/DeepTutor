"use client";

/**
 * 共享页签/分段控件（motion.md「分段与页签」：选中滑块 220ms 平滑滑动，
 * 重画沿用旧位置不回弹；「减少动态效果」下不播位移）。
 *
 * 视觉接管自 globals.css 的 .dt-segment 体系：组件实例带 data-slide，
 * 抑制旧的 ::before 选中底色，由测量的 .dt-seg-ind 指示条承担。首次定位
 * 不播滑动（指示条直接出现）；offsetLeft/Top 支持按钮换行的多行排布。
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";

export type SegmentedTabItem = {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};

type SegRect = { left: number; top: number; width: number; height: number };

export function SegmentedTabs({
  items,
  value,
  onChange,
  ariaLabel,
  className,
  idFor,
  fill,
}: {
  items: SegmentedTabItem[];
  value: string;
  onChange: (key: string) => void;
  /** 可选：现有页面多数 tablist 没有 aria-label；不强加，避免新增文案。 */
  ariaLabel?: string;
  className?: string;
  /** 可选：按钮 id 生成器，供 tabpanel 的 aria-labelledby 指回页签。 */
  idFor?: (key: string) => string;
  /** 可选：按钮平分整行宽度（工作区面板的整宽页签）。 */
  fill?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());
  const hasPositioned = useRef(false);
  const prevValue = useRef(value);
  const [rect, setRect] = useState<SegRect | null>(null);
  const [anim, setAnim] = useState(false);
  // resize / 字体晚加载 → 触发一次重渲染，由布局 effect 统一重测
  const [, bump] = useState(0);

  const sameRect = (a: SegRect, b: SegRect) =>
    a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;

  // 每次渲染都重测（items 增减、文案宽度变化、换行都会引发渲染）；
  // 位置没变就不 setState，避免「重测 → 渲染 → 重测」死循环；
  // 选中项不在 items 里时隐藏指示条，不悬空。
  useLayoutEffect(() => {
    const button = buttonRefs.current.get(value);
    if (!button || !button.isConnected) {
      setRect((prev) => (prev === null ? prev : null));
      return;
    }
    const next = {
      left: button.offsetLeft,
      top: button.offsetTop,
      width: button.offsetWidth,
      height: button.offsetHeight,
    };
    setRect((prev) => (prev && sameRect(prev, next) ? prev : next));
    // 首次定位不播滑动；此后 value 变化才播（测量引发的普通重渲染不重置过渡）
    if (value !== prevValue.current) {
      prevValue.current = value;
      setAnim(true);
    }
    hasPositioned.current = true;
  });

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(() => bump((n) => n + 1));
    observer.observe(list);
    if (document.fonts?.ready) document.fonts.ready.then(() => bump((n) => n + 1));
    return () => observer.disconnect();
  }, []);

  // 方向键在可用项间循环（motion.md 分段与页签行为的标准 ARIA 补充）。
  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const usable = items.filter((item) => !item.disabled);
    if (!usable.length) return;
    const index = usable.findIndex((item) => item.key === value);
    const next =
      usable[
        (index + (event.key === "ArrowRight" ? 1 : usable.length - 1)) % usable.length
      ];
    onChange(next.key);
    buttonRefs.current.get(next.key)?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      data-slide=""
      className={`dt-segment relative inline-flex max-w-full flex-wrap gap-0.5 rounded-sm bg-muted p-[3px] ${className ?? ""}`}
    >
      <span
        aria-hidden="true"
        className={`dt-seg-ind ${anim ? "dt-seg-ind--anim" : ""}`}
        style={
          rect
            ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
            : { opacity: 0 }
        }
      />
      {items.map((item) => (
        <button
          key={item.key}
          ref={(el) => {
            if (el) buttonRefs.current.set(item.key, el);
            else buttonRefs.current.delete(item.key);
          }}
          id={idFor?.(item.key)}
          type="button"
          role="tab"
          aria-selected={item.key === value}
          aria-disabled={item.disabled || undefined}
          onClick={() => {
            if (!item.disabled && item.key !== value) onChange(item.key);
          }}
          className={`relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[30px] px-3 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
            item.key === value
              ? "text-[var(--foreground)]"
              : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          } ${fill ? "flex-auto" : ""}`}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}
