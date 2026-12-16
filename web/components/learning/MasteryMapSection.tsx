"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { TutorFace, faceForKey } from "@/components/common/TutorFace";
import { InlineAlert } from "@/shared/ui/InlineAlert";
import type { MapKnowledgePoint, MasteryTopic } from "@/lib/learning-api";
import { MASTERY_HOME, masteryTopicRoute } from "@/lib/learning-routes";
import { DEFAULT_MASTERY_MODE, masterySessionRoute } from "@/lib/mastery-mode";
import { listAuthorTemplates, type AuthorTemplate } from "@/lib/teaching-api";
import { PublishTemplateDialog } from "@/components/space/learning/PublishTemplateDialog";
import { isAuthorInstance, templateForTopic } from "@/components/space/learning/teaching";

/** A knowledge point's mark on the trail (prototype learning.html `LG_ST`). */
type PointState = "ok" | "mark" | "cur" | "re" | "todo";

const LEGEND: [PointState, string][] = [
  ["ok", "Mastered"],
  ["mark", "Marked as mastered"],
  ["cur", "Learning"],
  ["re", "Needs reassessment"],
  ["todo", "Not started"],
];

function stateOf(point: MapKnowledgePoint): PointState {
  if (point.needs_reassessment) return "re";
  if (point.status === "mastered") return point.mastery_source === "learner" ? "mark" : "ok";
  if (point.status === "learning") return "cur";
  return "todo";
}

const BUTTON = "inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-sm px-3 text-[13px] font-medium";

/**
 * Prototype learning.html "精通之路地图": each path one row — its name and
 * counts, its knowledge points as a trail grouped by module, the next one, and
 * the ways in. With no path yet, a blank map invites drawing the first.
 */
