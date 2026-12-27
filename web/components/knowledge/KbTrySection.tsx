"use client";

import { FileText } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { inputClass } from "@/components/common/form-styles";
import { tryKnowledgeBase, type KnowledgeHit } from "@/features/knowledge/api/client";
import { errorText } from "@/lib/server-message";
import { Button } from "@/shared/ui/Button";
import { Panel } from "@/shared/ui/Panel";

/** Ask the knowledge base itself: which passages the tutor would have to go by (prototype kb.html). */
export default function KbTrySection({ kbName }: { kbName: string }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [found, setFound] = useState<{ query: string; hits: KnowledgeHit[] } | null>(null);
  const look = async (event: FormEvent) => {
    event.preventDefault();
    const words = query.trim();
    if (!words || busy) return;
    setBusy(true);
    setError("");
    try {
      const { hits, problem } = await tryKnowledgeBase(kbName, words);
      setFound(problem ? null : { query: words, hits });
      if (problem) setError(t(problem));
    } catch (reason) {
      setFound(null);
      setError(errorText(reason, t));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title={t("Try a lookup")} note={t("See which passages the tutor would find here")}>
      <form onSubmit={(event) => void look(event)} className="flex gap-2">
        <input className={`${inputClass} min-w-0 flex-1`} value={query} maxLength={500} aria-label={t("What to look up")}
          placeholder={t("Write a question the way you would ask the tutor")} onChange={(event) => setQuery(event.target.value)} />
        <Button type="submit" loading={busy} disabled={!query.trim()}>{t("Look it up")}</Button>
      </form>
      <div className="mt-4" aria-live="polite" aria-busy={busy || undefined}>
        {error ? <p role="alert" className="text-[13px] text-destructive">{error}</p> : null}
        {busy ? <div className="space-y-2.5"><span className="dt-sk block h-16 w-full rounded-sm" /><span className="dt-sk block h-16 w-full rounded-sm" /></div>
          : found?.hits.length ? (
            <div className="dt-change" key={found.query}>
              <ol className="divide-y divide-[var(--border-soft)]">
                {found.hits.map((hit, index) => (
                  <li key={index} className="py-3 text-[14px] first:pt-0">
                    <p className="flex items-center gap-2 text-[13px]">
                      <FileText size={14} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-[var(--muted-foreground)]" />
                      <b className="min-w-0 truncate font-medium">{hit.title || t("Merged from several documents")}</b>
                      {hit.page ? <span className="shrink-0 text-[var(--muted-foreground)]">{t("Page {{page}}", { page: hit.page })}</span> : null}
                      {hit.score !== null ? <span className="ml-auto shrink-0 tabular-nums text-[var(--muted-foreground)]" title={t("How closely it matches; only comparable within one lookup")}>{hit.score.toFixed(2)}</span> : null}
                    </p>
                    <p className="mt-1.5 line-clamp-6 whitespace-pre-line leading-relaxed text-[var(--ink-secondary)]">{hit.text}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-[13px] text-[var(--muted-foreground)]">{t("Asked this with the knowledge base chosen, the tutor answers from these and says where each comes from.")}</p>
            </div>
          ) : found ? <p className="text-[13px] text-[var(--muted-foreground)]">{t("Nothing here fits that. Try other words, or check that the documents have been indexed.")}</p> : null}
      </div>
    </Panel>
  );
}
