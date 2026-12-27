'use client'

import { useEffect, useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { DetailSection } from '@/shared/ui/ListDetail'
import { getPracticeInsight, type PracticeInsight } from '@/lib/practice-api'

/** "November 20": a day in the question's history. */
export const formatDay = (seconds: number, language: string) =>
  new Date(seconds * 1000).toLocaleDateString(language, { month: 'long', day: 'numeric' })

/** Whole local days from today to a timestamp: 0 today, 1 tomorrow. */
function daysFromToday(seconds: number) {
  const day = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  return Math.round((day(new Date(seconds * 1000)) - day(new Date())) / 86400000)
}

/** "tomorrow" / "Dec 8": how the next-review date reads in a sentence. */
export function useReviewDay() {
  const { t, i18n } = useTranslation()
  return (seconds: number) =>
    daysFromToday(seconds) <= 0
      ? t('later today')
      : daysFromToday(seconds) === 1
        ? t('tomorrow')
        : formatDay(seconds, i18n.language)
}

const STATUS_TONE: Record<string, string> = {
  mastered: 'bg-success-surface text-success-foreground',
  learning: 'bg-warning-surface text-warning-foreground',
}
const STATUS_LABEL: Record<string, string> = {
  mastered: 'Mastered',
  learning: 'Learning',
  new: 'Not started',
}

/**
 * Prototype 这道题的来历 / 知识点掌握: the question's history and its knowledge
 * point, beside the question being answered. ``revision`` reloads it after a
 * review is saved.
 */
export function QuestionInsight({
  id,
  workspaceId,
  revision = 0,
  onLoaded,
  inDetail = false,
}: {
  id: number
  workspaceId?: string
  revision?: number
  onLoaded?: (insight: PracticeInsight) => void
  /** Sections of a list page's detail column instead of cards of their own. */
  inDetail?: boolean
}) {
  const { t, i18n } = useTranslation()
  const reviewDay = useReviewDay()
  const [insight, setInsight] = useState<PracticeInsight | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    setFailed(false)
    getPracticeInsight(id, workspaceId)
      .then(result => {
        if (!active) return
        setInsight(result)
        onLoaded?.(result)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, workspaceId, revision])

  if (failed)
    return (
      <p className={inDetail ? 'border-b border-[var(--border-soft)] px-5 py-4 text-[13px] text-muted-foreground' : 'rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground'}>
        {t('The history of this question could not be loaded.')}
      </p>
    )
  if (!insight || insight.entry_id !== id)
    return <div aria-busy="true" className="h-64 animate-pulse rounded-lg bg-[var(--inset)]" />

  const mastery = insight.mastery
  const origin = mastery?.source === 'path' ? mastery : null
  const past = insight.timeline
  const Part = inDetail ? DetailSection : InsightCard
  return (
    <div className={inDetail ? 'border-b border-[var(--border-soft)]' : 'space-y-4'}>
      <Part title={t('Where this question came from')}>
        <p className="text-[14px] font-semibold">
          {origin
            ? t('Mastery Path · level {{n}}', { n: origin.ordinal })
            : insight.course_name || insight.material_title || t('Practice')}
        </p>
        {(origin || insight.course_name) && (
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            {[insight.course_name, origin?.path_name, origin?.module_name].filter(Boolean).join(' › ')}
          </p>
        )}
        <ol className="mt-4 space-y-3.5">
          {past.map((event, index) => {
            const tone =
              event.correct === true
                ? 'bg-[var(--success)]'
                : event.correct === false
                  ? 'bg-[var(--destructive)]'
                  : 'bg-[var(--muted-foreground)]'
            const verdict =
              event.correct === null
                ? t('Saved to the question bank')
                : event.correct
                  ? t('Answered correctly')
                  : t('Answered wrong')
            return (
              <li key={`${event.kind}-${index}`} className="flex gap-2.5">
                <span aria-hidden="true" className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${tone}`} />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold">
                    {formatDay(event.at, i18n.language)} · {verdict}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {event.correct === false && event.reason
                      ? event.reason
                      : event.kind === 'captured'
                      ? event.answer
                        ? t('Your answer: {{answer}}', { answer: event.answer })
                        : t('First saved')
                      : t('Review {{n}}', {
                          n: past.slice(0, index + 1).filter(item => item.kind === 'review').length,
                        })}
                  </p>
                </div>
              </li>
            )
          })}
          <li className="flex gap-2.5">
            <span
              aria-hidden="true"
              className="mt-[6px] h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[var(--warning)]"
            />
            <div>
              <p className="text-[13px] font-semibold">
                {t('Today · review {{n}}', { n: insight.review_number })}
              </p>
              <p className="text-[12px] text-muted-foreground">
                {insight.open_mistake
                  ? t('Answer it right this time and the mistake is closed')
                  : t('Answer it right and it comes back later')}
              </p>
            </div>
          </li>
        </ol>
      </Part>

      <Part title={t('Knowledge point')}>
        {mastery ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-[14px] font-semibold">{mastery.name}</p>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] ${STATUS_TONE[mastery.status] ?? 'bg-[var(--inset)] text-muted-foreground'}`}
              >
                {t(STATUS_LABEL[mastery.status] ?? 'Not started')}
              </span>
            </div>
            <div className="my-3 flex flex-wrap gap-1.5" aria-label={t('Recent answers')}>
              {mastery.attempts.map((attempt, index) => (
                <span
                  key={index}
                  className={`grid h-7 w-8 place-items-center rounded-lg text-[12px] ${attempt.correct ? 'bg-success-surface text-success-foreground' : 'bg-destructive-soft text-destructive'}`}
                >
                  {attempt.correct ? t('Right') : t('Wrong')}
                </span>
              ))}
              <span
                aria-label={t('This answer')}
                className="h-7 w-8 rounded-lg border border-dashed border-[var(--inset-border)] bg-[var(--card)]"
              />
            </div>
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              {mastery.attempts.length
                ? t('{{correct}} of the last {{count}} answers were right.', {
                    correct: mastery.correct_count,
                    count: mastery.attempts.length,
                  })
                : t('No answers on this point yet.')}{' '}
              {t('This answer counts too: right, next review {{good}}; wrong, {{again}}.', {
                good: reviewDay(insight.preview.good),
                again: reviewDay(insight.preview.again),
              })}
            </p>
          </>
        ) : (
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            {t('This question is not tied to a knowledge point. Tag it in the question bank to track one.')}{' '}
            {t('Right, next review {{good}}; wrong, {{again}}.', {
              good: reviewDay(insight.preview.good),
              again: reviewDay(insight.preview.again),
            })}
          </p>
        )}
      </Part>
    </div>
  )
}

function InsightCard({ title, children }: { title: ReactNode; children: ReactNode }) {
  const heading = useId()
  return (
    <section aria-labelledby={heading} className="rounded-lg border border-border bg-card p-5">
      <h3 id={heading} className="mb-3 text-[12px] text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}
