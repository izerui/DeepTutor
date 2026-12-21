"use client";

import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { slideSelection } from "@/components/common/slideSelection";
import { SEGMENT_TRACK_CLASS, segmentTabClass } from "@/components/layout/FeaturePage";
import { cn } from "@/shared/ui/styles";

type Tab<Key extends string> = {
  key: Key;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};

type Props<Key extends string> = {
  items: readonly Tab<Key>[];
  value: NoInfer<Key> | null;
  onChange: (key: Key) => void;
  ariaLabel?: string;
  className?: string;
  idFor?: (key: Key) => string;
  fill?: boolean;
};

function useSelectionSlide(value: string | null) {
  const selected = useRef<HTMLButtonElement>(null);
  const previous = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    const old = previous.current;
    const next = selected.current;
    previous.current = next;
    if (!old?.isConnected || !next || old === next ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const animation = slideSelection(old.getBoundingClientRect(), next);
    return () => animation?.cancel();
  }, [value]);
  return selected;
}

export function SegmentedTabs<const Key extends string>({
  items, value, onChange, ariaLabel, className, idFor, fill,
}: Props<Key>) {
  const selected = useSelectionSlide(value);
  const enabled = items.filter(item => !item.disabled);
  const entry = enabled.find(item => item.key === value) ?? enabled[0];

  function navigate(event: KeyboardEvent<HTMLButtonElement>, item: Tab<Key>) {
    const index = enabled.indexOf(item);
    const count = enabled.length;
    let target: number;
    switch (event.key) {
      case "Home": target = 0; break;
      case "End": target = count - 1; break;
      case "ArrowRight": target = (index + 1) % count; break;
      case "ArrowLeft": target = (index + count - 1) % count; break;
      default: return;
    }
    event.preventDefault();
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(":scope > button:enabled");
    buttons?.[target]?.focus();
    if (enabled[target].key !== value) onChange(enabled[target].key);
  }

  return (
    <div role="tablist" aria-label={ariaLabel} className={cn(SEGMENT_TRACK_CLASS, className)}>
      {items.map(item => (
        <button
          key={item.key}
          ref={item.key === value ? selected : undefined}
          id={idFor?.(item.key)}
          type="button"
          role="tab"
          aria-selected={item.key === value}
          disabled={item.disabled}
          tabIndex={item === entry ? 0 : -1}
          onKeyDown={event => navigate(event, item)}
          onClick={() => {
            if (item.key !== value) onChange(item.key);
          }}
          className={cn(segmentTabClass(item.key === value),
            "inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
            fill && "flex-1")}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}
