'use client'

import { pageGridClass } from '@/components/layout/FeaturePage'
import { useEffect, useState } from 'react'
import { BookOpen, ChevronRight, Clock, Flag, Route } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { MasteryMapSection } from '@/components/learning/MasteryMapSection'
import CoursesShelf from '@/components/courses/CoursesShelf'
import { useTranslation } from 'react-i18next'
import { apiFetch, apiUrl } from '@/lib/api'
import { scopedUrl } from '@/lib/workspace-scope'
import { bookRoute, practiceRoute } from '@/lib/learning-routes'
import { getPracticeSummary } from '@/lib/practice-api'
import {
  masterySessionRoute,
  masteryOpeningMessage,
  MASTERY_OPENING_SCOPE,
} from '@/lib/mastery-mode'
import { setPendingPrompt } from '@/lib/pending-prompt'
import {
  learningTodos,
  recentLearningActivity,
  type LearningKind,
  type LearningSources,
} from '@/lib/learning-dashboard'
import {
  LearningShell,
  LearningEmptyState,
  LearningErrorState,
  LearningSkeleton,
} from './LearningShell'
import { LearningCard } from './LearningCard'
import { LearningWays } from './LearningWays'
import { LEARNING_SURFACES, learningSurface } from './surfaces'

export function LearningDashboard() {
  const { t } = useTranslation()
  const [sources, setSources] = useState<LearningSources>({
    books: [],
    mastery: [],
    reading: [],
    watching: [],
  })
  const [failed, setFailed] = useState<LearningKind[]>([])
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  // Practice mistakes due across every workspace; null until known.
  const [practiceSummary, setPracticeSummary] = useState<{ due: number; open_mistakes?: number } | null>(null)

  useEffect(() => {
    let alive = true
    let busy = false
    const refresh = async () => {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      let failures: LearningKind[] = []
      let result: LearningSources = { books: [], mastery: [], reading: [], watching: [] }
      try {
        const response = await apiFetch(apiUrl(scopedUrl('/api/dashboard/learning-index', '')), { signal: AbortSignal.timeout(20000) })
        if (!response.ok) throw new Error('Learning index unavailable')
        const payload = await response.json() as { sources: LearningSources; failed: LearningKind[] }
        result = payload.sources
        failures = payload.failed
      } catch { failures = ['books', 'mastery', 'reading', 'watching'] }
      const { books, mastery, reading, watching } = result
      // Due practice is its own source: a failure keeps the last known count
      // and never blocks the rest of the page.
      const summary = await getPracticeSummary('', '*').catch(() => null)
      if (alive && summary !== null) setPracticeSummary(summary)
      if (alive) {
        // Preserve previously loaded content if a refresh fails.
        setSources(previous => ({
          books: failures.includes('books') && !books.length ? previous.books : books,
          mastery: failures.includes('mastery') && !mastery.length ? previous.mastery : mastery,
          reading: failures.includes('reading') && !reading.length ? previous.reading : reading,
          watching: failures.includes('watching') && !watching.length ? previous.watching : watching,
        }))
        setFailed(failures)
        setLoading(false)
      }
      busy = false
    }
    void refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, 30_000)
    return () => {
      alive = false
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [reload])

  const todos = learningTodos(sources)
  const practice = learningSurface('practice')
  const practiceDue = practiceSummary?.due ?? 0
  const openMistakes = practiceSummary?.open_mistakes ?? 0
  const showPractice = practiceDue > 0 || openMistakes > 0
  const recent = recentLearningActivity(sources)
  return (
    <LearningShell
      back={false}
      title={t('Personalized Learning')}
      subtitle={t('One tutor, your own way to learn.')}
    >
      {/* Prototype learning.html: what needs attention leads, then the
          learner's subjects. The ways to learn stay available below them. */}
      {failed.length > 0 && (
        <LearningErrorState
          message={t('Some learning activity could not be loaded: {{sources}}.', {
            sources: LEARNING_SURFACES.filter(surface => surface.kind !== "practice" && failed.includes(surface.kind))
              .map(surface => t(surface.title))
              .join(t('source list separator')),
          })}
          onRetry={() => setReload(value => value + 1)}
        />
      )}
      {loading ? (
        <LearningSkeleton count={4} />
      ) : (
        (todos.reviews.length > 0 || todos.books.length > 0 || showPractice) && (
          <section aria-labelledby="learning-todos" className="mb-10">
            <h2 id="learning-todos" className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-serif text-[24px] font-bold leading-tight text-[var(--foreground)]">
              <span>{t('What needs your attention')}</span>
              <span className="font-sans text-[14px] font-normal text-[var(--muted-foreground)]">
                {t('Due reviews first, then wrong answers, then keep learning.')}
              </span>
            </h2>
            <div className={pageGridClass(3)}>
              {showPractice && (
                <TodoCard
                  key="practice-due"
                  href={practiceRoute(undefined, '')}
                  tone={practiceDue > 0 ? 'warn' : 'bad'}
                  icon={practiceDue > 0 ? <Clock size={18} /> : <Flag size={18} />}
                  title={t(practice.title)}
                  subtitle={practiceDue > 0
                    ? t('{{count}} reviews due', { count: practiceDue })
                    : t('{{count}} questions still wrong', { count: openMistakes })}
                  action={practiceDue > 0 ? t('Go review') : t('Go work on them')}
                />
              )}
              {todos.reviews.map(topic => (
                <TodoCard
                  key={`${topic.content_workspace_id}:${topic.path_id}`}
                  href={scopedUrl(masterySessionRoute(topic.path_id, 'review', '', topic.content_workspace_id || ''), topic.content_workspace_id || '')}
                  tone="plain"
                  icon={<Route size={18} />}
                  title={topic.name || topic.metadata.goal}
                  subtitle={t('{{count}} reviews due', {
                    count: topic.reviews.filter(review => review.due).length,
                  })}
                  action={t('Start review')}
                  onClick={() =>
                    setPendingPrompt(
                      masteryOpeningMessage('review', t, {
                        dueTitles: topic.reviews
                          .filter(review => review.due)
                          .slice(0, 5)
                          .map(review => review.knowledge_point_name),
                      }),
                      MASTERY_OPENING_SCOPE
                    )
                  }
                />
              ))}
              {todos.books.map(book => (
                <TodoCard
                  key={`${book.content_workspace_id}:${book.id}`}
                  href={scopedUrl(bookRoute(book.id, null, ""), book.content_workspace_id || "")}
                  tone="plain"
                  icon={<BookOpen size={18} />}
                  title={book.title}
                  subtitle={
                    <>
                      {book.status === 'paused' ? t('Paused') : t('Compiling')}
                      {book.status === 'paused' && book.metadata.pause_reason
                        ? ` · ${book.metadata.pause_reason}`
                        : ''}
                    </>
                  }
                  action={t('Open')}
                />
              ))}
            </div>
          </section>
        )
      )}
      <div className="mb-10">
        <CoursesShelf variant="section" />
      </div>
      {/* Prototype learning.html: the mastery map follows the subjects, with its
          own loading rows; when the paths could not load and none are known it
          says so with a retry, so a failure never reads as "no map yet". */}
      <MasteryMapSection
        topics={sources.mastery.filter(topic => topic.metadata.status !== 'archived')}
        state={loading ? 'loading' : failed.includes('mastery') && sources.mastery.length === 0 ? 'error' : 'ready'}
        onRetry={() => setReload(value => value + 1)}
      />
      <LearningWays />
      {!loading && (
        <>
          {recent.length > 0 && (
            <section aria-labelledby="learning-recent">
              <h2 id="learning-recent" className="mb-4 font-serif text-[24px] font-bold leading-tight text-[var(--foreground)]">
                {t('Recent activity')}
              </h2>
              <div className={pageGridClass(2)}>
                {recent.map(item => {
                  const surface = learningSurface(item.kind)
                  return (
                    <LearningCard
                      key={item.key}
                      href={item.href}
                      title={item.title}
                      updatedAt={item.updatedAt}
                      progress={item.progress}
                      subtitle={<>{t(surface.title)}{item.workspaceName ? ` · ${item.workspaceName}` : ""}</>}
                      icon={<surface.icon size={19} />}
                    />
                  )
                })}
              </div>
            </section>
          )}
          {!recent.length && failed.length === 0 && (
            <LearningEmptyState
              title={t('Your next learning journey starts here')}
              description={t('Choose a book, a topic, a collection or a video to begin.')}
            />
          )}
        </>
      )}
    </LearningShell>
  )
}

const TODO_TONES = {
  warn: 'bg-[var(--warning-surface)] text-[var(--warning-foreground)]',
  bad: 'bg-destructive-soft text-destructive',
  plain: 'bg-[var(--inset)] text-[var(--muted-foreground)]',
} as const

/** A to-do card from the prototype's "该做的事": tinted icon, title, detail and the action. */
function TodoCard({
  href,
  onClick,
  tone,
  icon,
  title,
  subtitle,
  action,
}: {
  href: string
  onClick?: () => void
  tone: keyof typeof TODO_TONES
  icon: ReactNode
  title: string
  subtitle: ReactNode
  action: string
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex min-w-0 gap-3.5 rounded-lg border border-[var(--border)] bg-[var(--card)] p-5"
    >
      <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${TODO_TONES[tone]}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-semibold text-[var(--foreground)]">{title}</span>
        <span className="mt-1 line-clamp-2 block text-[13px] text-[var(--muted-foreground)]">{subtitle}</span>
        <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--foreground)]">
          {action}
          <ChevronRight size={14} aria-hidden />
        </span>
      </span>
    </Link>
  )
}
