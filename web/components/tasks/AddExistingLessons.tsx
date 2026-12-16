import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import type { MyTask } from "@/lib/tasks-api";
import { KIND_LABEL } from "./task-format";

const STATUS_LABEL = { draft: "Draft", published: "Published", archived: "Withdrawn" } as const;

/**
 * Prototype courses.html 添加已有课时: one's own lessons to tick, several at
 * once; those already in this course are shown but cannot be picked again.
 * The picks go after the last lesson, in the order listed.
 */
export function AddExistingLessons({
  lessons,
  courseLessonIds,
  onAdd,
  onClose,
}: {
  lessons: MyTask[];
  courseLessonIds: string[];
  /** Resolves true once the course holds them; the dialog then closes. */
  onAdd: (ids: string[]) => Promise<boolean>;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const offered = lessons.filter((lesson) => lesson.status !== "archived");
  const toggle = (id: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const add = async () => {
    setBusy(true);
    const ok = await onAdd(offered.filter((lesson) => picked.has(lesson.id)).map((lesson) => lesson.id));
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Dialog
      open
      title={t("Add an existing lesson")}
      description={t("Pick from what you have made; they go after the last lesson.")}
      onClose={onClose}
      closeLabel={t("Close")}
      busy={busy}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
          <Button onClick={() => void add()} disabled={picked.size === 0 || busy}>{t("Add to course")}</Button>
        </>
      }
    >
      {offered.length === 0 ? (
        <p className="text-[13px] text-[var(--muted-foreground)]">{t("You have not made any lessons yet.")}</p>
      ) : (
        <ul className="divide-y divide-[var(--border-soft)] rounded-lg border border-[var(--border-soft)]">
          {offered.map((lesson) => {
            const position = courseLessonIds.indexOf(lesson.id);
            const inCourse = position >= 0;
            return (
              <li key={lesson.id}>
                <label className={`flex items-center gap-3 px-3 py-2.5 text-[14px] ${inCourse ? "cursor-not-allowed text-[var(--muted-foreground)]" : "cursor-pointer hover:bg-[var(--muted)]"}`}>
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--primary)]"
                    checked={inCourse || picked.has(lesson.id)}
                    disabled={inCourse}
                    onChange={() => toggle(lesson.id)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate font-medium ${inCourse ? "" : "text-[var(--foreground)]"}`}>{lesson.title}</span>
                    <span className="block text-[12px] text-[var(--muted-foreground)]">
                      {t(KIND_LABEL[lesson.kind])} · {inCourse ? t("Already lesson {{n}}", { n: position + 1 }) : t(STATUS_LABEL[lesson.status])}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
