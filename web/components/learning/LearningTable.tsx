'use client'

import Link from 'next/link'
import { Fragment, useMemo, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { itemHref, kindLabel, studyHref } from '@/components/catalog/catalog-format'
import { pageActionClass } from '@/components/layout/FeaturePage'
import type { StudyCourse } from '@/lib/courses-api'
import type { MapKnowledgePoint, MasteryTopic } from '@/lib/learning-api'
import type { LearningActivity } from '@/lib/learning-dashboard'
import { DEFAULT_MASTERY_MODE, masterySessionRoute } from '@/lib/mastery-mode'
import { formatRelativeTime } from '@/lib/relative-time'
import type { JoinedItem } from '@/lib/tasks-api'
import { scopedUrl } from '@/lib/workspace-scope'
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

function Progress({ value }: { value?: number }) {
  if (value == null) return <span className="text-[var(--muted-foreground)]">—</span>
  const percent = Math.round(value * 100)
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--muted)]">
        <span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${percent}%` }} />
      </span>
      <span className="text-[13px] text-[var(--muted-foreground)]">{percent}%</span>
    </span>
  )
}

/** Everything in progress, grouped by subject; the chosen row drives the detail beside it. */
export function LearningTable({
  rows,
  selected,
  onSelect,
}: {
  rows: readonly LearningRow[]
  selected?: string
  onSelect: (key: string) => void
}) {
  const { t, i18n } = useTranslation()
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; rows: LearningRow[] }>()
    for (const row of rows) {
      const id = row.subject?.id ?? ''
      if (!map.has(id)) map.set(id, { name: row.subject?.name ?? (t('No subject yet') as string), rows: [] })
      map.get(id)!.rows.push(row)
    }
    return [...map.entries()]
  }, [rows, t])
  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: LearningRow) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(row.key)
    } else if (step) {
      event.preventDefault()
      const next = rows[rows.indexOf(row) + step]
      if (!next) return
      onSelect(next.key)
      document.getElementById(`learning-row-${next.key}`)?.focus()
    }
  }
  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border-soft)] bg-[var(--card)] shadow-[var(--shadow-card)]">
      <table className="dt-table">
        <thead>
          <tr>
            <th scope="col">{t('Name')}</th>
            <th scope="col" className="max-sm:hidden">{t('Progress so far')}</th>
            <th scope="col" className="max-lg:hidden">{t('Next step')}</th>
            <th scope="col" className="!text-right">{t('Last studied')}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map(([id, group]) => (
            <Fragment key={id || 'loose'}>
              {groups.length > 1 || id ? (
                <tr data-group="">
                  <td colSpan={4}>
                    {id ? <Link href={`/courses/${encodeURIComponent(id)}`} className="hover:text-[var(--foreground)] hover:underline">{group.name}</Link> : group.name}
                  </td>
                </tr>
              ) : null}
              {group.rows.map(row => (
                <tr
                  key={row.key}
                  id={`learning-row-${row.key}`}
                  tabIndex={0}
                  aria-selected={selected === row.key}
                  data-selected={selected === row.key || undefined}
                  data-testid="learning-row"
                  onClick={() => onSelect(row.key)}
                  onKeyDown={event => onKeyDown(event, row)}
                  className="cursor-pointer"
                >
                  <td>
                    <span className="block max-w-[420px] truncate font-medium">{row.title}</span>
                    <span className="block text-[12px] text-[var(--muted-foreground)]">
                      {row.type}
                      {row.workspaceName ? ` · ${row.workspaceName}` : ''}
                    </span>
                  </td>
                  <td className="max-sm:hidden"><Progress value={row.progress} /></td>
                  <td className="max-w-[260px] truncate max-lg:hidden">{row.next ?? <span className="text-[var(--muted-foreground)]">—</span>}</td>
                  <td className="whitespace-nowrap !text-right text-[13px] text-[var(--muted-foreground)]">
                    {row.joined ? t('Not started') : row.updatedAt ? formatRelativeTime(row.updatedAt, i18n.language) : '—'}
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const POINT: Record<string, [state: string, label: string]> = {
  re: ['re', 'Needs reassessment'],
  mastered: ['ok', 'Mastered'],
  learning: ['cur', 'Learning'],
  new: ['todo', 'Not started'],
}
const pointState = (point: MapKnowledgePoint) => POINT[point.needs_reassessment ? 're' : point.status] ?? POINT.new

/** The chosen row in full: where it stands, its knowledge points, and the one button back into it. */
export function LearningDetail({ row }: { row: LearningRow }) {
  const { t, i18n } = useTranslation()
  const { topic } = row
  const workspace = topic?.content_workspace_id || ''
  const go = topic && !topic.map.complete ? scopedUrl(masterySessionRoute(topic.path_id, DEFAULT_MASTERY_MODE, '', workspace), workspace) : row.href
  const percent = Math.round((row.progress ?? 0) * 100)
  return (
    <div key={row.key} className="dt-change" data-testid="learning-detail">
      <DetailHead title={row.title} meta={[row.type, row.subject?.name].filter(Boolean).join(' · ')}>
        <Link href={go} className={pageActionClass('primary')}>{t(row.joined ? 'Start learning' : 'Continue learning')}</Link>
        {topic ? (
          <Link href={row.href} className={pageActionClass('secondary')}>{t('Open the outline')}</Link>
        ) : row.joined ? (
          <Link href={itemHref(row.joined.kind, row.joined.id)} className={pageActionClass('secondary')}>{t('Details')}</Link>
        ) : null}
      </DetailHead>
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
          <Link href={scopedUrl(masterySessionRoute(topic.path_id, 'review', '', workspace), workspace)} className="dt-link">{t('Start review')}</Link>
        </DetailSection>
      ) : null}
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
