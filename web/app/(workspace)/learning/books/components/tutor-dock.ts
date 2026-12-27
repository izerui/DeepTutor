/** From this width the page's tutor stands beside the text from the start
 *  (navigation-and-layout.md §5); narrower screens open it from the title row. */
export const TUTOR_DOCK_QUERY = "(min-width: 1181px)";

export function tutorStartsOpen(win: Window | undefined = typeof window === "undefined" ? undefined : window): boolean {
  return Boolean(win?.matchMedia?.(TUTOR_DOCK_QUERY).matches);
}
