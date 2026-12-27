'use client'

import { AlertCircle, RefreshCw } from 'lucide-react'
import type { ReactNode, Ref, UIEventHandler } from 'react'
import { useTranslation } from 'react-i18next'
import { FeaturePage, PageHeader } from '@/components/layout/FeaturePage'

/**
 * The frame of a way to learn: title row (with the area's tabs when it is one
 * of an area's first-level pages), then the content. Readers keep their own
 * full-screen layouts.
 */
export function LearningShell({
  title,
  subtitle,
  action,
  scopeChip,
  tabs,
  children,
  className = '',
  scrollRef,
  onScroll,
}: {
  title: ReactNode
  subtitle: ReactNode
  action?: ReactNode
  scopeChip?: ReactNode
  tabs?: ReactNode
  children: ReactNode
  className?: string
  scrollRef?: Ref<HTMLElement>
  onScroll?: UIEventHandler<HTMLElement>
}) {
  return (
    <FeaturePage
      scrollRef={scrollRef}
      onScroll={onScroll}
      className={className}
    >
      <PageHeader title={title} description={subtitle} action={action} meta={scopeChip} />
      {tabs}
      <div className={tabs ? 'mt-6' : ''}>{children}</div>
    </FeaturePage>
  )
}

export function LearningEmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--card)] px-6 py-14 text-center shadow-[var(--shadow-card)]">
      {icon && (
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--muted)] text-[var(--muted-foreground)]">{icon}</div>
      )}
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {description && (
        <p className="mx-auto mt-1 max-w-[420px] text-[14px] leading-relaxed text-[var(--muted-foreground)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center gap-2">{action}</div>}
    </div>
  )
}

export function LearningErrorState({
  message,
  onRetry,
}: {
  message: ReactNode
  onRetry?: () => void
}) {
  const { t } = useTranslation()
  return (
    <div
      role="alert"
      className="my-4 flex flex-wrap items-center gap-3 rounded-lg border border-[color-mix(in_srgb,var(--destructive)_20%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_5%,transparent)] p-4 text-sm"
    >
      <AlertCircle size={16} className="shrink-0 text-[var(--destructive)]" />
      <span className="min-w-0 flex-1">{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 font-medium hover:underline"
        >
          <RefreshCw size={14} />
          {t('Retry')}
        </button>
      )}
    </div>
  )
}

export function LearningSkeleton({ count = 3 }: { count?: number }) {
  const { t } = useTranslation()
  return (
    <div role="status" aria-label={t('Loading…')} aria-busy="true"
      className="divide-y divide-[var(--border-soft)] rounded-lg border border-[var(--border-soft)] bg-[var(--card)] shadow-[var(--shadow-card)]">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex h-14 items-center gap-6 px-5">
          <span className="dt-sk h-3" style={{ width: `${[38, 30, 44, 34, 40][index % 5]}%` }} />
          <span className="dt-sk h-3 w-24 max-sm:hidden" />
          <span className="dt-sk ml-auto h-3 w-14" />
        </div>
      ))}
    </div>
  )
}
