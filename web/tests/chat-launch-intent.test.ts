import test from "node:test";
import assert from "node:assert/strict";

import { readChatLaunchIntent } from "../lib/chat-launch-intent";

test("an absent capability stays unspecified, an empty one means plain chat", () => {
  assert.equal(readChatLaunchIntent("?tool=web_search").capability, null);
  assert.equal(readChatLaunchIntent("?capability=").capability, "");
});

test("tools are collected verbatim for the caller to validate", () => {
  assert.deepEqual(
    readChatLaunchIntent("?tool=web_search&tool=+reason+").tools,
    ["web_search", "reason"],
  );
});

test("an empty search has no launch intent", () => {
  assert.deepEqual(readChatLaunchIntent(""), {
    capability: null,
    tools: [],
    create: null,
  });
});

test("create mode is read from ?create= and left for the caller to validate", () => {
  assert.equal(readChatLaunchIntent("?create=persona").create, "persona");
  assert.equal(readChatLaunchIntent("?create=+skill+").create, "skill");
  assert.equal(readChatLaunchIntent("?capability=").create, null);
});