export function MasteryMapSection({
  topics,
  state = "ready",
  onRetry,
}: {
  topics: MasteryTopic[];
  /** Prototype learning.html: the map's own loading rows and its failure banner. */
  state?: "ready" | "loading" | "error";
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  // Paths this account authored and published: their rows add the author's
  // report and an update (prototype learning.html). Unread, the rows simply
  // keep the learner's ways in.
  const [templates, setTemplates] = useState<AuthorTemplate[]>([]);
  const [publishing, setPublishing] = useState<{ topic: MasteryTopic; template: AuthorTemplate } | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [reads, setReads] = useState(0);
  useEffect(() => {
    let active = true;
    listAuthorTemplates()
      .then((next) => {
        const owned = next.filter((template) => template.is_owner);
        // Most learners author nothing: leave the empty list as it is.
        if (active) setTemplates((current) => (owned.length || current.length ? owned : current));
      })
      .catch(() => {
        if (active) setTemplates((current) => (current.length ? [] : current));
      });
    return () => {
      active = false;
    };
  }, [reads]);
  const authorOf = (topic: MasteryTopic) => {
    if (isAuthorInstance(topic)) return undefined;
    const template = templateForTopic(templates, topic);
    return template && template.current_revision > 0 ? template : undefined;
  };
  const points = topics.flatMap((topic) => topic.map.modules.flatMap((module) => module.knowledge_points));
  const mastered = points.filter((point) => point.status === "mastered").length;
  return (
    <section aria-label={t("Mastery path map")} className="mb-10">
      <h2 id="mastery-map-title" className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-serif text-[24px] font-bold leading-tight text-[var(--foreground)]">
        <span>{t("Mastery path map")}</span>
        {state === "loading" && (
          <span className="font-sans text-[14px] font-normal text-[var(--muted-foreground)]">{t("Loading…")}</span>
        )}
        {state === "ready" && topics.length > 0 && (
          <span className="font-sans text-[14px] font-normal text-[var(--muted-foreground)]">
            {t("{{count}} topics · {{mastered}} / {{total}} knowledge points mastered", {
              count: topics.length,
              mastered,
              total: points.length,
            })}
          </span>
        )}
      </h2>
      {state === "loading" ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          {[0, 1].map((key) => (
            <div key={key} data-testid="mastery-map-skeleton" className="h-24 animate-pulse rounded-lg border border-[var(--border-soft)] bg-[var(--muted)]" />
          ))}
        </div>
      ) : state === "error" ? (
        <InlineAlert
          role="alert"
          tone="warning"
          title={t("The map did not load")}
          action={onRetry && (
            <button type="button" onClick={onRetry}
              className={`${BUTTON} flex-none border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--border-hover)]`}>
              {t("Retry")}
            </button>
          )}
        >
          {t("The network dropped or the service is briefly unavailable. Your progress is safe.")}
        </InlineAlert>
      ) : topics.length === 0 ? (
        <div className="flex flex-col gap-6 rounded-3xl border-[1.5px] border-dashed border-[var(--border-hover)] bg-[var(--inset)] p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h3 className="mb-1.5 font-serif text-[24px] font-bold text-[var(--foreground)]">{t("The map is still a blank page")}</h3>
            <p className="mb-4 max-w-[460px] text-[14px] leading-relaxed text-[var(--muted-foreground)]">
              {t("Name what you want to master and pick the material; the tutor breaks it into knowledge points with you and puts them in order. Each one you master lights up here.")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href={MASTERY_HOME} className={`${BUTTON} flex-none bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90`}>
                {t("Draw the first map")}
              </Link>
              <Link href="/market?kind=mastery_path"
                className={`${BUTTON} flex-none border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--border-hover)]`}>
                {t("Find a ready-made one in the market")}
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          <ul className="mb-3 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[12px] text-[var(--muted-foreground)]" aria-label={t("Legend")}>
            {LEGEND.map(([state, label]) => (
              <li key={state} className="inline-flex items-center gap-1.5">
                <span className="dt-map-point" data-state={state} aria-hidden />
                {t(label)}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3">
            {topics.map((topic) => (
              <MapRow
                key={topic.path_id}
                topic={topic}
                template={authorOf(topic)}
                onPublish={(template, button) => {
                  trigger.current = button;
                  setPublishing({ topic, template });
                }}
              />
            ))}
          </div>
        </>
      )}
      {publishing && (
        <PublishTemplateDialog
          topic={publishing.topic}
          template={publishing.template}
          returnFocusRef={trigger}
          onClose={() => setPublishing(null)}
          onPublished={() => {
            setPublishing(null);
            setReads((n) => n + 1);
          }}
        />
      )}
    </section>
  );
}

function MapRow({
  topic,
  template,
  onPublish,
}: {
  topic: MasteryTopic;
  /** Set when this account authored and published the path. */
  template?: AuthorTemplate;
  onPublish: (template: AuthorTemplate, trigger: HTMLButtonElement) => void;
}) {
  const { t } = useTranslation();
  const { map } = topic;
  const all = map.modules.flatMap((module) => module.knowledge_points);
  const states = all.map(stateOf);
  const ok = states.filter((state) => state === "ok" || state === "mark").length;
  const learning = states.filter((state) => state === "cur").length;
  const reassess = states.filter((state) => state === "re").length;
  const name = map.name || topic.name;
  // Where each module's points start in `states` (one flat list for the whole path).
  const starts = map.modules.map((_, i) => map.modules.slice(0, i).reduce((n, m) => n + m.knowledge_points.length, 0));
  return (
    <div data-testid="mastery-map-row"
      className="grid items-center gap-x-6 gap-y-4 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-5 py-[18px] lg:grid-cols-[260px_minmax(0,1fr)_220px]">
      <div className="flex min-w-0 items-start gap-3">
        <TutorFace kind={faceForKey(`path:${topic.path_id}`)} size={40} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-snug text-[var(--foreground)]">{name}</p>
          {(topic.metadata.description || topic.metadata.goal) && (
            <p className="truncate text-[12px] text-[var(--muted-foreground)]">{topic.metadata.description || topic.metadata.goal}</p>
          )}
          <p className="mt-2 flex flex-wrap gap-1.5 text-[12px]">
            <span className="rounded-full bg-success-surface px-2 py-0.5 font-medium text-success-foreground">
              {t("Mastered {{done}}/{{total}}", { done: ok, total: all.length })}
            </span>
            {learning > 0 && (
              <span className="rounded-full bg-warning-surface px-2 py-0.5 font-medium text-warning-foreground">
                {t("Learning {{count}}", { count: learning })}
              </span>
            )}
            {reassess > 0 && (
              <span className="rounded-full bg-[color-mix(in_srgb,var(--destructive)_12%,var(--card))] px-2 py-0.5 font-medium text-[var(--destructive)]">
                {t("Needs reassessment {{count}}", { count: reassess })}
              </span>
            )}
            {map.due_reviews > 0 && (
              <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 font-medium text-[var(--muted-foreground)]">
                {t("{{count}} due", { count: map.due_reviews })}
              </span>
            )}
          </p>
        </div>
      </div>
      <div className="min-w-0">
        <ol className="flex flex-wrap items-center gap-y-2.5" aria-label={t("Knowledge points of {{name}}", { name })}>
          {map.modules.map((module, moduleIndex) => (
            <Fragment key={module.id}>
              {moduleIndex > 0 && <span className="dt-map-gap" aria-hidden />}
              {module.knowledge_points.map((point, pointIndex) => {
                const state = states[starts[moduleIndex] + pointIndex];
                return (
                  <li key={point.id} data-state={state} className="flex items-center" title={`${point.name} · ${t(LEGEND.find(([key]) => key === state)?.[1] ?? "")}`}>
                    {pointIndex > 0 && <span className="dt-map-link" data-done={state === "ok" || state === "mark" ? "true" : undefined} aria-hidden />}
                    <span className="dt-map-point dt-map-point-lg" data-state={state} />
                    <span className="sr-only">{point.name}</span>
                  </li>
                );
              })}
            </Fragment>
          ))}
        </ol>
        <p className="mt-2.5 text-[13px] text-[var(--foreground)]">
          {map.complete ? (
            t("All mastered")
          ) : (
            <>
              <span className="text-[var(--muted-foreground)]">{t("Next:")} </span>
              <b className="font-semibold">{topic.next?.knowledge_point_name}</b>
            </>
          )}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-1.5">
          {!map.complete && (
            <Link href={masterySessionRoute(topic.path_id, DEFAULT_MASTERY_MODE)}
              className={`${BUTTON} bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90`}>
              {t("Keep going")}
            </Link>
          )}
          {map.due_reviews > 0 && (
            <Link href={masterySessionRoute(topic.path_id, "review")}
              className={`${BUTTON} border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--border-hover)]`}>
              {t("Start review")}
            </Link>
          )}
        </div>
        {template && (
          // Wraps in languages whose two labels outgrow the 220px column.
          <div className="flex flex-wrap gap-1.5">
            <Link href={`/reports?kind=mastery_path&id=${encodeURIComponent(template.id)}`}
              className={`${BUTTON} border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--border-hover)]`}>
              {t("Learning report")}
            </Link>
            <button type="button" onClick={(event) => onPublish(template, event.currentTarget)}
              className={`${BUTTON} border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--border-hover)]`}>
              {t("Publish update")}
            </button>
          </div>
        )}
        <Link href={masteryTopicRoute(topic.path_id, topic.content_workspace_id)}
          className="self-center text-[12px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
          {t("Open the outline")}
        </Link>
      </div>
    </div>
  );
}
