'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { itemHref, kindLabel, studyHref } from '@/components/catalog/catalog-format'
import { pageActionClass } from '@/components/layout/FeaturePage'
import type { StudyCourse } from '@/lib/courses-api'
import type { MapKnowledgePoint, MasteryTopic } from '@/lib/learning-api'
import type { LearningActivity } from '@/lib/learning-dashboard'
import { DEFAULT_MASTERY_MODE, MASTERY_OPENING_SCOPE, masteryOpeningMessage, masterySessionRoute } from '@/lib/mastery-mode'
import { setPendingPrompt } from '@/lib/pending-prompt'
import { formatRelativeTime } from '@/lib/relative-time'
import type { JoinedItem } from '@/lib/tasks-api'
import { NameCell, ProgressCell, type Column } from '@/shared/ui/DataTable'
import { DetailHead, DetailSection } from '@/shared/ui/ListDetail'
import { learningSurface } from './surfaces'

/** One thing being learned: something in progress, or something joined and not opened yet. */
export interface LearningRow {
  key: string
  title: string
  type: string
  href: string
  progress?: number
  next?: string
  updatedAt?: number
  workspaceName?: string
  subject?: StudyCourse
  topic?: MasteryTopic
  joined?: JoinedItem
}

/** Joined items that already show as in-progress work are not listed twice. */
export function learningRows(
  activities: readonly LearningActivity[],
  topics: readonly MasteryTopic[],
  joined: readonly JoinedItem[],
  subjects: readonly StudyCourse[],
  t: (key: string, values?: Record<string, unknown>) => string
): LearningRow[] {
  const subjectOf = (id?: string) =>
    id ? subjects.find(subject => subject.status !== 'archived' && subject.resources.some(resource => resource.ref_id === id)) : undefined
  const rows: LearningRow[] = activities.map(item => {
    const topic = item.kind === 'mastery' ? topics.find(row => row.path_id === item.refId) : undefined
    return {
      key: item.key,
      title: item.title,
      type: t(learningSurface(item.kind).title),
      href: item.href,
      progress: item.progress,
      next: topic ? (topic.map.complete ? t('All mastered') : topic.next?.knowledge_point_name) : undefined,
      updatedAt: item.updatedAt,
      workspaceName: item.workspaceName,
      subject: subjectOf(item.refId),
      topic,
    }
  })
  const titles = new Set(rows.map(row => row.title))
  for (const item of joined) {
    if (titles.has(item.title)) continue
    rows.push({
      key: `joined:${item.kind}:${item.id}`,
      title: item.title,
      type: kindLabel(item.kind, t),
      href: studyHref(item.study),
      updatedAt: item.joined_at,
      subject: subjectOf(item.id),
      joined: item,
    })
  }
  // Grouped by subject, loose items last: the same order the table shows, so the first row is the one selected.
  const order = [...new Set(rows.map(row => row.subject?.id ?? ''))].sort((a, b) => Number(!a) - Number(!b))
  return order.flatMap(id => rows.filter(row => (row.subject?.id ?? '') === id))
}

export type LearningStage = 'new' | 'doing' | 'done'
export function learningStage(row: LearningRow): LearningStage {
  if (row.topic?.map.complete || (row.progress ?? 0) >= 1) return 'done'
  return row.joined || row.progress === 0 ? 'new' : 'doing'
}

/** What a search looks through: the names one sees, and a path's knowledge points. */
export function learningText(row: LearningRow): (string | undefined)[] {
  return [
    row.title, row.type, row.subject?.name, row.workspaceName, row.next, row.topic?.metadata.goal,
    ...(row.topic?.map.modules.flatMap(module => [module.name, ...module.knowledge_points.map(point => point.name)]) ?? []),
  ]
}

/** Straight back into the work: a path opens its session, everything else its page. */
export function studyRoute(row: LearningRow): string {
  const { topic } = row
  if (!topic || topic.map.complete) return row.href
  const workspace = topic.content_workspace_id || ''
  return masterySessionRoute(topic.path_id, DEFAULT_MASTERY_MODE, '', workspace)
}

/** The columns every way of learning shares: how far, what next, what is wrong, when last. */
export function learningColumns(t: (key: string, values?: Record<string, unknown>) => string, language: string): Column<LearningRow>[] {
  const none = <span className="text-[var(--muted-foreground)]">—</span>
  return [
    {
      key: 'name',
      header: t('Name'),
      sort: row => row.title,
      cell: row => <NameCell title={row.title} detail={[row.type, row.workspaceName].filter(Boolean).join(' · ')} />,
    },
    {
      key: 'progress',
      header: t('Progress so far'),
      sort: row => row.progress ?? null,
      cell: row => <ProgressCell value={row.progress} label={row.topic?.map.counts.total ? `${row.topic.map.counts.mastered} / ${row.topic.map.counts.total}` : undefined} />,
      phone: 'second',
    },
    { key: 'next', header: t('Next step'), hideBelow: 'lg', className: 'max-w-[240px]', cell: row => (row.next ? <span className="line-clamp-2">{row.next}</span> : none) },
    {
      key: 'due',
      header: t('Due for review'),
      align: 'right',
      hideBelow: 'xl',
      sort: row => row.topic?.map.due_reviews ?? null,
      cell: row => (row.topic?.map.due_reviews ? <span className="text-[var(--warning)]">{row.topic.map.due_reviews}</span> : none),
    },
    {
      key: 'last',
      header: t('Last studied'),
      align: 'right',
      phone: 'end',
      className: 'whitespace-nowrap text-[13px] text-[var(--muted-foreground)]',
      sort: row => (row.joined ? null : row.updatedAt ?? null),
      cell: row => (row.joined ? t('Not started') : row.updatedAt ? formatRelativeTime(row.updatedAt, language) : '—'),
    },
  ]
}

