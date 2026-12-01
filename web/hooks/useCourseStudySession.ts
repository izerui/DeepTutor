"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  useChatStateAdapter,
  type SessionConfiguration,
} from "@/features/chat/ChatStateAdapter";
import { courseSessionConfiguration } from "@/lib/course-session-scope";
import type { SessionSummary } from "@/lib/session-api";

export const COURSE_STUDY_CAPABILITY = "course_study";

/** The subject's most recent course-assistant conversation that is still open. */
export function latestCourseStudySession(
  sessions: readonly SessionSummary[],
  courseId: string,
): SessionSummary | null {
  let best: SessionSummary | null = null;
  for (const session of sessions) {
    const preferences = session.preferences;
    if (preferences?.course_id !== courseId) continue;
    if (preferences?.archived) continue;
    if (preferences?.parent_session_id) continue;
    if (preferences?.capability !== COURSE_STUDY_CAPABILITY) continue;
    if (!best || session.updated_at > best.updated_at) best = session;
  }
  return best;
}

/**
 * Drives the shared chat runtime for the subject page's embedded course
 * assistant: resumes the subject's latest open course-study conversation, or
 * opens a fresh draft bound to the subject. Every turn then carries the
 * course id, so the backend's course_study tools see this subject.
 *
 * `sessions` is null until the page has loaded them; nothing happens before.
 */
export function useCourseStudySession(
  courseId: string,
  sessions: readonly SessionSummary[] | null,
) {
  const { state, newSession, configureSession, loadSession, showCachedSession } =
    useChatStateAdapter();
  // Which subject's conversation is open; "ready" is derived for the current one.
  const [readyFor, setReadyFor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ready = readyFor === courseId;
  const openedForRef = useRef("");
  const loadingRef = useRef<AbortController | null>(null);

  // Abort an in-flight load only when the subject changes or the page leaves —
  // a later refresh of `sessions` must not cancel it.
  useEffect(
    () => () => {
      loadingRef.current?.abort();
      loadingRef.current = null;
    },
    [courseId],
  );

  const configuration = useCallback(
    (): SessionConfiguration =>
      courseSessionConfiguration({ capability: COURSE_STUDY_CAPABILITY }, courseId),
    [courseId],
  );

  useEffect(() => {
    if (!courseId || sessions === null) return;
    if (openedForRef.current === courseId) return;
    openedForRef.current = courseId;
    const controller = new AbortController();
    loadingRef.current = controller;
    const latest = latestCourseStudySession(sessions, courseId);
    void (async () => {
      setError(null);
      if (!latest) {
        newSession(configuration());
        setReadyFor(courseId);
        return;
      }
      const sessionId = latest.session_id;
      try {
        if (!showCachedSession(sessionId)) {
          await loadSession(sessionId, { signal: controller.signal });
        }
        if (controller.signal.aborted) return;
        configureSession(configuration(), sessionId);
        setReadyFor(courseId);
      } catch (reason) {
        if (controller.signal.aborted) return;
        // An unreadable conversation must not block the subject: start fresh.
        setError(reason instanceof Error ? reason.message : String(reason));
        newSession(configuration());
        setReadyFor(courseId);
      }
    })();
  }, [configuration, configureSession, courseId, loadSession, newSession, sessions, showCachedSession]);

  const startNewConversation = useCallback(() => {
    newSession(configuration());
    setReadyFor(courseId);
  }, [configuration, courseId, newSession]);

  return {
    ready,
    error,
    sessionId: state.sessionId,
    isStreaming: state.isStreaming,
    messages: state.messages,
    startNewConversation,
  };
}
