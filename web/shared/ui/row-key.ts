import type { KeyboardEvent } from "react";

/**
 * Enter or Space on a whole row or card that opens something. Only when the row
 * itself has the focus: its own buttons and its rename field sit inside it, and
 * their keys bubble up here — without the check, Enter on "delete" opened the
 * row instead, and a name could not contain a space.
 */
export function onRowKey(open: () => void) {
  return (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    open();
  };
}
