'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Loader2,
  NotebookPen,
  Pencil,
  Plus,
  School,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Tooltip from '@/shared/ui/Tooltip'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import NotebookRecordRow, { recordBadgeLabel } from '@/components/notebook/NotebookRecordRow'
import NotebookRecordDetail from '@/components/notebook/NotebookRecordDetail'
import { useNotebookLibrary } from '@/components/notebook/useNotebookLibrary'
import { attachCourseResource } from '@/lib/courses-api'
import { notify } from '@/lib/notifications'
import {
  exportNotebookMarkdown,
  locateFavoriteRecord,
  type NotebookSummary,
} from '@/lib/notebook-api'
import { notebookRoute } from '@/lib/resource-routes'
import { scopedUrl } from '@/lib/workspace-scope'

/** Wide screens show the selected record in a pane beside the list. */
function useWideLayout(): boolean {
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const query = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1280px)') : null
    if (!query) return
    const update = () => setWide(query.matches)
    update()
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])
  return wide
}

const SWATCHES = ['#6366F1', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#64748B'] // design:user-palette

/** The course this visit is scoped to, resolved by the route. */
export interface NotebookCourseScope {
  id: string
  /** Empty when the course could not be read; the chip then says "this course". */
  name: string
  /** Notebooks the course references. Empty means the course has none. */
  notebookIds: string[]
}

interface NotebookConsoleProps {
  /** Notebook to open on arrival from `/notebooks/<id>`. */
  initialNotebookId?: string | null
  initialRecordId?: string | null
  /** Present when arriving from a course; narrows the library to its notebooks. */
  courseScope?: NotebookCourseScope | null
  /** Called after this console attaches something to the course, so the route can re-read it. */
  onScopeChanged?: () => void
}

export default function NotebookConsole({
  initialNotebookId,
  initialRecordId = null,
  courseScope = null,
  onScopeChanged,
}: NotebookConsoleProps) {
  const { t } = useTranslation()
  const router = useRouter()
  const library = useNotebookLibrary(initialNotebookId, courseScope?.notebookIds ?? null)

  const [notebookQuery, setNotebookQuery] = useState('')
  const [recordQuery, setRecordQuery] = useState('')
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(initialRecordId)
  const sourceRedirect = useRef<string | null>(null)
  useEffect(() => {
    setExpandedRecordId(initialRecordId)
    sourceRedirect.current = null
  }, [initialNotebookId, initialRecordId])
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [editingNotebookId, setEditingNotebookId] = useState<string | null>(null)
  const [metaName, setMetaName] = useState('')
  const [metaDescription, setMetaDescription] = useState('')
  const [metaColor, setMetaColor] = useState(SWATCHES[0])
  const [banner, setBanner] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [sourceError, setSourceError] = useState<string | null>(null)
  const sourceRef = useRef<HTMLDivElement>(null)
  const wide = useWideLayout()

  const { notebooks, selected, selectedId } = library
  const courseId = courseScope?.id ?? null

  // Default selection, scope repair, create, and delete can all change the
  // visible resource without a click. Keep the address bar canonical too.
  useEffect(() => {
    if (initialRecordId || !selectedId || selectedId === initialNotebookId) return
    router.replace(scopedUrl(notebookRoute(selectedId, courseId)))
  }, [courseId, initialNotebookId, initialRecordId, router, selectedId])

  const sourcePresent = Boolean(
    initialRecordId &&
    selected &&
    selected.id === initialNotebookId &&
    (!courseScope || courseScope.notebookIds.includes(selected.id)) &&
    selected.records.some(record => record.id === initialRecordId)
  )
  useEffect(() => {
    let cancelled = false
    setSourceError(null)
    if (!initialRecordId || library.loading || library.detailLoading || library.error) return
    if (sourcePresent) {
      sourceRef.current?.scrollIntoView?.({ block: 'nearest' })
      return
    }
    // Wait for the requested collection when the library is still switching.
    if (
      selectedId !== initialNotebookId &&
      notebooks.some(notebook => notebook.id === initialNotebookId) &&
      (!courseScope || courseScope.notebookIds.includes(initialNotebookId ?? ''))
    )
      return
    if (!selected && !library.detailError && selectedId) return
    void locateFavoriteRecord(initialRecordId, initialNotebookId ?? '')
      .then(collectionId => {
        if (cancelled) return
        if (
          collectionId &&
          collectionId !== initialNotebookId &&
          (!courseScope || courseScope.notebookIds.includes(collectionId))
        ) {
          const destination = new URL(
            scopedUrl(notebookRoute(collectionId, courseId)),
            window.location.origin
          )
          destination.searchParams.set('record', initialRecordId)
          const href = `${destination.pathname}${destination.search}`
          if (sourceRedirect.current !== href) {
            sourceRedirect.current = href
            router.replace(href)
          }
        } else {
          setSourceError(t('This favorite is no longer available.'))
        }
      })
      .catch(() => {
        if (!cancelled)
          setSourceError(t('Could not locate this favorite. Try reopening the source link.'))
      })
    return () => {
      cancelled = true
    }
  }, [
    initialNotebookId,
    initialRecordId,
    library.loading,
    library.detailLoading,
    library.detailError,
    library.error,
    notebooks,
    selected,
    selectedId,
    sourcePresent,
    courseScope,
    courseId,
    router,
    t,
  ])

  // How many notebooks exist *for this visit*. Everything the console counts —
  // the badge, whether a filter box is worth showing, which empty state to use
  // — reads this rather than the whole library, or a course-scoped visit would
  // report numbers the list does not back up.
  const scopedNotebooks = useMemo(
    () =>
      courseScope
        ? notebooks.filter(notebook => courseScope.notebookIds.includes(notebook.id))
        : notebooks,
    [courseScope, notebooks]
  )

  const visibleNotebooks = useMemo(() => {
    const needle = notebookQuery.trim().toLowerCase()
    if (!needle) return scopedNotebooks
    return scopedNotebooks.filter(notebook =>
      `${notebook.name} ${notebook.description ?? ''}`.toLowerCase().includes(needle)
    )
  }, [scopedNotebooks, notebookQuery])

  // The library opens the most recent notebook by default, which under a course
  // scope can be one the course does not reference — the list then shows one
  // notebook while the pane beside it shows another. Pull the selection back
  // inside the scope, and when the scope is empty clear it outright: a course
  // with no notebooks must not leave some other course's notes on screen next
  // to a list that says there are none.
  const scopedSelect = library.select
  useEffect(() => {
    if (!courseScope) return
    if (selectedId && courseScope.notebookIds.includes(selectedId)) return
    scopedSelect(scopedNotebooks.length ? scopedNotebooks[0].id : null)
  }, [courseScope, scopedNotebooks, scopedSelect, selectedId])

  const visibleRecords = useMemo(() => {
    const records = selected?.records ?? []
    const needle = recordQuery.trim().toLowerCase()
    if (!needle) return records
    return records.filter(
      record =>
        record.id === initialRecordId ||
        `${record.title} ${record.summary ?? ''} ${record.output ?? ''}`
          .toLowerCase()
          .includes(needle)
    )
  }, [selected, recordQuery, initialRecordId])

  // Wide screens always have a record in the detail pane once there is one.
  useEffect(() => {
    if (!wide || !selected || library.detailLoading) return
    if (selected.records.some(record => record.id === expandedRecordId)) return
    setExpandedRecordId(selected.records[0]?.id ?? null)
  }, [wide, selected, library.detailLoading, expandedRecordId])

  const handleCreate = useCallback(async () => {
    const name = newName.trim()
    if (!name) return
    try {
      const createdId = await library.create(name, newDescription)
      // Made while looking at one course, so it belongs to that course. Asking
      // the learner to go back and attach what they just created inside the
      // course's own view is the busywork the container exists to remove.
      if (createdId && courseScope) {
        await attachCourseResource(courseScope.id, {
          kind: 'notebook',
          ref_id: createdId,
          label: name,
        })
        onScopeChanged?.()
      }
      if (createdId) router.push(scopedUrl(notebookRoute(createdId, courseId)))
      setNewName('')
      setNewDescription('')
      setCreating(false)
    } catch (err) {
      setBanner(err instanceof Error ? err.message : String(err))
    }
  }, [courseId, courseScope, library, newName, newDescription, onScopeChanged, router])

  const beginNotebookEdit = useCallback((notebook: NotebookSummary) => {
    setMetaName(notebook.name)
    setMetaDescription(notebook.description ?? '')
    setMetaColor(notebook.color ?? SWATCHES[0])
    setEditingNotebookId(notebook.id)
  }, [])

  const saveMeta = useCallback(async () => {
    if (!editingNotebookId || !metaName.trim()) return
    try {
      await library.rename(editingNotebookId, {
        name: metaName.trim(),
        description: metaDescription.trim(),
        color: metaColor,
      })
      setEditingNotebookId(null)
    } catch (err) {
      setBanner(err instanceof Error ? err.message : String(err))
    }
  }, [editingNotebookId, library, metaName, metaDescription, metaColor])

  const handleDeleteNotebook = useCallback(async () => {
    if (!selected) return
    const name = selected.name
    setDeleting(true)
    try {
      await library.remove(selected.id)
      router.replace(scopedUrl(notebookRoute(null, courseId)))
      notify(t('Deleted "{{name}}"', { name }), { tone: 'success' })
      setConfirmingDelete(false)
      setEditingNotebookId(null)
    } catch (err) {
      setBanner(err instanceof Error ? err.message : String(err))
    } finally {
      setDeleting(false)
    }
  }, [courseId, library, router, selected, t])

  const handleExport = useCallback(async () => {
    if (!selected) return
    try {
      const markdown = await exportNotebookMarkdown(selected.id)
      const blob = new Blob([markdown], {
        type: 'text/markdown;charset=utf-8',
      })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `${selected.name || selected.id}.md`
      anchor.click()
      URL.revokeObjectURL(url)
      notify(t('Notebook exported'), { tone: 'success' })
    } catch (err) {
      setBanner(err instanceof Error ? err.message : String(err))
    }
  }, [selected, t])

  const openSession = useCallback(
    (sessionId: string) => {
      router.push(scopedUrl(`/chat/${encodeURIComponent(sessionId)}`))
    },
    [router]
  )

  if (library.loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--background)] md:flex-row">
      {/* ── Notebook rail ─────────────────────────────────── */}
      {/* Phones stack the rail above the records instead of squeezing both. */}
      <aside className="flex max-h-[38vh] w-full shrink-0 flex-col border-b border-[var(--border)] bg-[var(--background)] md:max-h-none md:w-[260px] md:border-b-0 md:border-r">
        <div className="flex flex-col gap-2.5 px-3 pb-2.5 pt-3">
          <Link
            href={scopedUrl('/space')}
            className="group inline-flex w-fit items-center gap-1.5 text-[13px] text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
          >
            <ArrowLeft
              size={13}
              strokeWidth={1.8}
              className="transition-transform group-hover:-translate-x-0.5"
            />
            {t('Learning Space')}
          </Link>

          <div className="flex items-center justify-between">
            <h1 className="flex items-center gap-1.5 font-serif text-[18px] font-bold text-[var(--foreground)]">
              <NotebookPen size={14} strokeWidth={1.7} />
              {t('Notebooks')}
              <span className="rounded-full bg-[var(--muted)] px-1.5 py-0.5 font-sans text-[12px] font-normal tabular-nums text-[var(--muted-foreground)]">
                {scopedNotebooks.length}
              </span>
            </h1>
            <Tooltip label={t('New notebook')} side="top">
              <button
                type="button"
                onClick={() => setCreating(v => !v)}
                aria-label={t('New notebook')}
                aria-expanded={creating}
                className="rounded-xs p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <Plus size={15} />
              </button>
            </Tooltip>
          </div>

          {creating && (
            <div className="flex flex-col gap-1.5 rounded-sm border border-[var(--border)] bg-[var(--card)] p-2">
              <input
                autoFocus
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') void handleCreate()
                  if (e.key === 'Escape') setCreating(false)
                }}
                placeholder={t('Notebook name')}
                className="rounded-xs border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-[12.5px] text-[var(--foreground)] outline-none focus:border-[color-mix(in_srgb,var(--primary)_50%,transparent)]"
              />
              <input
                value={newDescription}
                onChange={e => setNewDescription(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') void handleCreate()
                  if (e.key === 'Escape') setCreating(false)
                }}
                placeholder={t('Description (optional)')}
                className="rounded-xs border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-[12px] text-[var(--foreground)] outline-none focus:border-[color-mix(in_srgb,var(--primary)_50%,transparent)]"
              />
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCreate()}
                  disabled={!newName.trim()}
                  className="flex-1 rounded-xs bg-[var(--primary)] px-2 py-1.5 text-[12px] font-medium text-[var(--primary-foreground)] disabled:opacity-40"
                >
                  {t('Create')}
                </button>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="rounded-xs border border-[var(--border)] px-2 py-1.5 text-[12px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  {t('Cancel')}
                </button>
              </div>
            </div>
          )}

          {courseScope ? (
            <div className="flex items-center gap-1.5 rounded-xs border border-[var(--border)] bg-[var(--card)] py-1 pl-2 pr-1 text-[12px] text-[var(--muted-foreground)]">
              <School size={11} strokeWidth={1.8} className="shrink-0" />
              <Link
                href={scopedUrl(`/courses/${courseScope.id}`)}
                className="min-w-0 flex-1 truncate transition-colors hover:text-[var(--foreground)]"
              >
                {courseScope.name || t('This subject')}
              </Link>
              <Link
                href={scopedUrl('/notebooks')}
                aria-label={t('Show every notebook')}
                className="shrink-0 rounded-xs p-0.5 transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X size={11} />
              </Link>
            </div>
          ) : null}

          {scopedNotebooks.length > 6 && (
            <div className="relative">
              <Search
                size={12}
                className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
              />
              <input
                value={notebookQuery}
                onChange={e => setNotebookQuery(e.target.value)}
                placeholder={t('Filter notebooks')}
                className="w-full rounded-xs border border-[var(--border)] bg-[var(--background)] py-1.5 pl-7 pr-2 text-[12px] text-[var(--foreground)] outline-none focus:border-[color-mix(in_srgb,var(--primary)_50%,transparent)]"
              />
            </div>
          )}
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {visibleNotebooks.map(notebook => {
            const active = selectedId === notebook.id
            if (editingNotebookId === notebook.id) {
              return (
                <form
                  key={notebook.id}
                  aria-label={t('Edit notebook')}
                  className="mb-0.5 flex flex-col gap-1.5 rounded-sm border border-[var(--border)] bg-[var(--card)] p-2"
                  onSubmit={event => {
                    event.preventDefault()
                    void saveMeta()
                  }}
                >
                  <input
                    autoFocus
                    aria-label={t('Notebook name')}
                    value={metaName}
                    onChange={e => setMetaName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Escape') setEditingNotebookId(null)
                    }}
                    placeholder={t('Notebook name')}
                    className="rounded-xs border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-[12.5px] text-[var(--foreground)] outline-none focus:border-[color-mix(in_srgb,var(--primary)_50%,transparent)]"
                  />
                  <input
                    aria-label={t('Description (optional)')}
                    value={metaDescription}
                    onChange={e => setMetaDescription(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Escape') setEditingNotebookId(null)
                    }}
                    placeholder={t('Description (optional)')}
                    className="rounded-xs border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-[12px] text-[var(--foreground)] outline-none focus:border-[color-mix(in_srgb,var(--primary)_50%,transparent)]"
                  />
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1">
                      {SWATCHES.map(swatch => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setMetaColor(swatch)}
                          aria-label={swatch}
                          className={`h-3.5 w-3.5 rounded-full transition-transform ${
                            metaColor === swatch
                              ? 'ring-2 ring-[color-mix(in_srgb,var(--foreground)_40%,transparent)] ring-offset-1 ring-offset-[var(--card)]'
                              : 'hover:scale-110'
                          }`}
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingNotebookId(null)}
                      className="ml-auto rounded-xs border border-[var(--border)] px-2 py-1 text-[12px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    >
                      {t('Cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={!metaName.trim()}
                      className="rounded-xs bg-[var(--primary)] px-2 py-1 text-[12px] font-medium text-[var(--primary-foreground)] disabled:opacity-40"
                    >
                      {t('Save')}
                    </button>
                  </div>
                </form>
              )
            }

            return (
              <div
                key={notebook.id}
                className={`group/nb relative mb-0.5 flex w-full items-start gap-2 rounded-lg border py-2 pl-3 pr-2 text-left transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
                  active ? 'border-[var(--border)] bg-[var(--card)]' : 'border-transparent hover:bg-[var(--secondary)]'
                }`}
              >
                {/* The active row is a white pill: the dot alone carries the
                    notebook's colour, not its selected state. */}
                <span
                  aria-hidden
                  className="mt-[7px] h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: notebook.color || '#6366F1' /* design:user-palette */ }}
                />
                <button
                  type="button"
                  onClick={() => {
                    library.select(notebook.id)
                    router.push(scopedUrl(notebookRoute(notebook.id, courseId)))
                  }}
                  aria-current={active ? 'true' : undefined}
                  className="flex min-w-0 flex-1 items-start gap-2 text-left focus-visible:outline-none"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`min-w-0 flex-1 truncate text-[14px] ${active ? 'font-semibold text-[var(--foreground)]' : 'font-medium text-[color-mix(in_srgb,var(--foreground)_85%,transparent)]'}`}
                      >
                        {notebook.name}
                      </span>
                      {notebook.unreadable ? (
                        <AlertTriangle size={11} className="shrink-0 text-[var(--destructive)]" />
                      ) : (
                        <span className="shrink-0 text-[12px] tabular-nums text-[var(--muted-foreground)]">
                          {notebook.record_count ?? 0}
                        </span>
                      )}
                    </span>
                    {notebook.description && (
                      <span className="mt-0.5 block truncate text-[12px] text-[var(--muted-foreground)]">
                        {notebook.description}
                      </span>
                    )}
                  </span>
                </button>
                <Tooltip label={t('Edit notebook')} side="bottom">
                  <button
                    type="button"
                    aria-label={t('Edit notebook')}
                    onClick={() => beginNotebookEdit(notebook)}
                    className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-xs text-[var(--muted-foreground)] opacity-60 transition-[background-color,color,opacity,transform] duration-150 active:scale-[0.97] hover:bg-[var(--muted)] hover:text-[var(--foreground)] hover:opacity-100 focus-visible:bg-[var(--muted)] focus-visible:text-[var(--foreground)] focus-visible:opacity-100 focus-visible:outline-none"
                  >
                    <Pencil size={12} />
                  </button>
                </Tooltip>
              </div>
            )
          })}
          {!visibleNotebooks.length && (
            <p
              data-test="notebooks-empty"
              className="px-2 py-8 text-center text-[12px] text-[var(--muted-foreground)]"
            >
              {scopedNotebooks.length
                ? t('No notebooks match your filter.')
                : t('No notebooks yet.')}
            </p>
          )}
        </nav>
      </aside>

      {/* ── Records ───────────────────────────────────────── */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--card)]">
        {banner && (
          <div
            role="alert"
            className="flex items-center gap-2 border-b border-[color-mix(in_srgb,var(--destructive)_30%,transparent)] bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] px-4 py-2 text-[12px] text-[var(--destructive)]"
          >
            <AlertTriangle size={13} />
            <span className="flex-1">{banner}</span>
            <button type="button" onClick={() => setBanner(null)}>
              <X size={13} />
            </button>
          </div>
        )}

        {library.error ? (
          <ConsoleNotice
            tone="error"
            title={t('Could not load your notebooks')}
            detail={library.error}
            action={
              <button
                type="button"
                onClick={() => void library.reload()}
                className="rounded-sm bg-[var(--primary)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--primary-foreground)]"
              >
                {t('Retry')}
              </button>
            }
          />
        ) : initialRecordId && !sourcePresent ? (
          sourceError ? (
            <ConsoleNotice tone="error" title={sourceError} detail="" />
          ) : (
            <div className="flex h-full items-center justify-center" aria-busy="true">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
            </div>
          )
        ) : !selected && !library.detailLoading ? (
          <ConsoleNotice
            tone="empty"
            title={
              library.detailError
                ? t('This notebook could not be opened')
                : courseScope && scopedNotebooks.length === 0
                  ? t('This subject has no notebook yet')
                  : t('No notebook selected')
            }
            detail={
              library.detailError ??
              (courseScope && scopedNotebooks.length === 0
                ? t(
                    'Make one here and it joins this subject — its notes then travel with everything else in it.'
                  )
                : t('Pick a notebook on the left, or create one to get started.'))
            }
          />
        ) : (
          <>
            <header className="mx-auto flex w-full max-w-[840px] shrink-0 flex-col gap-3 px-4 pb-4 pt-5 md:px-6 md:pt-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  aria-hidden
                  className="h-3 w-3 shrink-0 self-start rounded-full mt-3"
                  style={{ backgroundColor: selected?.color || '#6366F1' /* design:user-palette */ }}
                />
                <div className="min-w-[60%] flex-1 md:min-w-0">
                  <h2 className="truncate font-serif text-[28px] font-bold leading-tight text-[var(--foreground)]">
                    {selected?.name}
                  </h2>
                  {selected?.description && (
                    <p className="mt-1 truncate text-[14px] text-[var(--muted-foreground)]">
                      {selected.description}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-[13px] tabular-nums text-[var(--muted-foreground)]">
                  {selected?.records.length ?? 0} {t('records')}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <HeaderAction
                    label={t('Export as Markdown')}
                    icon={Download}
                    onClick={() => void handleExport()}
                  />
                  <HeaderAction
                    label={t('Delete notebook')}
                    icon={Trash2}
                    tone="danger"
                    onClick={() => setConfirmingDelete(true)}
                  />
                </div>
              </div>

              {(selected?.records.length ?? 0) > 8 && (
                <div className="relative">
                  <Search
                    size={12}
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
                  />
                  <input
                    value={recordQuery}
                    onChange={e => setRecordQuery(e.target.value)}
                    placeholder={t('Search records in this notebook')}
                    className="w-full rounded-full border border-[var(--border)] bg-[var(--card)] py-2 pl-8 pr-3 text-[14px] text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                  />
                </div>
              )}
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {library.detailLoading ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
                </div>
              ) : visibleRecords.length ? (
                <div className="mx-auto w-full max-w-[840px] space-y-2 px-4 pb-10 md:px-6">
                  {visibleRecords.map(record => (
                    <div
                      key={record.id}
                      ref={record.id === initialRecordId ? sourceRef : undefined}
                      className={`overflow-hidden rounded-xl border bg-[var(--card)] transition-colors hover:border-[var(--ring)] ${
                        wide && expandedRecordId === record.id
                          ? 'border-[var(--foreground)] ring-1 ring-[var(--foreground)]'
                          : 'border-[var(--border)]'
                      }`}
                    >
                      <NotebookRecordRow
                        record={record}
                        notebooks={notebooks}
                        currentNotebookId={selected!.id}
                        expanded={!wide && expandedRecordId === record.id}
                        selected={wide ? expandedRecordId === record.id : undefined}
                        onToggle={() =>
                          setExpandedRecordId(
                            wide ? record.id : expandedRecordId === record.id ? null : record.id
                          )
                        }
                        onEdit={library.editRecord}
                        onDelete={library.removeRecord}
                        onRelocate={library.relocateRecord}
                        onOpenSession={openSession}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <ConsoleNotice
                  tone="empty"
                  title={
                    recordQuery ? t('No records match your search') : t('This notebook is empty')
                  }
                  detail={
                    recordQuery
                      ? t('Try a different word.')
                      : t('Save something to it from a chat, research run, or Co-Writer document.')
                  }
                />
              )}
            </div>
          </>
        )}
      </section>

      {wide &&
        selected &&
        (() => {
          const record = selected.records.find(item => item.id === expandedRecordId)
          if (!record) return null
          return (
            <NotebookRecordDetail
              record={record}
              notebook={notebooks.find(item => item.id === selected.id)}
              badge={recordBadgeLabel(record, t)}
              onEdit={library.editRecord}
              onClose={() => setExpandedRecordId(null)}
            />
          )
        })()}

      <ConfirmDialog
        open={confirmingDelete && Boolean(selected)}
        title={t('Delete this notebook?')}
        confirmLabel={t('Delete')}
        tone="danger"
        busy={deleting}
        onConfirm={() => void handleDeleteNotebook()}
        onCancel={() => setConfirmingDelete(false)}
      >
        <p className="text-[13px] leading-relaxed text-[var(--muted-foreground)]">
          {(selected?.record_count ?? 0) > 0
            ? t('"{{name}}" and its {{count}} records will be deleted. This cannot be undone.', {
                name: selected?.name ?? '',
                count: selected?.record_count ?? 0,
              })
            : t('"{{name}}" will be deleted.', { name: selected?.name ?? '' })}
        </p>
      </ConfirmDialog>
    </div>
  )
}

function HeaderAction({
  label,
  icon: Icon,
  onClick,
  tone = 'default',
}: {
  label: string
  icon: typeof Pencil
  onClick: () => void
  tone?: 'default' | 'danger'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full border bg-[var(--card)] px-3 text-[13px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
        tone === 'danger'
          ? 'border-[color-mix(in_srgb,var(--destructive)_35%,var(--border))] text-[var(--destructive)] hover:bg-[color-mix(in_srgb,var(--destructive)_6%,transparent)]'
          : 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--secondary)]'
      }`}
    >
      <Icon size={14} />
      {label}
    </button>
  )
}

function ConsoleNotice({
  tone,
  title,
  detail,
  action,
}: {
  tone: 'empty' | 'error'
  title: string
  detail: string
  action?: React.ReactNode
}) {
  const Icon = tone === 'error' ? AlertTriangle : NotebookPen
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className="flex h-full flex-col items-center justify-center gap-2.5 px-6 py-16 text-center"
    >
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${
          tone === 'error'
            ? 'bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] text-[var(--destructive)]'
            : 'bg-[var(--muted)] text-[var(--muted-foreground)]'
        }`}
      >
        <Icon size={16} />
      </span>
      <p className="text-[13.5px] font-medium text-[var(--foreground)]">{title}</p>
      <p className="max-w-sm text-[12.5px] leading-relaxed text-[var(--muted-foreground)]">
        {detail}
      </p>
      {action}
    </div>
  )
}
