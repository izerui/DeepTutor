import { expect, it } from "vitest";

import { draftSubmissionsFor, type FailedSubmissionRecord } from "@/lib/failed-submissions";

const record = (content: string, requestSnapshot: Record<string, unknown>): FailedSubmissionRecord => ({ content, capability: "", savedAt: 1, requestSnapshot });
const records = [
  record("on a path", { masteryPathId: "topic_1" }),
  record("beside a document", { workspaceMode: "immersive_reading", submissionRequest: { reading_workspace_id: "rw_1" } }),
  record("in the main chat", {}),
];
const at = (path: string) => draftSubmissionsFor(records, path).map((item) => item.content);

it("gives an unsent first question back where it was asked, and all of them in the main chat", () => {
  expect(at("/learning/reading/rw_1")).toEqual(["beside a document"]);
  expect(at("/learning/reading/rw_2/sessions/new")).toEqual([]);
  expect(at("/learning/mastery/topic_1/sessions")).toEqual(["on a path"]);
  expect(at("/learning/mastery/topic_2")).toEqual([]);
  expect(at("/chat")).toHaveLength(3);
});
