"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { MessageCircle } from "lucide-react";

import { useCapabilityAccess } from "@/components/access/CapabilityAccessContext";
import { openTutor, useTutorFocus, type TutorFocus } from "@/lib/tutor-focus";
import { PageTitle } from "@/components/layout/PageTitle";

const TutorPane = dynamic(() => import("@/components/tutor/TutorPane"), { ssr: false });

export interface StudyStep {
  key: string;
  label: string;
  state: "done" | "now" | "todo";
  onSelect?: () => void;
}

/**
 * Where something is actually studied (docs/design/prototype/study.html): its
 * title and where one is in it, the text on a page of its own, the contents to
 * its left when it has any, and the tutor beside it. Below 1181px the tutor
 * steps aside and opens as the drawer.
 */
export function StudyScene({
  title,
  meta,
  actions,
  steps,
  contents,
  contentsLabel,
  focus,
  tutorTitle,
  children,
}: {
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  /** The line of stages under the title: one segment each. */
  steps?: readonly StudyStep[];
  contents?: ReactNode;
  contentsLabel?: string;
  /** What the tutor is told is on screen. */
  focus: TutorFocus;
  tutorTitle?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const tutor = useCapabilityAccess().has("llm");
  useTutorFocus(focus.title, focus.detail);
  return (
    <div className="dt-study" data-tutor={tutor || undefined}>
      <div className="min-h-0 min-w-0 overflow-y-auto" data-feature-page>
        <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-4 md:px-6 md:pt-5">
          <header className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <PageTitle className="min-w-0 text-[22px] font-semibold leading-snug tracking-[-0.01em] md:text-[24px]">{title}</PageTitle>
            {meta ? <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--muted-foreground)]">{meta}</div> : null}
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {actions}
              {tutor ? (
                <button type="button" onClick={() => openTutor()} className="dt-study-ask inline-flex h-9 items-center gap-2 rounded-sm border border-[var(--border)] bg-[var(--card)] px-3 text-[14px] font-medium shadow-[var(--shadow-control)] hover:border-[var(--border-hover)]">
                  <MessageCircle size={16} strokeWidth={1.8} aria-hidden="true" />
                  {t("Tutor")}
                </button>
              ) : null}
            </div>
          </header>
          {steps?.length ? (
            <ol className="dt-study-steps mb-4">
              {steps.map((step) => (
                <li key={step.key} data-state={step.state}>
                  <button type="button" disabled={!step.onSelect} aria-current={step.state === "now" ? "step" : undefined} onClick={step.onSelect}>
                    <i aria-hidden="true" />
                    <span>{step.label}</span>
                    {step.state === "done" ? <em className="sr-only">{t("Finished")}</em> : null}
                  </button>
                </li>
              ))}
            </ol>
          ) : null}
          <div className={contents ? "dt-study-body" : undefined}>
            {contents ? <nav aria-label={contentsLabel ?? (t("Contents") as string)} className="dt-study-contents">{contents}</nav> : null}
            <div className="min-w-0">{children}</div>
          </div>
        </div>
      </div>
      {tutor ? <TutorPane focus={focus} title={tutorTitle} /> : null}
    </div>
  );
}
