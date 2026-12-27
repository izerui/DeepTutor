'use client'

import Link from 'next/link'
import { useMemo, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { Compass, Plus, Send, Users } from 'lucide-react'

import { ReviewItLink } from '@/components/catalog/FinishedReview'
import { WithdrawnBadge, withdrawnText } from '@/components/catalog/Withdrawn'
import { SourceBadge } from '@/components/common/SourceBadge'
import { ListPage, type ListFilter } from '@/components/layout/ListPage'
import { pageActionClass } from '@/components/layout/FeaturePage'
import {
  LearningDetail,
  learningColumns,
  learningStage,
  learningText,
  studyRoute,
  type LearningRow,
} from '@/components/learning/LearningTable'
import { workspaceName } from '@/components/learning/LibraryWorkspace'
import type { MasteryTopic, UnavailableMasteryTopic } from '@/lib/learning-api'
import { libraryItemKey } from '@/lib/learning-library'
import { masteryTopicRoute } from '@/lib/learning-routes'
import type { Provenance } from '@/lib/provenance'
import type { AuthorTemplate } from '@/lib/teaching-api'
import { navigateTask } from '@/lib/workspace-scope'
import { Button } from '@/shared/ui/Button'
import { NameCell } from '@/shared/ui/DataTable'
import { DetailHead, DetailSection } from '@/shared/ui/ListDetail'
import { topicDisplayName } from './format'
import { isAuthorInstance, templateForTopic, unpublishableReason } from './teaching'

/** A published path's copy comes from its author, or the school once handed over (§3.1). */
const topicProvenance = (topic: MasteryTopic): Provenance =>
  topic.origin?.provenance ?? { kind: 'shared', name: topic.origin?.teacher_name ?? '' }

type Source = 'own' | 'joined' | 'gone' | 'other'

interface AtlasRow extends LearningRow {
  source: Source
  /** Joined once and since taken down or archived: what was learned is kept. */
  gone?: UnavailableMasteryTopic
  /** One's own template of this path, or another author's an administrator manages. */
  template?: AuthorTemplate
}

type Publish = (topic: MasteryTopic, template: AuthorTemplate | undefined, trigger: HTMLButtonElement) => void
type Manage = (template: AuthorTemplate, trigger: HTMLButtonElement) => void

/**
 * Every learning path in one table (docs/design/prototype/learning.html,
 * 「学习路线」): the ones the learner drew, the ones joined, and — kept for
 * their records — the ones that went away. The chosen path's knowledge points,
 * its reviews and, for its author, publishing are in the detail beside it.
 */
export function TopicAtlas({
  topics,
  loading,
  error,
  onCreate,
  onRetry,
  scopeChip,
  authorTemplates,
  unlistedTemplates = [],
  onPublish,
  onManage,
  unavailableTopics = [],
  finishedUnreviewed,
}: {
  topics: MasteryTopic[]
  /** Polish batch §1: paths one joined that were taken down or archived, kept read-only. */
  unavailableTopics?: UnavailableMasteryTopic[]
  loading: boolean
  error: string | null
  /** Absent when this account may not create personal paths. */
  onCreate?: (trigger: HTMLButtonElement) => void
  onRetry: () => void
  /** Rendered beside the title when this visit belongs to one course. */
  scopeChip?: ReactNode
  /** Present for authors and admins: their own templates, matched to their own paths. */
  authorTemplates?: AuthorTemplate[]
  /** Templates without a path here (another author's, or without a draft): manage only. */
  unlistedTemplates?: AuthorTemplate[]
  onPublish?: Publish
  onManage?: Manage
  /** Spec 2026-11-11 §2: whether one finished a joined path and has not reviewed it yet. */
  finishedUnreviewed?: (kind: string, id: string) => boolean
}) {
  const { t, i18n } = useTranslation()
  const router = useRouter()

  const rows = useMemo<AtlasRow[]>(() => {
    const active = topics.filter(topic => topic.metadata.status === 'active')
    const many = new Set(active.map(topic => topic.content_workspace_id ?? '')).size > 1
    return [
      ...active.map(topic => ({
        key: libraryItemKey(topic, topic.path_id),
        title: topicDisplayName(topic, t),
        type: topic.metadata.description || topic.metadata.goal || (t('Mastery Path') as string),
        href: masteryTopicRoute(topic.path_id, topic.content_workspace_id),
        progress: topic.map.counts.total ? topic.map.counts.mastered / topic.map.counts.total : 0,
        next: topic.map.complete ? (t('All mastered') as string) : topic.next?.knowledge_point_name,
        updatedAt: topic.updated_at,
        workspaceName: many ? workspaceName(topic, t) : undefined,
        topic,
        source: isAuthorInstance(topic) ? ('joined' as const) : ('own' as const),
        template: authorTemplates && !isAuthorInstance(topic) ? templateForTopic(authorTemplates, topic) : undefined,
      })),
      ...unavailableTopics.map(gone => ({
        key: `gone:${gone.path_id}`,
        title: gone.name,
        type: t('No longer available') as string,
        href: '',
        progress: gone.objectives ? gone.mastered / gone.objectives : undefined,
        updatedAt: gone.updated_at,
        source: 'gone' as const,
        gone,
      })),
      // Without the topics, own templates would be misreported as draftless.
      ...(onManage && !loading && !error ? unlistedTemplates : []).map(template => ({
        key: `template:${template.id}`,
        title: template.title,
        type: template.is_owner || !template.owner_name ? (t('Published path') as string) : (t('by {{name}}', { name: template.owner_name }) as string),
        href: '',
        source: 'other' as const,
        template,
      })),
    ]
  }, [authorTemplates, error, loading, onManage, t, topics, unavailableTopics, unlistedTemplates])

  const filters = useMemo<ListFilter<AtlasRow>[]>(() => {
    const present = new Set(rows.map(row => row.source))
    const sources: [Source, string][] = [
      ['own', t('Mine')],
      ['joined', t('From other authors')],
      ['other', t("Other authors' paths")],
      ['gone', t('No longer available')],
    ]
    const workspaces = [...new Set(rows.flatMap(row => row.workspaceName ?? []))]
    return [
      { key: 'source', label: t('Source'), any: t('All sources'), options: present.size > 1 ? sources.filter(([value]) => present.has(value)).map(([value, label]) => ({ value, label })) : [], test: (row, value) => row.source === value },
      {
        key: 'state', label: t('How far'), any: t('Whatever stage'),
        options: [
          { value: 'new', label: t('Not started') },
          { value: 'doing', label: t('In progress') },
          { value: 'done', label: t('Finished') },
          { value: 'due', label: t('Has reviews due') },
        ],
        test: (row, value) => Boolean(row.topic) && (learningStage(row) === value || (value === 'due' && Boolean(row.topic?.map.due_reviews))),
      },
      { key: 'workspace', label: t('Workspace'), any: t('All workspaces'), options: workspaces.map(name => ({ value: name, label: name })), test: (row, value) => row.workspaceName === value },
    ]
  }, [rows, t])

  const columns = useMemo(() => {
    const [name, ...rest] = learningColumns(t, i18n.language)
    return [
      {
        ...name,
        cell: (row: AtlasRow) => (
          <NameCell
            title={<>{row.title}{row.gone ? <span className="ml-2 align-middle"><WithdrawnBadge unavailable={row.gone.unavailable} /></span> : null}</>}
            detail={[row.source === 'joined' && row.topic ? topicProvenance(row.topic).name : '', row.type, row.workspaceName].filter(Boolean).join(' · ')}
          />
        ),
      },
      ...rest,
    ]
  }, [i18n.language, t])

  return (
    <ListPage<AtlasRow>
      title={t('Mastery Path')}
      meta={scopeChip}
      action={
        onCreate ? (
          <button type="button" onClick={event => onCreate(event.currentTarget)} className={pageActionClass('primary')}>
            <Plus className="h-4 w-4" />
            {t('New mastery goal')}
          </button>
        ) : null
      }
      error={error}
      onRetry={onRetry}
      loading={loading}
      label={t('Mastery Path')}
      storageKey="mastery"
      rowTestId="mastery-row"
      rows={rows}
      rowKey={row => row.key}
      columns={columns}
      filters={filters}
      search={{ placeholder: t('Search names or knowledge points'), text: learningText }}
      onOpen={row => row.topic && navigateTask(studyRoute(row), router.push)}
      detail={row =>
        row.topic ? (
          <PathDetail row={row} topic={row.topic} onPublish={onPublish} onManage={onManage} authored={Boolean(authorTemplates)} finishedUnreviewed={finishedUnreviewed} />
        ) : row.gone ? (
          <GoneDetail gone={row.gone} />
        ) : row.template && onManage ? (
          <TemplateDetail template={row.template} onManage={onManage} />
        ) : null
      }
      empty={{
        icon: <Compass size={20} strokeWidth={1.8} aria-hidden="true" />,
        title: t('Your atlas is still uncharted'),
        description: onCreate
          ? t('Tell DeepTutor what you want to learn, mix in your books, notes, and knowledge bases, and it will draft the first outline.')
          : t('Paths you join from the learning market appear here.'),
        action: onCreate ? (
          <button type="button" onClick={event => onCreate(event.currentTarget)} className={pageActionClass('primary')}>
            <Plus size={16} aria-hidden="true" />
            {t('Chart the first map')}
          </button>
        ) : (
          <Link href="/market?kind=mastery_path" className={pageActionClass('primary')}>{t('Find a ready-made one in the market')}</Link>
        ),
      }}
    />
  )
}

function PathDetail({
  row,
  topic,
  authored,
  onPublish,
  onManage,
  finishedUnreviewed,
}: {
  row: AtlasRow
  topic: MasteryTopic
  authored: boolean
  onPublish?: Publish
  onManage?: Manage
  finishedUnreviewed?: (kind: string, id: string) => boolean
}) {
  const origin = topic.origin
  const toReview = Boolean(origin?.template_id && finishedUnreviewed?.('mastery_path', origin.template_id))
  const note = origin ? (
    <>
      <SourceBadge provenance={topicProvenance(topic)} className="text-[12px]" />
      {/* Polish batch §1: out of the market by its author; still studied. */}
      {origin.unlisted ? <WithdrawnBadge unavailable={null} /> : null}
      {toReview && origin.template_id ? <ReviewItLink kind="mastery_path" id={origin.template_id} /> : null}
    </>
  ) : null
  return (
    <LearningDetail row={row} note={note}>
      {authored && onPublish && onManage && row.source === 'own' ? (
        <PublishingSection topic={topic} template={row.template} onPublish={onPublish} onManage={onManage} />
      ) : null}
    </LearningDetail>
  )
}

function TemplateState({ template }: { template: AuthorTemplate }) {
  const { t } = useTranslation()
  return (
    <div className="space-y-1 text-[13px] text-[var(--muted-foreground)]">
      {template.current_revision > 0 ? (
        <p>
          {t('Published v{{revision}}', { revision: template.current_revision })} · {t('{{count}} learners', { count: template.assigned_count })}
        </p>
      ) : null}
      {template.materials_unavailable.length > 0 ? <p className="text-warning-foreground">{t('Some course materials are unavailable')}</p> : null}
    </div>
  )
}

const reportHref = (template: AuthorTemplate) => `/reports?kind=mastery_path&id=${encodeURIComponent(template.id)}`

/** For the path's author: whether others learn it, and what one can do about that. */
function PublishingSection({ topic, template, onPublish, onManage }: { topic: MasteryTopic; template?: AuthorTemplate; onPublish: Publish; onManage: Manage }) {
  const { t } = useTranslation()
  const published = Boolean(template && template.current_revision > 0)
  return (
    <DetailSection title={t('Share it with other learners')}>
      {template ? <TemplateState template={template} /> : <p className="text-[13px] text-[var(--muted-foreground)]">{t('Only you can see this path.')}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={event => onPublish(topic, template, event.currentTarget)}>
          <Send aria-hidden className="h-3.5 w-3.5" />
          {published ? t('Publish update') : t('Publish to learners')}
        </Button>
        {template ? (
          <Button variant="secondary" size="sm" onClick={event => onManage(template, event.currentTarget)}>
            <Users aria-hidden className="h-3.5 w-3.5" />
            {t('Manage path')}
          </Button>
        ) : null}
        {published && template ? <Link href={reportHref(template)} className="dt-link self-center">{t('Learning report')}</Link> : null}
      </div>
    </DetailSection>
  )
}

/**
 * An author path without a card of its own: another author's (an admin sees
 * them), a removed author's transferred path, or one whose draft is gone. It
 * can be managed but not published from here, and the reason is said.
 */
function TemplateDetail({ template, onManage }: { template: AuthorTemplate; onManage: Manage }) {
  const { t } = useTranslation()
  const reason = unpublishableReason(template)
  return (
    <>
      <DetailHead title={template.title} meta={!template.is_owner && template.owner_name ? t('by {{name}}', { name: template.owner_name }) : t('Published path')}>
        <Button variant="secondary" onClick={event => onManage(template, event.currentTarget)}>
          <Users aria-hidden className="h-4 w-4" />
          {t('Manage path')}
        </Button>
      </DetailHead>
      <DetailSection title={t('Share it with other learners')}>
        <TemplateState template={template} />
        <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">{t(reason.key, reason.values)}</p>
      </DetailSection>
    </>
  )
}

function GoneDetail({ gone }: { gone: UnavailableMasteryTopic }) {
  const { t } = useTranslation()
  const percent = gone.objectives ? Math.round((gone.mastered / gone.objectives) * 100) : 0
  return (
    <div data-testid="unavailable-topic">
      <DetailHead title={gone.name} meta={withdrawnText(gone.unavailable, t)} />
      <DetailSection title={t('Progress so far')} note={`${percent}%`}>
        <p className="text-[13px] text-[var(--muted-foreground)]">
          {t('{{mastered}} of {{total}} objectives mastered', { mastered: gone.mastered, total: gone.objectives })}
        </p>
      </DetailSection>
    </div>
  )
}
