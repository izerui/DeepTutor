import { isImeComposing } from "./composer-keyboard";

/**
 * While an input method is composing (拼音、かな、한글), keys belong to it: Enter
 * picks a candidate, Escape drops the composition, arrows move between
 * candidates. No shortcut or submit handler of ours may see them.
 *
 * One listener in front of every other one, instead of a check in each field:
 * a field that forgets the check would send or save half-typed text. The
 * browser still handles the key; only page handlers are skipped.
 *
 * Editors built on contenteditable (notes) track composition themselves and are
 * left alone.
 */
function ownedByInputMethod(event: KeyboardEvent): boolean {
  const field = event.target;
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return false;
  if (event.isComposing) return true;
  // Safari ends the composition before the Enter that confirmed it arrives;
  // key code 229 is what tells that Enter from a real one. Android keyboards
  // report 229 for ordinary letters too, hence the two named keys.
  return (event.key === "Enter" || event.key === "Escape") && isImeComposing(event);
}

export function installImeKeyGuard(target: Window): () => void {
  const guard = (event: KeyboardEvent) => {
    if (ownedByInputMethod(event)) event.stopImmediatePropagation();
  };
  target.addEventListener("keydown", guard, true);
  return () => target.removeEventListener("keydown", guard, true);
}
