'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  List,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import Modal from '@/components/common/Modal'
import { PageContainer, pageActionClass } from '@/components/layout/FeaturePage'
import { listNotebookEntries } from '@/lib/notebook-api'
import { SegmentedTabs } from '@/components/ui/SegmentedTabs'
import { LoadingCard, LoadingRows } from '@/shared/ui/LoadingRows'
import { Skeleton } from '@/shared/ui/Skeleton'
import { QuestionBankSection } from '@/components/space/question-bank'
import { useChatWorkspaces } from '@/hooks/useChatWorkspaces'
import { listCourses, type StudyCourse } from '@/lib/courses-api'
import { notify } from '@/lib/notifications'
import {
  getPracticeAnalytics,
  getPracticeQueue,
  getPracticeSummary,
  type PracticeAnalytics,
  type PracticeRef,
  type PracticeSummary,
} from '@/lib/practice-api'
import { listAssigned, type AssignedSet } from '@/lib/practice-sets-api'
import { practiceRoute } from '@/lib/learning-routes'
import { LearningErrorState } from '../LearningShell'
import { useLearningCreation } from '../LibraryWorkspace'
import { PracticeImport } from './PracticeImport'
import { PracticeInsights } from './PracticeInsights'
import { PracticeSession } from './PracticeSession'
import { useReviewDay } from './QuestionInsight'

type Tab = 'today' | 'bank' | 'mistakes' | 'sets' | 'stats'
const TABS: { key: Tab; icon: LucideIcon; label: string }[] = [
  { key: 'today', icon: Clock, label: "Today's review" },
  { key: 'bank', icon: List, label: 'Question Bank' },
  { key: 'mistakes', icon: Flag, label: 'Mistakes' },
  { key: 'sets', icon: Copy, label: 'Practice sets' },
  { key: 'stats', icon: BarChart3, label: 'Practice analytics' },
]
const isTab = (value: string | null): value is Tab => TABS.some(tab => tab.key === value)

/**
 * The practice page (prototype practice.html): a sidebar of today's review,
 * the question bank, mistakes, practice sets and analytics with their counts,
 * the review scope and import; the chosen part fills the rest of the screen.
 * ``?tab=`` keeps the part, ``?course=`` the subject scope.
 */
