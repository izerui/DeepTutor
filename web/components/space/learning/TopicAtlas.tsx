'use client'

import { pageGridClass } from '@/components/layout/FeaturePage'
import type { ReactNode } from 'react'
import {
  LearningShell,
  LearningEmptyState,
  LearningErrorState,
  LearningSkeleton,
} from '@/components/learning/LearningShell'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Compass, Plus, Sparkles } from 'lucide-react'

import type { MasteryTopic, UnavailableMasteryTopic } from '@/lib/learning-api'
import {
  MASTERY_OPENING_SCOPE,
  masteryOpeningMessage,
  masterySessionRoute,
} from '@/lib/mastery-mode'
import { setPendingPrompt } from '@/lib/pending-prompt'

import { useLibraryFilter } from '@/components/learning/LibraryWorkspace'
import { libraryItemKey } from '@/lib/learning-library'
import type { AuthorTemplate } from '@/lib/teaching-api'
import { topicDisplayName } from './format'
import { AuthorCardActions, UnlistedAuthorTemplates } from './AuthorCardActions'
import { isAuthorInstance, splitAssignedTopics, templateForTopic } from './teaching'
import { SourceBadge } from '@/components/common/SourceBadge'
import { WithdrawnBadge, withdrawnText } from '@/components/catalog/Withdrawn'
import { ReviewItLink } from '@/components/catalog/FinishedReview'
import { groupByProvenance, provenanceGroupTitle, type Provenance } from '@/lib/provenance'

/** A published path's copy comes from its author, or the school once handed over (§3.1). */
const topicProvenance = (topic: MasteryTopic): Provenance =>
  topic.origin?.provenance ?? { kind: 'shared', name: topic.origin?.teacher_name ?? '' }
import { TopicMapCard } from './TopicMapCard'

