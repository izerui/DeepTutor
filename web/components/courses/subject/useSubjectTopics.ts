"use client";

import { useCallback, useEffect, useState } from "react";
import type { CourseState } from "@/lib/courses-api";
import {
  fetchMasteryReviewStrategies,
  fetchMasteryTopic,
  type MasteryTopic,
  type ReviewStrategy,
} from "@/lib/learning-api";
import { listAuthorTemplates, type AuthorTemplate } from "@/lib/teaching-api";

/**
 * The full Mastery Path records behind a subject's outline: pass standard,
 * review plan, scheduled reviews and the learner profile the archive shows
 * and edits in place (prototype learn.html 「通过标准」「学习方式」「复习计划」).
 */
export function useSubjectTopics(state: CourseState | null, revision: number) {
  const ids = (state?.outline ?? []).map((path) => path.path_id).join(",");
  const [topics, setTopics] = useState<Record<string, MasteryTopic>>({});
  const [strategies, setStrategies] = useState<ReviewStrategy[]>([]);
  const [templates, setTemplates] = useState<AuthorTemplate[]>([]);

  useEffect(() => {
    if (!ids) return;
    let alive = true;
    Promise.all(
      ids.split(",").map((id) =>
        fetchMasteryTopic(id, { cache: "no-store" }).then(
          (topic) => [id, topic] as const,
          () => null,
        ),
      ),
    ).then((rows) => {
      if (!alive) return;
      const next: Record<string, MasteryTopic> = {};
      for (const row of rows) if (row) next[row[0]] = row[1];
      setTopics(next);
    });
    return () => {
      alive = false;
    };
  }, [ids, revision]);

  const loadStrategies = useCallback(() => {
    fetchMasteryReviewStrategies({ cache: "no-store" }).then(
      (result) => setStrategies(result.strategies),
      () => setStrategies([]),
    );
  }, []);

  useEffect(() => {
    if (!ids) return;
    loadStrategies();
    listAuthorTemplates().then(setTemplates, () => setTemplates([]));
  }, [ids, revision, loadStrategies]);

  const setTopic = useCallback((topic: MasteryTopic) => {
    setTopics((previous) => ({ ...previous, [topic.path_id]: topic }));
  }, []);

  return { topics, setTopic, strategies, loadStrategies, templates };
}
