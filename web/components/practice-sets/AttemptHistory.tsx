import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { StatusChip } from "@/shared/ui/StatusChip";
import { takeSet, type AssignedSet, type TakeView } from "@/lib/practice-sets-api";

type Attempt = TakeView["submissions"][number];

/**
 * Prototype practice-sets.html 作答记录: every attempt at a joined set, in
 * order — when, the score, and which was the first and which the best.
 * The attempts come from the same view that opening the set reads.
 */
export function AttemptHistory({ set, onClose }: { set: AssignedSet; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    takeSet(set.id)
      .then((view) => active && setAttempts(view.submissions))
      .catch((err) => active && setError(err instanceof Error ? t(err.message) : String(err)));
    return () => {
      active = false;
    };
  }, [set.id, t]);

  const scores = (attempts ?? []).map((a) => a.score).filter((s): s is number => s !== null);
  const bestIndex = scores.length ? (attempts ?? []).findIndex((a) => a.score === Math.max(...scores)) : -1;
  const day = (seconds: number) =>
    new Date(seconds * 1000).toLocaleDateString(i18n.language, { month: "short", day: "numeric" });

  return (
    <Dialog
      open
      title={t("Answer history")}
      description={`${set.title} · ${set.score_mode === "first" ? t("Score counts: first attempt") : t("Score counts: best attempt")}`}
      onClose={onClose}
      closeLabel={t("Close")}
      busy={attempts === null && !error}
      footer={<Button onClick={onClose}>{t("Close")}</Button>}
    >
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--destructive)]">{error}</p>
      ) : attempts === null ? (
        <div aria-busy="true" className="h-24 animate-pulse rounded-lg bg-[var(--muted)]" />
      ) : (
        <ol className="divide-y divide-[var(--border-soft)]">
          {attempts.map((attempt, index) => (
            <li key={attempt.id} data-testid="attempt-row" className="flex items-center gap-3 py-2.5 text-[14px]">
              <span className="w-20 shrink-0 font-semibold text-[var(--foreground)]">{t("Attempt {{n}}", { n: index + 1 })}</span>
              <span className="text-[var(--muted-foreground)]">{day(attempt.submitted_at)}</span>
              <span className="ml-auto font-semibold text-[var(--foreground)]">
                {attempt.score === null ? t("Not graded yet") : `${attempt.score} / ${attempt.max_score}`}
              </span>
              <span className="w-14 shrink-0 text-right">
                {index === bestIndex ? (
                  <StatusChip tone="success">{t("Best")}</StatusChip>
                ) : index === 0 ? (
                  <StatusChip>{t("First")}</StatusChip>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Dialog>
  );
}
