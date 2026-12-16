/** The desktop width (DESIGN.md "桌面按 1280px 起设计") from which the
 *  page's tutor sits beside the text from the start, as in the prototype
 *  book-read.html; narrower screens open it from the floating button. */
export const TUTOR_DOCK_QUERY = "(min-width: 1280px)";

export function tutorStartsOpen(win: Window | undefined = typeof window === "undefined" ? undefined : window): boolean {
  return Boolean(win?.matchMedia?.(TUTOR_DOCK_QUERY).matches);
}

/** The floating tutor button sits above the chapter footer (previous / next
 *  chapter), which a page only has when it has a neighbour. */
export function tutorButtonLift(neighbours: { previous: unknown; next: unknown }): "bottom-24" | "bottom-4" {
  return neighbours.previous || neighbours.next ? "bottom-24" : "bottom-4";
}
