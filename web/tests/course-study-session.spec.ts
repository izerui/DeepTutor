import { describe, expect, it } from "vitest";

import { latestCourseStudySession } from "@/hooks/useCourseStudySession";
import type { SessionSummary } from "@/lib/session-api";

function session(id: string, updated: number, preferences: Record<string, unknown>): SessionSummary {
  return {
    id,
    session_id: id,
    title: id,
    created_at: 1,
    updated_at: updated,
    message_count: 1,
    last_message: "",
    preferences,
  } as SessionSummary;
}

describe("latestCourseStudySession", () => {
  it("resumes the newest open course-study conversation of this subject only", () => {
    const sessions = [
      session("old", 1, { course_id: "c1", capability: "course_study" }),
      session("new", 5, { course_id: "c1", capability: "course_study" }),
      session("other-subject", 9, { course_id: "c2", capability: "course_study" }),
      session("plain-chat", 9, { course_id: "c1", capability: "chat" }),
      session("archived", 9, { course_id: "c1", capability: "course_study", archived: true }),
      session("thread", 9, { course_id: "c1", capability: "course_study", parent_session_id: "new" }),
    ];
    expect(latestCourseStudySession(sessions, "c1")?.session_id).toBe("new");
  });

  it("returns null when the subject has no course-study conversation yet", () => {
    expect(latestCourseStudySession([session("x", 1, { course_id: "c1" })], "c1")).toBeNull();
  });
});
