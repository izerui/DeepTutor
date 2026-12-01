import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const chatSource = readFileSync(
  path.resolve(process.cwd(), "components/partners/PartnerChat.tsx"),
  "utf8",
);
const pageSource = readFileSync(
  path.resolve(process.cwd(), "app/(workspace)/partners/[partnerId]/page.tsx"),
  "utf8",
);
const archiveSource = readFileSync(
  path.resolve(process.cwd(), "components/partners/PartnerArchives.tsx"),
  "utf8",
);

test("partner web chat waits for runtime readiness, not channel running state", () => {
  assert.match(chatSource, /data\.type === "ready"/);
  // The only lifecycle gate is an explicit pause (an owner's stopped partner);
  // otherwise the composer still waits on the socket's own readiness.
  assert.match(chatSource, /disabled=\{paused \|\| !connected \|\| reconciling \|\| commandBusy \|\| switchingSession/);
  assert.doesNotMatch(chatSource, /if \(!running\)/);
  assert.doesNotMatch(chatSource, /disabled=\{!connected \|\| !running\}/);
});

test("partner tabs use a stable centered header column", () => {
  assert.match(
    pageSource,
    /grid-cols-\[minmax\(0,1fr\)_auto_minmax\(0,1fr\)\]/,
  );
  assert.match(pageSource, /<nav role="tablist"[^>]*className=\{`flex justify-self-center/);
});

test("partner chat keeps old active and archived conversations reachable", () => {
  assert.match(pageSource, /handleArchiveConversation/);
  assert.match(pageSource, /archivePartnerSession\(partnerId, sessionKey\)/);
  assert.match(pageSource, /if \(result\.active_session_key\) changeSessionKey\(result\.active_session_key, true\)/);
  assert.match(archiveSource, /const next = await getPartnerSessions\(partnerId\)/);
  assert.match(archiveSource, /resumePartnerSession/);
});

test("a stopped partner is not started just by opening its chat", () => {
  // Opening the socket starts the runtime on demand, so a paused chat must not
  // open one; the page pauses only partners the viewer can start themselves.
  assert.match(chatSource, /if \(paused\) \{[\s\S]*?return;\s*\}\s*\/\/ Authoritative live-turn accumulator/);
  assert.match(pageSource, /canManage && !partner\.running \?/);
  assert.match(pageSource, /pausedNotice=\{pausedNotice\}/);
});
