import test from "node:test";
import assert from "node:assert/strict";

import {
  applyManualOrder,
  mergeManualOrder,
  moveItem,
} from "../lib/sidebar-layout";

test("moveItem is a no-op outside the list", () => {
  assert.deepEqual(moveItem(["a", "b"], 0, 0), ["a", "b"]);
  assert.deepEqual(moveItem(["a", "b"], 5, 0), ["a", "b"]);
  assert.deepEqual(moveItem(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
});

interface Row {
  id: string;
}
const rows = (...ids: string[]): Row[] => ids.map((id) => ({ id }));
const idOf = (row: Row) => row.id;

test("an untouched list keeps the server order", () => {
  assert.deepEqual(
    applyManualOrder(rows("a", "b", "c"), idOf, []),
    rows("a", "b", "c"),
  );
});

test("arranged rows hold their place and new rows arrive on top", () => {
  const arranged = applyManualOrder(rows("new", "a", "b", "c"), idOf, [
    "c",
    "a",
    "b",
  ]);
  assert.deepEqual(arranged, rows("new", "c", "a", "b"));
});

test("a new conversation lands where recency puts it, not below the arrangement", () => {
  // Server order [a, new, b, c] under the arrangement [c, a, b]: the new row
  // keeps the slot its timestamp earned, and a, b, c fill the rest in the
  // order the user dragged them into.
  assert.deepEqual(
    applyManualOrder(rows("a", "new", "b", "c"), idOf, ["c", "a", "b"]),
    rows("c", "new", "a", "b"),
  );
});

test("an arranged row that disappeared costs nothing", () => {
  assert.deepEqual(
    applyManualOrder(rows("a", "c"), idOf, ["c", "b", "a"]),
    rows("c", "a"),
  );
});

test("a drag rearranges the rows it saw and leaves the rest alone", () => {
  // Stored [a,b,c,d]; only a and c were on screen and the user swapped them.
  // b and d were never dragged, so they hold the exact index they had — a
  // drag moves what you dragged and nothing else.
  const merged = mergeManualOrder(["a", "b", "c", "d"], ["c", "a"]);
  assert.deepEqual(merged, ["c", "b", "a", "d"]);
  assert.deepEqual(
    applyManualOrder(rows("a", "b", "c", "d"), idOf, merged),
    rows("c", "b", "a", "d"),
  );
});

test("a row dragged for the first time joins where it was dropped", () => {
  // Stored [c,a,b]; "new" arrived on top, unarranged, and the user dropped it
  // between c and a.
  const merged = mergeManualOrder(["c", "a", "b"], ["c", "new", "a", "b"]);
  assert.deepEqual(merged, ["c", "new", "a", "b"]);
  assert.deepEqual(
    applyManualOrder(rows("new", "a", "b", "c"), idOf, merged),
    rows("c", "new", "a", "b"),
  );
});

test("a first drag adopts the rows it saw", () => {
  const merged = mergeManualOrder([], ["b", "a"]);
  assert.deepEqual(merged, ["b", "a"]);
  assert.deepEqual(
    applyManualOrder(rows("a", "b"), idOf, merged),
    rows("b", "a"),
  );
});
