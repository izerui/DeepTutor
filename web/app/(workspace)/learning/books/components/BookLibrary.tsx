'use client'

import { pageGridClass } from '@/components/layout/FeaturePage'
import { useLibraryFilter, WorkspaceLabel } from '@/components/learning/LibraryWorkspace'
import { libraryItemKey } from '@/lib/learning-library'
import { bookRequestRef } from '@/lib/book-sharing'
import { bookApi } from '@/lib/book-api'
import { SourceBadge } from '@/components/common/SourceBadge'
import { groupByProvenance, provenanceGroupTitle } from '@/lib/provenance'

import {
  LearningShell,
  LearningEmptyState,
  LearningErrorState,
  LearningSkeleton,
} from '@/components/learning/LearningShell'

import { useEffect, useMemo, useState } from 'react'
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
import { FACE_INK, faceColor, faceForKey } from '@/components/common/TutorFace'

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

  // The ready book read most recently, for the "Continue reading" lead.
  const current = useMemo(
    () =>
      books
        .filter(book => book.status === 'ready' && (book.reading?.visited_pages ?? 0) > 0)
        .sort((a, b) => b.updated_at - a.updated_at)[0] ?? null,
    [books],
  )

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
        {current && (
          // Prototype books.html `.bk-hero`: the book being read leads the page.
          <section aria-label={t('Continue reading')}
            className="mb-6 flex flex-col gap-5 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-5 sm:flex-row sm:items-center">
            <div className="w-full shrink-0 sm:w-[120px]">
              <BookCover title={current.title || t('Untitled book')} colorKey={`book:${current.id}`} author="" compact />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[12px] text-[var(--muted-foreground)]">{t('Continue reading')}</p>
              <p className="truncate font-serif text-[24px] font-bold leading-tight text-[var(--foreground)]">{current.title || t('Untitled book')}</p>
              {current.description && (
                <p className="line-clamp-1 text-[13px] text-[var(--muted-foreground)]">{current.description}</p>
              )}
              <div className="flex max-w-md items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--muted)]" aria-hidden>
                  <div className="h-full rounded-full bg-[var(--success)]" style={{ width: `${current.reading?.percent ?? 0}%` }} />
                </div>
                <span className="shrink-0 text-[12px] text-[var(--muted-foreground)]">
                  {t('{{percent}}% read', { percent: current.reading?.percent ?? 0 })} ({current.reading?.visited_pages ?? 0}/{current.reading?.total_pages ?? 0})
                </span>
              </div>
              <button type="button"
                onClick={() => onSelectBook(bookRequestRef(current), current.content_workspace_id ?? '')}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[var(--primary)] px-4 text-[13.5px] font-medium text-[var(--primary-foreground)] hover:opacity-90">
                <BookOpen size={14} aria-hidden />
                {t('Continue reading')}
              </button>
            </div>
            <ChapterQuiz book={current} />
          </section>
        )}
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

                  {/* Body. Prototype books.html `.bk-card`: the cover names the
                      book, then its title, the facts, how far one has read and
                      the way in. */}
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <BookCover
                      title={book.title || t('Untitled book')}
                      colorKey={`book:${book.id}`}
                      author={book.provenance && book.provenance.kind !== 'own' ? book.provenance.name : ''}
                    />
                    <WorkspaceLabel row={book} />
                    <div className="min-w-0 pr-1">
                      <p className="truncate text-[15px] font-semibold text-[var(--foreground)]">
                        {book.title || t('Untitled book')}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-[var(--muted-foreground)]">
                        {book.description || t('No description yet. Open the book to view its outline.')}
                      </p>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={t('Reading progress of {{title}}', { title: book.title || t('Untitled book') })}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={book.reading?.percent ?? 0}
                      className="h-1.5 overflow-hidden rounded-full bg-[var(--muted)]"
                    >
                      <div className="h-full rounded-full bg-[var(--success)]" style={{ width: `${book.reading?.percent ?? 0}%` }} />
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

/** Prototype books.html cover: the book's colour, its title in the serif, who
 * wrote it when it is not one's own, and a quiet line drawing. */
