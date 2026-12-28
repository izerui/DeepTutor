'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ExternalLink, FolderInput, Link2, Lock, Trash2 } from 'lucide-react'
import { pageActionClass } from '@/components/layout/FeaturePage'
import { DetailHead } from '@/shared/ui/ListDetail'
import { MoreMenu } from '@/shared/ui/MoreMenu'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notifications'
import type { NotebookRecordItem, NotebookSummary } from '@/lib/notebook-api'
import { favoriteSnapshot } from '@/lib/favorite-content'
import { scopedUrl } from '@/lib/workspace-scope'
import { useLeaveGuard } from '@/hooks/useLeaveGuard'
import './favorites.css'

const AddToNote = dynamic(() => import('@/features/notes/components/AddToNote'), { ssr: false })
const NotebookFavoriteContent = dynamic(() => import('./NotebookFavoriteContent'), { ssr: false })

const SOURCE_KEYS = ['source_url', 'url', 'page_url', 'link'] as const

/** Where a record came from, when it says so: a chat, or a path or web link. */
export function recordSource(record: NotebookRecordItem): { href: string; external: boolean } | null {
  const metadata = record.metadata ?? {}
  const sessionId = String(metadata.session_id ?? '')
  if (record.type === 'chat' && sessionId)
    return { href: `/chat/${encodeURIComponent(sessionId)}`, external: false }
  for (const key of SOURCE_KEYS) {
    const value = metadata[key]
    if (typeof value !== 'string') continue
    if (/^https?:\/\//.test(value)) return { href: value, external: true }
    if (/^\/(?!\/)/.test(value)) return { href: value, external: false }
  }
  return null
}

/**
 * The selected record beside the list (wide screens): title and summary are
 * the learner's to edit; the body is the saved original and stays read-only.
 * To rework it, the record goes into a note.
 */
export default function NotebookRecordDetail({
  record,
  notebook,
  badge,
  onEdit,
  onRelocate,
  onDelete,
}: {
  record: NotebookRecordItem
  notebook?: NotebookSummary
  badge: string
  onEdit: (recordId: string, changes: { title?: string; summary?: string }) => Promise<void>
  /** Absent with a single notebook: there is nowhere to go. */
  onRelocate?: () => void
  onDelete: () => void
}) {
  const { t } = useTranslation()
  const [title, setTitle] = useState(record.title)
  const [summary, setSummary] = useState(record.summary ?? '')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  useEffect(() => {
    setTitle(record.title)
    setSummary(record.summary ?? '')
    setFailure('')
  }, [record.id, record.title, record.summary])
  const dirty = title !== record.title || summary !== (record.summary ?? '')
  useLeaveGuard(dirty)
  const save = async () => {
    if (!title.trim()) {
      setFailure(t('A record needs a title.'))
      return
    }
    setBusy(true)
    setFailure('')
    try {
      const changes: { title?: string; summary?: string } = {}
      if (title !== record.title) changes.title = title.trim()
      if (summary !== (record.summary ?? '')) changes.summary = summary
      if (Object.keys(changes).length) await onEdit(record.id, changes)
      notify(t('Title and summary saved; the body is unchanged'), { tone: 'success' })
    } catch (err) {
      setFailure(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }
  const source = recordSource(record)
  const when = record.created_at ? new Date(record.created_at * 1000).toLocaleString() : ''
  const notebookId = notebook?.id ?? ''
  return (
    <div data-testid="note-detail">
      <DetailHead title={record.title} meta={[badge, notebook?.name].filter(Boolean).join(' · ')}>
        {source && !source.external ? <Link href={scopedUrl(source.href)} className={pageActionClass('secondary')}>{t('Open where it came from')}</Link> : null}
        <MoreMenu label={t('Record actions')} items={[
          onRelocate && { key: 'move', label: t('Move or copy'), icon: <FolderInput size={14} aria-hidden="true" />, onSelect: onRelocate },
          { key: 'delete', label: t('Delete'), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, onSelect: onDelete },
        ]} />
      </DetailHead>
      <div className="px-5 py-4">
        {failure && (
          <p
            role="alert"
            className="mb-3 rounded-sm bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] px-3 py-2 text-[13px] text-[var(--destructive)]"
          >
            {failure}
          </p>
        )}
        <label className="block text-[13px] text-[var(--muted-foreground)]">
          {t('Title (editable)')}
          <input
            value={title}
            onChange={event => setTitle(event.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-[14px] text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
          />
        </label>
        <label className="mt-4 block text-[13px] text-[var(--muted-foreground)]">
          {t('Summary (editable)')}
          <textarea
            value={summary}
            rows={3}
            onChange={event => setSummary(event.target.value)}
            className="mt-1.5 w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-[14px] leading-6 text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
          />
        </label>
        <p className="mt-4 flex items-center gap-1.5 text-[13px] text-[var(--muted-foreground)]">
          {t('Body')}
          <Lock size={12} aria-hidden />
          <span>{t('Read-only')}</span>
        </p>
        <div className="mt-1.5 max-h-[420px] overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 text-[14px]">
          <NotebookFavoriteContent
            type={record.type}
            markdown={record.output || ''}
            metadata={record.metadata}
          />
        </div>
        {(source || record.user_query || when) && (
          <p className="mt-3 flex min-w-0 items-center gap-1.5 text-[13px] text-[var(--muted-foreground)]">
            <Link2 size={13} className="shrink-0" aria-hidden />
            <span className="shrink-0">{t('Source:')}</span>
            {source ? (
              source.external ? (
                <a
                  href={source.href}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 truncate underline underline-offset-2 hover:text-[var(--foreground)]"
                >
                  {record.user_query || source.href}
                </a>
              ) : (
                <Link
                  href={scopedUrl(source.href)}
                  className="min-w-0 truncate underline underline-offset-2 hover:text-[var(--foreground)]"
                >
                  {record.user_query || t('Open chat session')}
                </Link>
              )
            ) : (
              <span className="min-w-0 truncate">{record.user_query || badge}</span>
            )}
            {when && <span className="shrink-0">· {when}</span>}
            {source?.external && <ExternalLink size={12} className="shrink-0" aria-hidden />}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || !dirty}
            onClick={() => void save()}
            className="inline-flex h-9 items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-[14px] font-medium text-[var(--foreground)] hover:bg-[var(--secondary)] disabled:opacity-45"
          >
            {t('Save title and summary')}
          </button>
        </div>
        <AddToNote
          className="mt-3 text-[14px]"
          title={record.title}
          markdown={record.output || ''}
          sourceId={record.id}
          sourceUrl={`/notebooks/${encodeURIComponent(notebookId)}?record=${encodeURIComponent(record.id)}`}
          favorite={favoriteSnapshot(record, notebook)}
        />
      </div>
    </div>
  )
}
