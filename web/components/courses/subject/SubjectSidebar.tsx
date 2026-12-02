"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import type { CourseWeek, StudyCourse } from "@/lib/courses-api";
import type { MasteryPathOverview } from "@/lib/learning-api";
import { masteryTopicRoute } from "@/lib/learning-routes";

/** Mastered / total levels across the Mastery Paths one subject references. */
export function subjectProgress(course: StudyCourse, overviews: MasteryPathOverview[]) {
  const linked = new Set(course.resources.filter((r) => r.kind === "mastery_path").map((r) => r.ref_id));
  const paths = overviews.filter((row) => linked.has(row.path_id));
  if (!paths.length) return null;
  return {
    mastered: paths.reduce((sum, row) => sum + row.mastered, 0),
    total: paths.reduce((sum, row) => sum + row.objectives, 0),
  };
}

/**
 * Prototype learn.html left column: my subjects with their Mastery Path
 * progress, the paths that belong to no subject, and this week in this subject.
 */
export default function SubjectSidebar({
  courses,
  courseId,
  overviews,
  week,
}: {
  courses: StudyCourse[];
  courseId: string;
  overviews: MasteryPathOverview[];
  week?: CourseWeek;
}) {
  const { t } = useTranslation();
  const referenced = new Set(
    courses.flatMap((course) => course.resources.filter((r) => r.kind === "mastery_path").map((r) => r.ref_id)),
  );
  const standalone = overviews.filter((row) => !referenced.has(row.path_id));
  return (
    <aside
      aria-label={t("My subjects") as string}
      className="hidden w-[232px] shrink-0 flex-col overflow-y-auto border-r border-[var(--border)] px-3.5 py-4 lg:flex"
    >
      <div className="flex items-center justify-between px-2 pb-2.5 text-[13px] text-[var(--muted-foreground)]">
        <Link href="/courses" className="hover:text-[var(--foreground)]">
          {t("My subjects")}
        </Link>
        <Link
          href="/courses?create=1"
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
        >
          <Plus size={13} />
          {t("New")}
        </Link>
      </div>
      <div className="space-y-0.5">
        {courses
          .filter((item) => item.status !== "archived" || item.id === courseId)
          .map((item) => {
            const active = item.id === courseId;
            const progress = subjectProgress(item, overviews);
            return (
              <Link
                key={item.id}
                href={`/courses/${encodeURIComponent(item.id)}`}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? "border-[var(--border)] bg-[var(--card)] shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
                    : "border-transparent hover:bg-[var(--secondary)]"
                }`}
              >
                <TutorFace kind={faceForKey(item.id)} size={34} />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">{item.name}</span>
                  <span className="block truncate text-[12px] text-[var(--muted-foreground)]">
                    {progress
                      ? t("Mastery Path {{mastered}}/{{total}} levels", progress)
                      : item.description || t("No Mastery Path yet")}
                  </span>
                </span>
              </Link>
            );
          })}
      </div>
      {standalone.length > 0 && (
        <>
          <p className="px-2 pb-1.5 pt-5 text-[13px] text-[var(--muted-foreground)]">{t("Mastery Paths on their own")}</p>
          <div className="space-y-0.5">
            {standalone.map((row) => (
              <Link
                key={row.path_id}
                href={masteryTopicRoute(row.path_id)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 hover:bg-[var(--secondary)]"
              >
                <TutorFace kind={faceForKey(row.path_id)} size={34} />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium text-[var(--foreground)]">{row.name}</span>
                  <span
                    className={`block truncate text-[12px] ${row.complete ? "text-[var(--success)]" : "text-[var(--muted-foreground)]"}`}
                  >
                    {row.objectives
                      ? t("Mastered {{mastered}}/{{total}}", { mastered: row.mastered, total: row.objectives })
                      : t("Not started")}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
      {week && (
        <div className="mt-auto border-t border-[var(--border)] px-2 pt-3">
          <p className="text-[12px] text-[var(--muted-foreground)]">{t("This week")}</p>
          <p className="mt-0.5 text-[13px]">
            <b className="font-serif text-[20px]">{Math.round((week.study_minutes / 60) * 10) / 10}</b>{" "}
            {t("hours · {{count}} answers", { count: week.answers })}
          </p>
        </div>
      )}
    </aside>
  );
}