function BookCover({ title, colorKey, author, compact = false }: { title: string; colorKey: string; author: string; compact?: boolean }) {
  const { t } = useTranslation()
  return (
    <div
      data-testid="book-cover"
      aria-hidden
      className={`relative overflow-hidden rounded-lg ${compact ? 'h-[150px] sm:h-[160px]' : 'h-[150px]'}`}
      style={{ background: faceColor(faceForKey(colorKey)), color: FACE_INK }}
    >
      <span className="absolute inset-y-0 left-0 w-2 bg-[color-mix(in_srgb,currentColor_12%,transparent)]" />
      <p className={`line-clamp-3 pl-6 pt-4 font-serif font-bold leading-snug ${compact ? 'pr-4 text-[15px]' : 'pr-10 text-[18px]'}`}>{title}</p>
      {author && (
        <p className="absolute bottom-3 left-6 text-[12px] opacity-75">{t('By {{name}}', { name: author })}</p>
      )}
      <svg className="absolute bottom-0 right-0 opacity-40" width="96" height="96" viewBox="0 0 96 96" fill="none">
        <path d="M20 96 96 20M44 96 96 44M68 96l28-28" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="62" cy="62" r="24" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    </div>
  )
}

type QuizMark = 'right' | 'wrong' | 'answered' | 'todo'

/** Prototype books.html `.bk-hero`: the reading chapter's quiz, a mark per question. */
function ChapterQuiz({ book }: { book: Book }) {
  const { t } = useTranslation()
  const [marks, setMarks] = useState<QuizMark[]>([])
  const pageId = book.reading?.current_page_id ?? ''
  useEffect(() => {
    if (!pageId) return
    let alive = true
    bookApi
      .get(bookRequestRef(book), { workspaceId: book.content_workspace_id ?? undefined })
      .then(detail => {
        const page = (detail.pages ?? []).find(item => item.id === pageId)
        const attempts = detail.progress?.quiz_attempts ?? []
        const next: QuizMark[] = []
        for (const block of page?.blocks ?? []) {
          if (block.type !== 'quiz' || block.status === 'hidden') continue
          const questions = (block.payload?.questions as Array<{ question_id?: string }> | undefined) ?? []
          questions.forEach((question, index) => {
            const id = question.question_id || `${block.id}:${index + 1}`
            const last = attempts.filter(item => item.page_id === pageId && item.question_id === id).at(-1)
            next.push(!last ? 'todo' : last.is_correct === true ? 'right' : last.is_correct === false ? 'wrong' : 'answered')
          })
        }
        // No quiz in this chapter: leave the (empty) state alone rather than re-render.
        if (alive) setMarks(prev => (next.length === 0 && prev.length === 0 ? prev : next))
      })
      .catch(() => alive && setMarks(prev => (prev.length === 0 ? prev : [])))
    return () => {
      alive = false
    }
  }, [book, pageId])
  if (marks.length === 0) return null
  const tone: Record<QuizMark, string> = {
    right: 'bg-[var(--success-surface)] text-[var(--success-foreground)]',
    wrong: 'bg-[color-mix(in_srgb,var(--destructive)_12%,var(--card))] text-[var(--destructive)]',
    answered: 'bg-[var(--muted)] text-[var(--muted-foreground)]',
    todo: 'border border-dashed border-[var(--border-hover)]',
  }
  return (
    <div className="shrink-0 space-y-2 border-t border-[var(--border-soft)] pt-4 sm:w-[230px] sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
      <p className="text-[12px] text-[var(--muted-foreground)]">{t("This chapter's quiz")}</p>
      <ul aria-label={t("This chapter's quiz")} className="flex flex-wrap gap-1.5">
        {marks.map((mark, index) => (
          <li key={index} title={mark === 'todo' ? t('Not answered yet') : undefined}
            className={`grid h-7 min-w-[34px] place-items-center rounded-tag px-2 text-[12px] font-medium ${tone[mark]}`}>
            {mark === 'right' ? t('Right') : mark === 'wrong' ? t('Wrong') : ''}
          </li>
        ))}
      </ul>
      {marks.includes('wrong') && (
        <p className="text-[12px] text-[var(--muted-foreground)]">{t('Wrong answers went to your mistakes in Practice.')}</p>
      )}
    </div>
  )
}