export function TopicAtlas({
  topics: allTopics,
  loading,
  error,
  onCreate,
  onRetry,
  scopeChip,
  authorTemplates,
  unlistedTemplates,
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
  /** Rendered beside the eyebrow when this visit belongs to one course. */
  scopeChip?: ReactNode
  /** Present for authors and admins: their own templates, to decorate their own cards. */
  authorTemplates?: AuthorTemplate[]
  /** Templates without a card here (another author's, or without a draft): manage only. */
  unlistedTemplates?: AuthorTemplate[]
  onPublish?: (
    topic: MasteryTopic,
    template: AuthorTemplate | undefined,
    trigger: HTMLButtonElement
  ) => void
  onManage?: (template: AuthorTemplate, trigger: HTMLButtonElement) => void
  /** Spec 2026-11-11 §2: whether one finished a joined path and has not reviewed it yet. */
  finishedUnreviewed?: (kind: string, id: string) => boolean
}) {
  const { t } = useTranslation()
  const { rows: topics, control } = useLibraryFilter(allTopics)
  const activeTopics = topics.filter(topic => topic.metadata.status === 'active')
  const dueCount = activeTopics.reduce(
    (count, topic) => count + topic.reviews.filter(review => review.due).length,
    0
  )
  const dueTopics = activeTopics.filter(topic => topic.reviews.some(review => review.due))
  const firstDueTopic = dueTopics[0]
  const { assigned, own } = splitAssignedTopics(activeTopics)
  const authorFooter = (topic: MasteryTopic): ReactNode =>
    authorTemplates && onPublish && onManage && !isAuthorInstance(topic) ? (
      <AuthorCardActions
        topic={topic}
        template={templateForTopic(authorTemplates, topic)}
        onPublish={onPublish}
        onManage={onManage}
      />
    ) : undefined

  return (
    <LearningShell
      className="mastery-shell"
      title={t('Mastery Path')}
      subtitle={t(
        "Work through each topic's knowledge points, then pick up any session where you left off."
      )}
      scopeChip={scopeChip}
      action={
        onCreate ? (
          <button
            type="button"
            onClick={event => onCreate?.(event.currentTarget)}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-medium text-[var(--primary-foreground)]  transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
            {t('New topic')}
          </button>
        ) : null
      }
    >
      <div className="mt-6 flex items-center justify-between border-b border-border pb-4">
        {control}
      </div>
      {dueCount > 0 && (
        <section className="mt-8 flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--muted-foreground)_7%,transparent)] px-4 py-3.5 text-sm text-[var(--foreground)] sm:flex-row sm:items-center">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--muted-foreground)_15%,transparent)] text-[var(--muted-foreground)]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-medium">
              {t('{{beacons}} reviews are due across {{count}} topics', {
                beacons: dueCount,
                count: dueTopics.length,
              })}
            </div>
            <div className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              {t('Open their maps for a short review without losing your main route.')}
            </div>
          </div>
          {firstDueTopic && (
            <Link
              // Straight into a review session: "start review" that lands on
              // a dashboard makes the learner find the door twice, and a
              // review sitting is a different kind of conversation from the
              // study one the dashboard's own button opens.
              onClick={() =>
                setPendingPrompt(
                  masteryOpeningMessage('review', t, {
                    dueTitles: firstDueTopic.reviews
                      .filter(review => review.due)
                      .slice(0, 5)
                      .map(review => review.knowledge_point_name),
                  }),
                  MASTERY_OPENING_SCOPE
                )
              }
              href={masterySessionRoute(
                firstDueTopic.path_id,
                'review',
                '',
                firstDueTopic.content_workspace_id ?? ''
              )}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 text-xs font-semibold text-white transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 "
            >
              {t('Start review')}: {topicDisplayName(firstDueTopic, t)}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </section>
      )}

      {error && <LearningErrorState message={error} onRetry={onRetry} />}
      {loading ? (
        <LearningSkeleton count={6} />
      ) : activeTopics.length > 0 ? (
        <>
          {groupByProvenance(assigned, topicProvenance).map(group => (
            <section key={group.kind} aria-labelledby={`mastery-${group.kind}-heading`} className="mt-9">
              <h2
                id={`mastery-${group.kind}-heading`}
                className="text-[12px] font-semibold text-[var(--foreground)]"
              >
                {provenanceGroupTitle(group.kind, t)}
              </h2>
              <div className={`mt-3 ${pageGridClass(3)}`}>
                {group.items.map(topic => (
                  <TopicMapCard
                    key={libraryItemKey(topic, topic.path_id)}
                    topic={topic}
                    // An author path has no outline to agree: straight into Study.
                    href={masterySessionRoute(
                      topic.path_id,
                      'study',
                      '',
                      topic.content_workspace_id ?? ''
                    )}
                    badge={
                      <>
                        <SourceBadge provenance={topicProvenance(topic)} className="text-[10px]" />
                        {/* Polish batch §1: out of the market by its author; still studied. */}
                        {topic.origin?.unlisted && <WithdrawnBadge unavailable={null} />}
                      </>
                    }
                    footer={
                      topic.origin?.template_id && finishedUnreviewed?.('mastery_path', topic.origin.template_id) ? (
                        // Spec 2026-11-11 §2: finished, not reviewed yet.
                        <div className="border-t border-[var(--border)] px-4 py-2.5">
                          <ReviewItLink kind="mastery_path" id={topic.origin.template_id} />
                        </div>
                      ) : topic.next.knowledge_point_name ? (
                        <div className="border-t border-[var(--border)] px-4 py-2.5 text-[11px] text-[var(--muted-foreground)]">
                          {t('Next: {{name}}', { name: topic.next.knowledge_point_name })}
                        </div>
                      ) : undefined
                    }
                  />
                ))}
              </div>
            </section>
          ))}
          {own.length > 0 && (
            <section
              aria-label={t('Active learning topics')}
              className={assigned.length > 0 ? 'mt-9' : `mt-9 ${pageGridClass(3)}`}
            >
              {assigned.length > 0 ? (
                <>
                  <h2 className="text-[12px] font-semibold text-[var(--foreground)]">
                    {t('My topics')}
                  </h2>
                  <div className={`mt-3 ${pageGridClass(3)}`}>
                    {own.map(topic => (
                      <TopicMapCard
                        key={libraryItemKey(topic, topic.path_id)}
                        topic={topic}
                        footer={authorFooter(topic)}
                      />
                    ))}
                  </div>
                </>
              ) : (
                own.map(topic => (
                  <TopicMapCard
                    key={libraryItemKey(topic, topic.path_id)}
                    topic={topic}
                    footer={authorFooter(topic)}
                  />
                ))
              )}
            </section>
          )}
        </>
      ) : !error ? (
        <LearningEmptyState
          icon={<Compass size={28} />}
          title={t('Your atlas is still uncharted')}
          description={
            onCreate
              ? t(
                  'Tell DeepTutor what you want to learn, mix in your books, notes, and knowledge bases, and it will draft the first outline.'
                )
              : t('Paths you join from the learning market appear here.')
          }
          action={
            onCreate ? (
              <button
                type="button"
                onClick={event => onCreate?.(event.currentTarget)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm text-[var(--primary-foreground)]"
              >
                <Plus size={14} />
                {t('Chart the first map')}
              </button>
            ) : undefined
          }
        />
      ) : null}
      {!loading && unavailableTopics.length > 0 && (
        <section aria-labelledby="mastery-unavailable-heading" className="mt-9" data-testid="unavailable-topics">
          <h2 id="mastery-unavailable-heading" className="text-[12px] font-semibold text-[var(--foreground)]">
            {t('No longer available')}
          </h2>
          <ul className={`mt-3 ${pageGridClass(3)}`}>
            {unavailableTopics.map(topic => (
              <li key={topic.path_id} className="space-y-1.5 rounded-xl border border-[var(--border)] p-4" data-testid="unavailable-topic">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                  {topic.name}
                  <WithdrawnBadge unavailable={topic.unavailable} />
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">{withdrawnText(topic.unavailable, t)}</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {t('{{mastered}} of {{total}} objectives mastered', {
                    mastered: topic.mastered,
                    total: topic.objectives,
                  })}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {/* Without the topics, own templates would be misreported as draftless. */}
      {unlistedTemplates && onManage && !loading && !error && (
        <UnlistedAuthorTemplates templates={unlistedTemplates} onManage={onManage} />
      )}
    </LearningShell>
  )
}
