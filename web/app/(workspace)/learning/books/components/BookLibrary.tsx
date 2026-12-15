'use client'

import { pageGridClass } from '@/components/layout/FeaturePage'
import { useLibraryFilter, WorkspaceLabel } from '@/components/learning/LibraryWorkspace'
import { libraryItemKey } from '@/lib/learning-library'
import { bookRequestRef } from '@/lib/book-sharing'
import { SourceBadge } from '@/components/common/SourceBadge'
import { groupByProvenance, provenanceGroupTitle } from '@/lib/provenance'
import { LearningCardContent } from '@/components/learning/LearningCard'

import {
  LearningShell,
  LearningEmptyState,
  LearningErrorState,
  LearningSkeleton,
} from '@/components/learning/LearningShell'

import { useMemo, useState } from 'react'
import {
  BookOpen,
  Clock3,
  FileText,
  GraduationCap,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { Book, BookStatus } from '@/lib/book-types'
import { formatRelativeTime } from '@/lib/relative-time'
import Tooltip from '@/shared/ui/Tooltip'

const STATUS_STYLES: Record<BookStatus, { label: string; className: string; dot: string }> = {
  draft: {
    label: 'Draft',
    className: 'bg-[var(--warning-surface)] text-[var(--warning-foreground)]',
    dot: 'bg-[var(--warning)]',
  },
  spine_ready: {
    label: 'Outline',
    className: 'bg-[var(--inset)] text-[var(--ink-tag)]',
    dot: 'bg-[var(--muted-foreground)]',
  },
  compiling: {
    label: 'Compiling',
    className: 'bg-[var(--warning-surface)] text-[var(--warning-foreground)]',
    dot: 'bg-[var(--warning)] animate-pulse',
  },
  paused: {
    label: 'Paused',
    className: 'bg-[var(--warning-surface)] text-[var(--warning-foreground)]',
    dot: 'bg-[var(--warning)]',
  },
  ready: {
    label: 'Ready',
    className: 'bg-[var(--success-surface)] text-[var(--success-foreground)]',
    dot: 'bg-[var(--success)]',
  },
  error: {
    label: 'Error',
    className: 'bg-[color-mix(in_srgb,var(--destructive)_8%,var(--card))] text-[var(--destructive)]',
    dot: 'bg-[var(--destructive)]',
  },
  archived: {
    label: 'Archived',
    className: 'bg-[var(--muted)] text-[var(--muted-foreground)]',
    dot: 'bg-[var(--muted-foreground)]',
  },
}

export interface BookLibraryProps {
  books: Book[]
  loading: boolean
  error?: string | null
  onRetry?: () => void
  canCreate: boolean
  onNewBook: () => void
  onSelectBook: (id: string, workspaceId: string) => void
  onDeleteBook: (book: Book) => void
  onShareBook?: (book: Book) => void
}

export default function BookLibrary({
  books: allBooks,
  loading,
  error,
  onRetry,
  canCreate,
  onNewBook,
  onSelectBook,
  onDeleteBook,
  onShareBook,
}: BookLibraryProps) {
  const { t, i18n } = useTranslation()
  const { rows: books, control } = useLibraryFilter(allBooks)
  const [query, setQuery] = useState('')
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return books
    return books.filter(b => {
      const t = (b.title || '').toLowerCase()
      const d = (b.description || '').toLowerCase()
      return t.includes(q) || d.includes(q)
    })
  }, [books, query])

  const stats = useMemo(() => {
    const total = books.length
    const ready = books.filter(b => b.status === 'ready').length
    const inProgress = books.filter(
      b =>
        b.status === 'compiling' ||
        b.status === 'paused' ||
        b.status === 'spine_ready' ||
        b.status === 'draft'
    ).length
    const chapters = books.reduce((acc, b) => acc + (b.chapter_count || 0), 0)
    return { total, ready, inProgress, chapters }
  }, [books])

  // Spec 2026-11-02 §3.1: one grouping by where each book comes from.
  const sections = groupByProvenance(
    filtered,
    book => book.provenance ?? { kind: book.group === 'public' ? 'shared' : 'own', name: '' },
  ).map(group => ({
    key: group.kind,
    label: provenanceGroupTitle(group.kind, t),
    books: group.items,
  }))

  return (
    <LearningShell
      title={t('Books')}
      subtitle={t('Generate, browse and study your AI-authored books.')}
      action={
        // Prototype books.html: the library search sits beside "New book".
        <>
          <div className="relative w-full sm:w-[260px]" role="search" aria-label={t('Search books')}>
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
            />
            <input
              type="search"
              aria-label={t('Search books')}
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={t('Search books')}
              className="h-9 w-full rounded-sm border border-[var(--border)] bg-[var(--card)] pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={onNewBook}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--primary)] px-4 text-[13.5px] font-medium text-[var(--primary-foreground)] hover:opacity-90"
            >
              <Plus size={14} />
              {t('New book')}
            </button>
          )}
        </>
      }
    >
      {control && <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3">{control}</div>}
      <div>
        {/* Stats row */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard icon={<BookOpen size={14} />} label={t('Total books')} value={stats.total} />
          <StatCard
            icon={<Sparkles size={14} />}
            label={t('Ready')}
            value={stats.ready}
            accent="text-[var(--success)]"
          />
          <StatCard
            icon={<Loader2 size={14} />}
            label={t('In progress')}
            value={stats.inProgress}
            accent="text-[var(--warning)]"
          />
          <StatCard icon={<Layers size={14} />} label={t('Chapters')} value={stats.chapters} />
        </div>

        {/* Section heading */}
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="flex flex-wrap items-baseline gap-x-3 font-serif text-[24px] font-bold leading-tight text-[var(--foreground)]">
              <span>{t('My library')}</span>
              <span className="font-sans text-[14px] font-normal text-[var(--muted-foreground)]">
              {t('{{shown}} of {{total}} books', {
                shown: filtered.length,
                total: books.length,
              })}
              {query ? ` · ${t('matching “{{query}}”', { query })}` : ''}
              </span>
            </h2>
          </div>
        </div>

        {error && <LearningErrorState message={error} onRetry={onRetry} />}
        {loading ? (
          <LearningSkeleton />
        ) : books.length === 0 ? (
          error ? null : (
            <EmptyState onNewBook={canCreate ? onNewBook : undefined} />
          )
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border)] bg-[color-mix(in_srgb,var(--secondary)_30%,transparent)] px-6 py-12 text-center text-sm text-[var(--muted-foreground)]">
            {t('No books match “{{query}}”.', { query })}
          </div>
        ) : (
          <div className="space-y-8">
            {sections.map(section => <section key={section.key}>
              <h2 className="mb-3 text-sm font-semibold text-[var(--muted-foreground)]">{section.label} · {section.books.length}</h2>
              <div className={pageGridClass(3)}>
            {section.books.map(book => {
              const isPendingDelete = pendingDeleteId === libraryItemKey(book, bookRequestRef(book))
              const status = STATUS_STYLES[book.status] || STATUS_STYLES.draft

              return (
                <div
                  key={libraryItemKey(book, bookRequestRef(book))}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectBook(bookRequestRef(book), book.content_workspace_id ?? '')}
                  onKeyDown={event => {
                    if (event.target !== event.currentTarget) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onSelectBook(bookRequestRef(book), book.content_workspace_id ?? '')
                    }
                  }}
                  className="group relative flex cursor-pointer flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--card)_70%,transparent)] transition-all hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--primary)_40%,transparent)] hover:shadow-md"
                >
                  {/* No cover art.
                      A 112px band of gradient, radial glow, fake book-spine
                      stripes and diagonal hatch, coloured by a hash of the
                      book id: it took the top third of every card and said
                      nothing about the book. What a library card owes the
                      reader is which book this is and where they are in it,
                      so the ornament is gone and its three working parts —
                      status, sharing, delete — moved down to the row that
                      already carries the facts. */}
                  {/* Reading progress, back on the card.
                      It went out with the cover art it happened to sit under
                      — a real loss, because it is the one thing on the card
                      that differs per book *and* per reader. A hairline at
                      the top edge for the shape of it, and the number itself
                      down in the facts row. */}
                  {(book.reading?.percent ?? 0) > 0 && (
                    <div
                      className="h-[3px] w-full overflow-hidden rounded-t-lg bg-[var(--muted)]"
                      aria-hidden
                    >
                      <div
                        className="h-full bg-[var(--primary)]"
                        style={{ width: `${book.reading?.percent ?? 0}%` }}
                      />
                    </div>
                  )}

                  {book.can_delete !== false && (
                    <div className="absolute right-2 top-2 z-10">
                      <Tooltip label={isPendingDelete ? t('Click again to confirm') : t('Delete book')}>
                        <button
                          type="button"
                          onClick={event => {
                            event.stopPropagation()
                            if (isPendingDelete) {
                              onDeleteBook(book)
                              setPendingDeleteId(null)
                            } else {
                              setPendingDeleteId(libraryItemKey(book, bookRequestRef(book)))
                            }
                          }}
                          aria-label={isPendingDelete ? t('Click again to confirm') : t('Delete book')}
                          // Permanently visible on touch, where there is no hover
                          // to reveal it — a control that only appears on hover
                          // does not exist on a phone.
                          className={`rounded-xs p-1.5 transition-colors ${
                            isPendingDelete
                              ? 'bg-[color-mix(in_srgb,var(--destructive)_12%,transparent)] text-[var(--destructive)]'
                              : 'text-[var(--muted-foreground)] hover:bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] hover:text-[var(--destructive)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
                          }`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </Tooltip>
                    </div>
                  )}

                  {/* Body */}
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <WorkspaceLabel row={book} />
                    <div className="flex items-center gap-3 pr-3">
                      <LearningCardContent
                        title={book.title || t('Untitled book')}
                        subtitle={
                          book.description ||
                          t('No description yet. Open the book to view its outline.')
                        }
                        icon={<BookOpen size={19} />}
                        progress={(book.reading?.percent ?? 0) / 100}
                      />
                    </div>
                    <div className="mt-auto flex items-center justify-between text-[12px] text-[var(--muted-foreground)]">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {/* Only the states worth acting on. A "Ready" pill on
                            every card in a library of ready books is a word
                            that never varies — and putting it above the title
                            pushed one card's title lower than its neighbours'.
                            Down here it joins the other facts and the grid
                            keeps one baseline. */}
                        {book.status !== 'ready' && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium ${status.className}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                            {t(status.label)}
                          </span>
                        )}
                        {book.can_set_visibility && onShareBook ? (
                          <Tooltip label={t('Change who can read this book')}>
                            <button type="button" onClick={event => {
                              event.stopPropagation()
                              onShareBook(book)
                            }} className="min-h-6 rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                              {book.visibility === 'public' ? t('Public') : t('Private')}
                            </button>
                          </Tooltip>
                        ) : book.visibility === 'public' && book.group === 'mine' ? (
                          <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted-foreground)]">
                            {t('Public')}
                          </span>
                        ) : book.provenance && book.provenance.kind !== 'own' ? (
                          <SourceBadge provenance={book.provenance} className="text-[12px]" />
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <Layers size={11} />
                          {t('{{count}} ch', {
                            count: book.chapter_count || 0,
                          })}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FileText size={11} />
                          {t('{{count}} pages', {
                            count: book.page_count || 0,
                          })}
                        </span>
                        {(book.reading?.percent ?? 0) > 0 && (
                          <span
                            className="inline-flex items-center gap-1 text-[var(--primary)]"
                          >
                            <BookOpen size={11} />
                            {t('{{percent}}% read', {
                              percent: book.reading?.percent ?? 0,
                            })}{' '}
                            ({book.reading?.visited_pages ?? 0}/
                            {book.reading?.total_pages ?? 0})
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={11} />
                        {formatRelativeTime(book.updated_at, i18n.language) || '—'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation()
                        onSelectBook(bookRequestRef(book), book.content_workspace_id ?? '')
                      }}
                      className="mt-2 inline-flex items-center justify-center gap-1 rounded-full bg-[var(--primary)] px-4 py-1.5 text-[13px] font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-90"
                    >
                      <GraduationCap size={13} />
                      {/* Reading position is persisted, so the card can say
                          what opening it will actually do. */}
                      {book.status === 'draft' || book.status === 'spine_ready'
                        ? t('Continue setup')
                        : (book.reading?.visited_pages ?? 0) > 0
                          ? t('Continue reading')
                          : t('Start reading')}
                    </button>
                  </div>
                </div>
              )
            })}
              </div>
            </section>)}
          </div>
        )}
      </div>
    </LearningShell>
  )
}

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode
  label: string
  value: number
  accent?: string
}) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--secondary)_40%,transparent)] px-4 py-3">
      <div className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted-foreground)]">
        <span className={accent || 'text-[var(--muted-foreground)]'}>{icon}</span>
        {label}
      </div>
      <div className={`mt-1 text-xl font-semibold ${accent || 'text-[var(--foreground)]'}`}>
        {value}
      </div>
    </div>
  )
}

function EmptyState({ onNewBook }: { onNewBook?: () => void }) {
  const { t } = useTranslation()
  return (
    <LearningEmptyState
      icon={<BookOpen size={28} />}
      title={t('No books yet')}
      description={t(
        'Create your first AI-generated book from a knowledge base, chat selections or simply a topic.'
      )}
      action={
        onNewBook && (
          <button
            type="button"
            onClick={onNewBook}
            className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[var(--primary)] px-3 text-sm text-[var(--primary-foreground)]"
          >
            <Plus size={14} />
            {t('New book')}
          </button>
        )
      }
    />
  )
}
