"use client";

import { Check, CircleAlert, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { outcomeOf, setBatchHost, type BatchOutcome, type BatchRequest } from "@/lib/batch";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";

type State = "waiting" | "doing" | "done" | "failed";

/** Draws the batches started through `runBatch()`: one line per item, as it happens. */
export default function BatchHost() {
  const { t } = useTranslation();
  const [request, setRequest] = useState<BatchRequest | null>(null);
  const [states, setStates] = useState<Record<string, State>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const settle = useRef<((outcome: BatchOutcome) => void) | null>(null);
  const progress = useRef<Record<string, State>>({});
  const list = useRef<HTMLUListElement>(null);
  // Stopping lets the one being done finish: what was sent cannot be called back.
  const stop = useRef(false);
  const [phase, setPhase] = useState<"running" | "stopping" | "ended">("running");

  // All went well: the list leaves by itself, unless it was closed first and another batch is up.
  const leaving = useRef(0);

  const finish = useCallback(() => {
    window.clearTimeout(leaving.current);
    const entries = Object.entries(progress.current);
    const keys = (wanted: State) => entries.filter(([, state]) => state === wanted).map(([key]) => key);
    settle.current?.(outcomeOf(keys("done"), keys("failed"), keys("waiting")));
    settle.current = null;
    setRequest(null);
  }, []);
  const run = useCallback(async (job: BatchRequest, keys: string[]) => {
    const mark = (key: string, state: State) => {
      progress.current = { ...progress.current, [key]: state };
      setStates(progress.current);
    };
    stop.current = false;
    setPhase("running");
    for (const key of keys) {
      if (stop.current) break;
      mark(key, "doing");
      list.current?.querySelector(`[data-key="${CSS.escape(key)}"]`)?.scrollIntoView?.({ block: "nearest" });
      try {
        await job.work(key);
        mark(key, "done");
      } catch (reason) {
        setErrors((previous) => ({ ...previous, [key]: reason instanceof Error ? reason.message : String(reason) }));
        mark(key, "failed");
      }
    }
    setPhase("ended");
    if (Object.values(progress.current).every((state) => state === "done")) leaving.current = window.setTimeout(finish, 500);
  }, [finish]);

  useEffect(() => {
    setBatchHost((next) => new Promise((resolve) => {
      settle.current = resolve;
      progress.current = Object.fromEntries(next.items.map((item) => [item.key, "waiting" as const]));
      setStates(progress.current);
      setErrors({});
      setRequest(next);
      void run(next, next.items.map((item) => item.key));
    }));
    return () => setBatchHost(null);
  }, [run]);

  if (!request) return null;
  const count = (state: State) => request.items.filter((item) => states[item.key] === state).length;
  const done = count("done");
  const failed = count("failed");
  const left = count("waiting");
  const busy = phase !== "ended";
  // Once it is over, what needs a look comes first.
  const rank = (key: string) => (busy ? 0 : { failed: 0, waiting: 1, doing: 2, done: 3 }[states[key] ?? "waiting"]);
  const items = [...request.items].sort((a, b) => rank(a.key) - rank(b.key));
  return (
    <Dialog open size="sm" busy={busy} title={request.title} closeLabel={t("Close") as string} onClose={finish}
      footer={busy ? (
        <Button variant="secondary" disabled={phase === "stopping"} onClick={() => { stop.current = true; setPhase("stopping"); }}>{t(phase === "stopping" ? "Stopping…" : "Stop")}</Button>
      ) : failed || left ? (
        <>
          <Button variant="secondary" onClick={finish}>{t("Close")}</Button>
          <Button variant="primary" onClick={() => void run(request, request.items.filter((item) => states[item.key] !== "done").map((item) => item.key))}>{t(left ? "Do the rest" : "Try the failed ones again")}</Button>
        </>
      ) : undefined}>
      <p aria-live="polite" className="text-[13px] text-[var(--muted-foreground)]">
        {t("{{done}} of {{total}} done", { done, total: request.items.length })}{failed ? ` · ${t("{{count}} failed", { count: failed })}` : ""}{!busy && left ? ` · ${t("{{count}} not started", { count: left })}` : ""}
      </p>
      <div role="progressbar" aria-label={request.title} aria-valuemin={0} aria-valuemax={request.items.length} aria-valuenow={done + failed} className="my-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
        <span className="dt-job-bar block h-full rounded-full bg-[var(--brand)]" style={{ width: `${((done + failed) / request.items.length) * 100}%` }} />
      </div>
      <ul ref={list} className="max-h-[min(18rem,45dvh)] divide-y divide-[var(--border-soft)] overflow-y-auto">
        {items.map((item) => {
          const state = states[item.key];
          return (
            <li key={item.key} data-key={item.key} data-state={state} className="flex items-start gap-2.5 py-2 text-[13px]">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center">
                {state === "done" ? <Check size={14} aria-hidden="true" className="text-[var(--success)]" />
                  : state === "failed" ? <CircleAlert size={14} aria-hidden="true" className="text-[var(--destructive)]" />
                    : state === "doing" ? <Loader2 size={14} aria-hidden="true" className="animate-spin text-[var(--primary)]" />
                      : <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--border-hover)]" />}
              </span>
              <span className={`min-w-0 flex-1 ${state === "waiting" ? "text-[var(--muted-foreground)]" : ""}`}>
                <span className="block truncate">{item.label}</span>
                {state === "failed" && errors[item.key] ? <span className="block text-[12px] text-[var(--destructive)]">{errors[item.key]}</span> : null}
              </span>
              <span className="sr-only">{t({ waiting: "Waiting", doing: "Working", done: "Done", failed: "Failed" }[state ?? "waiting"])}</span>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
