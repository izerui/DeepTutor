// Animate only the selected control's background. Its final bounds always
// follow the button, including after wrapping, font loading or count changes.
export function slideSelection(before: DOMRect, next: Element) {
  const after = next.getBoundingClientRect();
  if (!before.width || !after.width) return;
  const x = before.left - after.left;
  const y = before.top - after.top;
  return next.animate?.([
    { transform: `translate(${x}px, ${y}px) scaleX(${before.width / after.width})` },
    { transform: "none" },
  ], { duration: 220, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::before" });
}