export function PracticeHub() {
  const { t } = useTranslation()
  const router = useRouter()
  const search = useSearchParams()
  const tab: Tab = isTab(search.get('tab')) ? (search.get('tab') as Tab) : 'today'
  const courseId = search.get('course')?.trim() || ''
  const { workspaces } = useChatWorkspaces()
  // Without a subject, the scope is a workspace: all of them ("*") or one.
  const [workspace, setWorkspace] = useState('*')
  const scopeWorkspace = courseId ? undefined : workspace
  const [courses, setCourses] = useState<StudyCourse[]>([])
  const [summary, setSummary] = useState<PracticeSummary | null>(null)
  const [sets, setSets] = useState<AssignedSet[] | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [importing, setImporting] = useState(search.get('create') === '1')
  const creation = useLearningCreation(() => setImporting(true))
  const sequence = useRef(0)

  const refresh = useCallback(async () => {
    const request = ++sequence.current
    try {
      const next = await getPracticeSummary(courseId, scopeWorkspace)
      if (request !== sequence.current) return
      setSummary(next)
      setError(
        next.unavailable_workspaces?.length
          ? t('Some workspaces could not be loaded. Available content is shown.')
          : ''
      )
    } catch (err) {
      if (request === sequence.current) setError(err instanceof Error ? err.message : String(err))
    }
  }, [courseId, scopeWorkspace, t])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 60000)
    window.addEventListener('focus', refresh)
    return () => {
      // Invalidate requests when the scope changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      sequence.current++
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [refresh, revision])

  useEffect(() => {
    let active = true
    listCourses()
      .then(rows => active && setCourses(rows.filter(course => course.status !== 'archived')))
      .catch(() => undefined)
    listAssigned()
      .then(rows => active && setSets(rows))
      .catch(() => active && setSets([]))
    return () => {
      active = false
    }
  }, [revision])

  const go = (next: { tab?: Tab; course?: string | null }) => {
    const params = new URLSearchParams(search.toString())
    if (next.tab) {
      if (next.tab === 'today') params.delete('tab')
      else params.set('tab', next.tab)
    }
    if (next.course !== undefined) {
      if (next.course) params.set('course', next.course)
      else params.delete('course')
    }
    params.delete('create')
    router.replace(practiceRoute(params), { scroll: false })
  }

  const counts: Record<Tab, number | null> = {
    today: summary?.due ?? null,
    bank: summary?.total ?? null,
    mistakes: summary ? (summary.open_mistakes ?? summary.mistakes) : null,
    sets: sets?.length ?? null,
    stats: null,
  }
  const scopeValue = courseId ? `course:${courseId}` : `ws:${workspace}`
  const scopeSelect = (
    <label className="block">
      <span className="text-[12px] text-muted-foreground">{t('Review scope')}</span>
      <select
        aria-label={t('Review scope')}
        value={scopeValue}
        onChange={event => {
          const [kind, value] = [
            event.target.value.slice(0, event.target.value.indexOf(':')),
            event.target.value.slice(event.target.value.indexOf(':') + 1),
          ]
          setSummary(null)
          if (kind === 'course') go({ course: value })
          else {
            setWorkspace(value)
            go({ course: null })
          }
        }}
        className="mt-1.5 h-9 w-full rounded-lg border border-border bg-[var(--card)] px-2.5 text-[13px] text-foreground outline-none focus:border-[var(--ring)]"
      >
        <option value="ws:*">{t('All workspaces')}</option>
        <option value="ws:">{t('Default workspace')}</option>
        {workspaces
          .filter(row => !row.archived)
          .map(row => (
            <option key={row.workspace_id} value={`ws:${row.workspace_id}`}>
              {row.display_name}
            </option>
          ))}
        {courses.length > 0 && (
          <optgroup label={t('My subjects')}>
            {courses.map(course => (
              <option key={course.id} value={`course:${course.id}`}>
                {t('Only {{name}}', { name: course.name })}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </label>
  )

  return (
    <div className="flex h-full min-h-0 bg-[var(--background)]">
      <aside className="hidden w-[232px] shrink-0 flex-col border-r border-[var(--border)] px-2.5 pb-6 pt-4 md:flex">
        <p className="px-2.5 pb-2 text-[12px] font-medium text-muted-foreground">{t('Practice')}</p>
        <nav aria-label={t('Practice')} className="space-y-0.5">
          {TABS.map(item => {
            const active = tab === item.key
            const Icon = item.icon
            return (
              <button
                key={item.key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => go({ tab: item.key })}
                className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${active ? 'border-[var(--border)] bg-[var(--card)] font-semibold text-[var(--foreground)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]' : 'border-transparent text-[var(--foreground)] hover:bg-[var(--secondary)]'}`}
              >
                <Icon size={15} strokeWidth={1.8} className="shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{t(item.label)}</span>
                {counts[item.key] !== null && (
                  <span className="text-[12px] tabular-nums text-muted-foreground">{counts[item.key]}</span>
                )}
              </button>
            )
          })}
        </nav>
        <div className="mx-2.5 mt-4 border-t border-[var(--border)] pt-4">{scopeSelect}</div>
        <button
          type="button"
          onClick={creation.begin}
          className="mx-2.5 mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-sm border border-border bg-[var(--card)] text-[13px] hover:bg-[var(--secondary)]"
        >
          <Upload size={14} />
          {t('Import questions')}
        </button>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        <PageContainer>
          <div className="mb-5 space-y-3 md:hidden">
            <SegmentedTabs
              ariaLabel={t('Practice')}
              items={TABS.map(item => ({ key: item.key, label: t(item.label) }))}
              value={tab}
              onChange={tab => go({ tab })}
            />
            {scopeSelect}
          </div>
          {creation.dialog}
          <Modal isOpen={importing} onClose={() => setImporting(false)} title={t('Import questions')} width="md">
            <div className="p-5">
              <PracticeImport
                bare
                initialTarget={tab === 'mistakes' ? 'mistakes' : 'bank'}
                courseId={courseId}
                onClose={() => setImporting(false)}
                onImported={message => {
                  setImporting(false)
                  setRevision(value => value + 1)
                  notifyImported(message)
                }}
              />
            </div>
          </Modal>
          {error && <LearningErrorState message={error} onRetry={() => void refresh()} />}
          {tab === 'today' && (
            <TodayReview
              key={`${scopeValue}:${revision}`}
              questionId={Number(search.get('question')) || 0}
              courseId={courseId}
              workspace={scopeWorkspace}
              summary={summary}
              onChanged={() => void refresh()}
              onOpenMistakes={() => go({ tab: 'mistakes' })}
            />
          )}
          {(tab === 'bank' || tab === 'mistakes') && (
            <Section
              title={t(tab === 'bank' ? 'Question Bank' : 'Mistakes')}
              description={[
                tab === 'mistakes'
                  ? t('Only mistakes not yet resolved are listed. Answer one right in a review and it is resolved.')
                  : '',
                workspace === '*' && !courseId ? t('This list shows the current workspace.') : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <BankPanel tab={tab} revision={revision} onChanged={() => void refresh()} />
            </Section>
          )}
          {tab === 'sets' && (
            <Section title={t('Practice sets')} description={t('The practice sets you joined.')}>
              <JoinedSets sets={sets} />
            </Section>
          )}
          {tab === 'stats' && (
            <Section title={t('Practice analytics')} description={t('The last 7 and 30 days.')}>
              <PracticeStats courseId={courseId} workspace={scopeWorkspace} revision={revision} />
            </Section>
          )}
        </PageContainer>
      </main>
    </div>
  )
}

function notifyImported(message: string) {
  notify(message, { tone: 'success' })
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section>
      <header className="mb-5">
        <h1 className="font-serif text-[28px] font-bold leading-tight">{title}</h1>
        {description && <p className="mt-1 text-[14px] text-muted-foreground">{description}</p>}
      </header>
      {children}
    </section>
  )
}

/** Practice the selected questions without leaving the tab, then come back to the list. */
function BankPanel({ tab, revision, onChanged }: { tab: 'bank' | 'mistakes'; revision: number; onChanged: () => void }) {
  const [session, setSession] = useState<number[] | null>(null)
  const [round, setRound] = useState(0)
  if (session)
    return (
      <PracticeSession
        ids={session}
        onClose={() => {
          setSession(null)
          setRound(value => value + 1)
          onChanged()
        }}
      />
    )
  return (
    <QuestionBankSection
      key={`${tab}:${revision}:${round}`}
      embedded
      initialScope={tab === 'mistakes' ? { kind: 'unresolved' } : undefined}
      onChanged={onChanged}
      onPractice={setSession}
    />
  )
}

function TodayReview({
  questionId,
  courseId,
  workspace,
  summary,
  onChanged,
  onOpenMistakes,
}: {
  /** ``?question=``: practise this one question first (a link from the bank or a notice). */
  questionId: number
  courseId: string
  workspace?: string
  summary: PracticeSummary | null
  onChanged: () => void
  onOpenMistakes: () => void
}) {
  const { t } = useTranslation()
  const reviewDay = useReviewDay()
  const linked = Number.isSafeInteger(questionId) && questionId > 0
  // A linked question is practised first; the next round loads today's queue.
  const [queue, setQueue] = useState<PracticeRef[] | null>(() => (linked ? [{ id: questionId }] : null))
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)
  // Open mistakes are practised from here too: a mistake made today is not due
  // until tomorrow, and "done" alone hides it from the learner who just made it.
  const [mistakeIds, setMistakeIds] = useState<number[] | null>(null)
  const [startingMistakes, setStartingMistakes] = useState(false)
  const nextRound = () => {
    setQueue(null)
    setError('')
    setMistakeIds(null)
    setRound(value => value + 1)
  }
  const practiseMistakes = () => {
    if (startingMistakes) return
    setStartingMistakes(true)
    listNotebookEntries({ is_correct: false, resolved: false, course_id: courseId || undefined, limit: 20 })
      .then(res => {
        const ids = res.items.map(item => item.id)
        if (ids.length) setMistakeIds(ids)
        else onOpenMistakes()
      })
      .catch(err => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setStartingMistakes(false))
  }
  useEffect(() => {
    let active = true
    if (linked && round === 0) return
    getPracticeQueue(courseId, workspace)
      .then(rows => {
        if (!active) return
        setQueue(
          rows.map(row => ({
            id: row.entry.id,
            content_workspace_id: row.content_workspace_id,
            content_workspace_name: row.content_workspace_name,
            title: row.entry.question,
            mistake: Boolean(row.state.is_mistake),
          }))
        )
      })
      .catch(err => active && setError(err instanceof Error ? err.message : String(err)))
    return () => {
      active = false
    }
  }, [courseId, workspace, round, linked])

  if (error) return <LearningErrorState message={error} onRetry={nextRound} />
  if (mistakeIds)
    return (
      <PracticeSession
        ids={mistakeIds}
        onClose={() => {
          nextRound()
          onChanged()
        }}
      />
    )
  if (!queue) return <LoadingRows><LoadingCard lines={2} /></LoadingRows>
  if (!queue.length) {
    const open = summary?.open_mistakes ?? 0
    const nextDue = summary?.next_due_at
      ? t('Next review: {{date}}', { date: reviewDay(summary.next_due_at) })
      : t('Questions you get wrong come back here the next day.')
    if (open > 0)
      return (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center" data-testid="practice-open-mistakes">
          <Flag className="mx-auto mb-4 text-[var(--destructive)]" size={28} />
          <h2 className="font-serif text-2xl font-semibold">
            {t('{{count}} questions still wrong', { count: open })}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {t('Nothing is due for review today. While they are fresh, go through them once now; they also come back on schedule.')}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={practiseMistakes} disabled={startingMistakes} className={pageActionClass('primary')}>
              {startingMistakes ? t('Opening') : t('Go through them now')}
            </button>
            <button type="button" onClick={onOpenMistakes} className={pageActionClass('secondary')}>
              {t('See the mistakes')}
            </button>
          </div>
          <p className="mt-4 text-[12px] text-muted-foreground">{nextDue}</p>
        </div>
      )
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <CheckCircle2 className="mx-auto mb-4 text-[var(--success)]" size={30} />
        <h2 className="font-serif text-2xl font-semibold">{t("Today's review is done")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{nextDue}</p>
      </div>
    )
  }
  return (
    <PracticeSession
      key={round}
      withContext
      questions={queue}
      onClose={() => {
        nextRound()
        onChanged()
      }}
    />
  )
}

function JoinedSets({ sets }: { sets: AssignedSet[] | null }) {
  const { t } = useTranslation()
  if (!sets) return (
    <LoadingRows count={3} className="divide-y divide-border rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between px-4 py-4">
        <Skeleton className="h-3 w-2/5 animate-none" />
        <Skeleton className="h-3 w-1/5 animate-none" />
        <Skeleton className="h-5 w-12 animate-none" />
      </div>
    </LoadingRows>
  )
  if (!sets.length)
    return (
      <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
        <p>{t('You have not joined any practice sets yet.')}</p>
        <Link href="/market" className="mt-3 inline-block text-foreground underline">
          {t('Find practice sets in the learning market')}
        </Link>
      </div>
    )
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <table className="w-full text-left text-[14px]">
        <thead>
          <tr className="border-b border-border text-[12px] text-muted-foreground">
            <th className="px-4 py-2.5 font-medium">{t('Practice set')}</th>
            <th className="px-4 py-2.5 font-medium">{t('Progress')}</th>
            <th className="px-4 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {sets.map(set => {
            const answered = set.submissions > 0
            return (
              <tr key={set.id} className="border-b border-[var(--border)] last:border-0">
                <td className="px-4 py-3 font-medium">{set.title}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {answered && set.best_score !== null && set.max_score !== null
                    ? t('Best score {{score}} / {{max}}', { score: set.best_score, max: set.max_score })
                    : answered
                      ? t('Submitted {{count}} times', { count: set.submissions })
                      : t('{{count}} questions · not submitted yet', { count: set.question_count ?? 0 })}
                </td>
                <td className="px-4 py-3 text-right">
                  {set.unavailable ? (
                    <span className="text-[12px] text-muted-foreground">{t('No longer available')}</span>
                  ) : (
                    <Link
                      href={`/practice-sets?set=${encodeURIComponent(set.id)}`}
                      className="inline-flex h-8 items-center rounded-full border border-border px-3.5 text-[13px] hover:bg-[var(--secondary)]"
                    >
                      {answered ? t('Answer again') : t('Start')}
                    </Link>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function PracticeStats({ courseId, workspace, revision }: { courseId: string; workspace?: string; revision: number }) {
  const { t } = useTranslation()
  const [week, setWeek] = useState<PracticeAnalytics | null>(null)
  const [month, setMonth] = useState<PracticeAnalytics | null>(null)
  useEffect(() => {
    let active = true
    Promise.all([
      getPracticeAnalytics(courseId, 7, workspace),
      getPracticeAnalytics(courseId, 30, workspace),
    ])
      .then(([seven, thirty]) => {
        if (!active) return
        setWeek(seven)
        setMonth(thirty)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [courseId, workspace, revision])
  const tiles = useMemo(() => {
    const reviews = month?.totals.reviews ?? 0
    return [
      { label: 'Answered this week', value: week ? String(week.totals.reviews) : '—' },
      {
        label: 'Accuracy (30 days)',
        value: month ? (reviews ? `${Math.round(((month.correct_reviews ?? 0) / reviews) * 100)}%` : '—') : '—',
      },
      { label: 'Mistakes closed (30 days)', value: month ? String(month.resolved_mistakes ?? 0) : '—' },
      { label: 'Knowledge points mastered', value: month ? String(month.mastered_points ?? 0) : '—' },
    ]
  }, [week, month])
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(tile => (
          <div key={tile.label} className="rounded-2xl border border-border bg-card p-4">
            <p className="font-serif text-[28px] font-bold tabular-nums leading-tight">{tile.value}</p>
            <p className="mt-1 text-[12px] text-muted-foreground">{t(tile.label)}</p>
          </div>
        ))}
      </div>
      <PracticeInsights courseId={courseId} revision={revision} workspaceId={workspace} />
    </div>
  )
}
