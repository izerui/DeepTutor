"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { FeaturePage } from "@/components/layout/FeaturePage";
import MadeHub from "@/components/mine/MadeHub";
import { LoadingCard, LoadingRows } from "@/shared/ui/LoadingRows";
import JoinedCourses from "./JoinedCourses";

/**
 * Courses (spec 2026-11-06 §1): the ones one joined at ``/tasks``, inside "My
 * learning", and what one made at ``/mine``. A course's items are its lessons
 * and are seen inside it; there is no separate list of every lesson.
 */
export default function TasksHub({ part = "joined" }: { part?: "joined" | "made" }) {
  const router = useRouter();
  const params = useSearchParams();
  // Links from before the two parts had their own address name one's own course on /tasks.
  const elsewhere = part === "joined" && ownsTarget(params);
  const query = params.toString();
  useEffect(() => {
    if (elsewhere) router.replace(`/mine?${query}`);
  }, [elsewhere, query, router]);
  if (elsewhere) return <FeaturePage><LoadingRows><LoadingCard /></LoadingRows></FeaturePage>;
  return part === "joined" ? <JoinedCourses /> : <MadeHub />;
}

/**
 * Whether a ``/tasks`` link means something one made: ``?edit=`` and
 * ``?tab=courses`` (older ``?tab=tasks``) do, and so does a bare ``?task=``,
 * which moves on to what one joined when the lesson turns out not to be one's own.
 */
function ownsTarget(params: URLSearchParams): boolean {
  const tab = params.get("tab");
  if (params.get("edit")) return true;
  if (params.get("course") || tab === "joined") return false;
  return tab === "courses" || tab === "tasks" || Boolean(params.get("task"));
}
