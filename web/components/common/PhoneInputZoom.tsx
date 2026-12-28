"use client";

import { useEffect } from "react";

/**
 * iPhones zoom the page in when a field under 16px takes focus and never zoom
 * back out. Our fields are 14px (DESIGN.md「Typography」). On iOS — and only
 * there — `maximum-scale=1` stops that jump while pinching still zooms; on
 * Android the same setting would forbid pinching, so it stays off.
 */
export function PhoneInputZoom() {
  useEffect(() => {
    const ios = /iPhone|iPod|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (ios && meta && !/maximum-scale/.test(meta.content)) meta.content += ", maximum-scale=1";
  }, []);
  return null;
}