/** Rows under their subject; without subjects there is nothing to group by. */
export function subjectGroup(rows: readonly LearningRow[], t: (key: string) => string) {
  if (!rows.some(row => row.subject)) return undefined
  return {
    of: (row: LearningRow) => row.subject?.id ?? '',
    header: (id: string, group: readonly LearningRow[]) =>
      id ? (
        <Link href={`/courses/${encodeURIComponent(id)}`} className="hover:text-[var(--foreground)] hover:underline">{group[0]?.subject?.name}</Link>
      ) : (
        t('No subject yet')
      ),
  }
}

const POINT: Record<string, [state: string, label: string]> = {
  re: ['re', 'Needs reassessment'],
  mark: ['mark', 'Marked as mastered'],
  mastered: ['ok', 'Mastered'],
  learning: ['cur', 'Learning'],
  new: ['todo', 'Not started'],
}
const pointState = (point: MapKnowledgePoint) =>
  POINT[point.needs_reassessment ? 're' : point.status === 'mastered' && point.mastery_source === 'learner' ? 'mark' : point.status] ?? POINT.new

/** The chosen row in full: where it stands, its knowledge points, and the one button back into it. */
export function LearningDetail({
  row,
  note,
  actions,
  children,
}: {
  row: LearningRow
  /** Under the title: where it comes from, whether it is still offered. */
  note?: ReactNode
  /** After the two standard buttons. */
  actions?: ReactNode
  /** The page's own sections, after progress. */
  children?: ReactNode
}) {
  const { t, i18n } = useTranslation()
  const { topic } = row
  const workspace = topic?.content_workspace_id || ''
  const go = studyRoute(row)
  const percent = Math.round((row.progress ?? 0) * 100)
  return (
    <div data-testid="learning-detail">
      <DetailHead title={row.title} meta={[row.type, row.subject?.name].filter(Boolean).join(' · ')}>
        <Link href={go} className={pageActionClass('primary')}>{t(row.joined ? 'Start learning' : 'Continue learning')}</Link>
        {topic ? (
          <Link href={row.href} className={pageActionClass('secondary')}>{t('Open the outline')}</Link>
        ) : row.joined ? (
          <Link href={itemHref(row.joined.kind, row.joined.id)} className={pageActionClass('secondary')}>{t('Details')}</Link>
        ) : null}
        {actions}
      </DetailHead>
      {note ? <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-soft)] px-5 py-3 text-[13px] text-[var(--muted-foreground)]">{note}</div> : null}
      {row.progress != null ? (
        <DetailSection title={t('Progress so far')} note={topic ? t('Mastered {{done}}/{{total}}', { done: topic.map.counts.mastered, total: topic.map.counts.total }) : `${percent}%`}>
          <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
            <span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${percent}%` }} />
          </div>
          {row.updatedAt ? <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">{t('Last studied')} {formatRelativeTime(row.updatedAt, i18n.language)}</p> : null}
        </DetailSection>
      ) : null}
      {topic && topic.map.due_reviews > 0 ? (
        <DetailSection title={t('Due for review')} note={t('{{count}} due', { count: topic.map.due_reviews })}>
          <Link
            href={masterySessionRoute(topic.path_id, 'review', '', workspace)}
            // The button is the request: the review opens by asking for these points.
            onClick={() =>
              setPendingPrompt(
                masteryOpeningMessage('review', t, {
                  dueTitles: topic.reviews.filter(review => review.due).slice(0, 5).map(review => review.knowledge_point_name),
                }),
                MASTERY_OPENING_SCOPE
              )
            }
            className="dt-link"
          >
            {t('Start review')}
          </Link>
        </DetailSection>
      ) : null}
      {children}
      {topic?.map.modules.map(module => (
        <DetailSection key={module.id} title={module.name}>
          <ol className="space-y-2.5">
            {module.knowledge_points.map(point => {
              const [state, label] = pointState(point)
              return (
                <li key={point.id} className="flex items-start gap-2.5 text-[13px]">
                  <span aria-hidden="true" className="dt-map-point mt-[3px]" data-state={state} />
                  <span className="min-w-0 flex-1">{point.name}</span>
                  <span className="shrink-0 text-[12px] text-[var(--muted-foreground)]">{t(label)}</span>
                </li>
              )
            })}
          </ol>
        </DetailSection>
      ))}
      {!topic && row.joined ? (
        <DetailSection title={t('From the learning market')}>
          <p className="text-[13px] text-[var(--muted-foreground)]">{t('Joined {{when}}. Nothing studied yet.', { when: formatRelativeTime(row.joined.joined_at, i18n.language) })}</p>
        </DetailSection>
      ) : null}
    </div>
  )
}
