"use client";

import { createContext, useContext } from "react";

/**
 * The element in the reader's top bar where a document view puts its display
 * controls (the font-size button, the page arrows).
 *
 * Each view still owns its preferences — only where they are drawn moved. A
 * view rendered outside a `ReaderPane` gets `null` and keeps its own row.
 */
export const ReaderToolbarSlotContext = createContext<HTMLElement | null>(null);

export function useReaderToolbarSlot(): HTMLElement | null {
  return useContext(ReaderToolbarSlotContext);
}
