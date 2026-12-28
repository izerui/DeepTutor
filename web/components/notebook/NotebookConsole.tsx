'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Download, FolderInput, NotebookPen, Pencil, Plus, School, Trash2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { ListPage, type ListFilter } from '@/components/layout/ListPage'
import { pageActionClass } from '@/components/layout/FeaturePage'
import { LearningErrorState } from '@/components/learning/LearningShell'
import NotebookRecordDetail from '@/components/notebook/NotebookRecordDetail'
import { recordBadgeLabel } from '@/components/notebook/record-badge'
import { useNotebookLibrary } from '@/components/notebook/useNotebookLibrary'
import { runBatch } from '@/lib/batch'
import { confirmAction } from '@/lib/confirm'
import { attachCourseResource } from '@/lib/courses-api'
import { exportNotebookMarkdown, locateFavoriteRecord, type NotebookRecordItem, type NotebookSummary } from '@/lib/notebook-api'
import { notify } from '@/lib/notifications'
import { notebookRoute } from '@/lib/resource-routes'
import { scopedUrl } from '@/lib/workspace-scope'
import { Button } from '@/shared/ui/Button'
import { NameCell, type Column } from '@/shared/ui/DataTable'
import { Dialog } from '@/shared/ui/Dialog'
import { MoreMenu } from '@/shared/ui/MoreMenu'
import { leaveCurrent } from '@/lib/leave-guard'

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

/**
 * Notebooks (docs/design/prototype/library.html, 「笔记本」): pick a notebook, see
 * what it holds in one table, read and rename a note beside it. Notes come
 * from chats, reading and research; to rework one it goes into a page of one's own.
 */
export default function NotebookConsole({
  initialNotebookId,
  initialRecordId = null,
  courseScope = null,
  onScopeChanged,
}: NotebookConsoleProps) {
  const { t } = useTranslation()
  const router = useRouter()
  const library = useNotebookLibrary(initialNotebookId, courseScope?.notebookIds ?? null)

  const sourceRedirect = useRef<string | null>(null)
  useEffect(() => {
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
  const [relocating, setRelocating] = useState<{ records: NotebookRecordItem[]; clear: () => void } | null>(null)
  // Which source link failed, and why; another link starts clean.
  const sourceKey = `${initialNotebookId ?? ''}:${initialRecordId ?? ''}`
  const [sourceFailure, setSourceFailure] = useState<{ key: string; message: string } | null>(null)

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
    if (!initialRecordId || library.loading || library.detailLoading || library.error) return
    if (sourcePresent) {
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
          setSourceFailure({ key: sourceKey, message: t('This favorite is no longer available.') })
        }
      })
      .catch(() => {
        if (!cancelled)
          setSourceFailure({ key: sourceKey, message: t('Could not locate this favorite. Try reopening the source link.') })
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
    sourceKey,
    t,
  ])
  const sourceError = sourceFailure?.key === sourceKey && !sourcePresent ? sourceFailure.message : null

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

  const handleDeleteNotebook = async () => {
    if (!selected) return
    const { name, id } = selected
    const count = selected.records.length
    const sure = await confirmAction({
      title: t('Delete “{{title}}”?', { title: name }),
      body: count > 0 ? t('Its {{count}} notes are deleted too. This cannot be undone.', { count }) : t('It is empty.'),
      confirmLabel: t('Delete notebook'),
    })
    if (!sure) return
    try {
      await library.remove(id)
      router.replace(scopedUrl(notebookRoute(null, courseId)))
      notify(t('Deleted "{{name}}"', { name }), { tone: 'success' })
      setEditingNotebookId(null)
    } catch (err) {
      setBanner(err instanceof Error ? err.message : String(err))
    }
  }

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

  const failed = (err: unknown) => notify(err instanceof Error ? err.message : String(err), { tone: 'error' })
  const removeRecords = async (records: NotebookRecordItem[], after?: () => void) => {
    const sure = await confirmAction({
      title: records.length === 1 ? t('Delete “{{title}}”?', { title: records[0].title }) : t('Delete {{count}} notes?', { count: records.length }),
      body: t('This cannot be undone.'),
      confirmLabel: t('Delete'),
    })
    if (!sure) return
    try {
      const { complete } = await runBatch({ title: t('Deleting {{count}} notes', { count: records.length }), items: records.map(record => ({ key: record.id, label: record.title })), work: library.removeRecord, said: count => t('{{count}} deleted', { count }) })
      if (complete) after?.()
    } catch (err) {
      failed(err)
    }
  }
  const relocate = async (records: NotebookRecordItem[], target: string, mode: 'move' | 'copy') => {
    const name = notebooks.find(item => item.id === target)?.name ?? ''
    return runBatch({
      title: t(mode === 'move' ? 'Moving {{count}} notes' : 'Copying {{count}} notes', { count: records.length }),
      items: records.map(record => ({ key: record.id, label: record.title })),
      work: id => library.relocateRecord(id, target, mode),
      said: count => t(mode === 'move' ? '{{count}} moved to “{{name}}”' : '{{count}} copied to “{{name}}”', { count, name }),
    })
  }

  const records = selected?.records ?? []
  const locating = Boolean(initialRecordId) && !sourcePresent
  const current = notebooks.find(item => item.id === selectedId)
  const kinds = new Map(records.map(record => [record.type, recordBadgeLabel(record, t)]))
  const columns: Column<NotebookRecordItem>[] = [
    { key: 'name', header: t('Name'), sort: record => record.title, cell: record => <NameCell title={record.title} detail={record.summary || record.user_query} /> },
    { key: 'kind', header: t('Kind'), hideBelow: 'lg', phone: 'second', cell: record => <span className="whitespace-nowrap rounded-tag bg-[var(--muted)] px-2 py-0.5 text-[12px] font-medium">{recordBadgeLabel(record, t)}</span> },
    { key: 'when', header: t('Saved on'), align: 'right', phone: 'end', className: 'whitespace-nowrap text-[13px] text-[var(--muted-foreground)]', sort: record => record.created_at ?? null, cell: record => (record.created_at ? new Date(record.created_at * 1000).toLocaleDateString() : '—') },
  ]
  const filters: ListFilter<NotebookRecordItem>[] = [
    { key: 'kind', label: t('Kind'), any: t('All kinds'), options: kinds.size > 1 ? [...kinds].map(([value, label]) => ({ value, label })) : [], test: (record, value) => record.type === value },
  ]
  const newButton = (
    <button type="button" className={pageActionClass('primary')} onClick={() => setCreating(true)}>
      <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
      {t('New notebook')}
    </button>
  )
  const picker = scopedNotebooks.length > 0 && (
    <nav aria-label={t('Notebooks')} className="mb-3 flex flex-wrap items-center gap-1.5">
      {scopedNotebooks.map(notebook => {
        const active = notebook.id === selectedId
        return (
          <button
            key={notebook.id}
            type="button"
            aria-current={active ? 'true' : undefined}
            onClick={() => leaveCurrent(() => {
              library.select(notebook.id)
              router.push(scopedUrl(notebookRoute(notebook.id, courseId)))
            })}
            className={`inline-flex h-9 max-w-[240px] items-center gap-2 rounded-sm border px-3 text-[14px] transition-colors ${active ? 'border-[var(--primary)] bg-[var(--accent)] font-medium' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-hover)]'}`}
          >
            {/* design:user-palette */}
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: notebook.color || SWATCHES[0] }} />
            <span className="truncate">{notebook.name}</span>
            {notebook.unreadable ? <AlertTriangle size={12} aria-label={t('This notebook could not be opened')} className="shrink-0 text-[var(--destructive)]" /> : <span className="text-[12px] tabular-nums text-[var(--muted-foreground)]">{notebook.record_count ?? 0}</span>}
          </button>
        )
      })}
      {selected ? (
        <MoreMenu
          label={t('Notebook actions')}
          testId="notebook-more"
          items={[
            { key: 'edit', label: t('Edit notebook'), icon: <Pencil size={14} aria-hidden="true" />, onSelect: () => current && beginNotebookEdit(current) },
            { key: 'export', label: t('Export as Markdown'), icon: <Download size={14} aria-hidden="true" />, onSelect: () => void handleExport() },
            { key: 'delete', label: t('Delete notebook'), icon: <Trash2 size={14} aria-hidden="true" />, danger: true, onSelect: () => void handleDeleteNotebook() },
          ]}
        />
      ) : null}
    </nav>
  )
  return (
    <>
      <ListPage<NotebookRecordItem>
        key={selectedId ?? 'none'}
        title={t('Notebooks')}
        meta={
          courseScope ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] py-0.5 pl-2.5 pr-1 text-[13px]">
              <School size={12} strokeWidth={1.8} aria-hidden="true" />
              <Link href={scopedUrl(`/courses/${courseScope.id}`)} className="hover:underline">{courseScope.name || t('This subject')}</Link>
              <Link href={scopedUrl('/notebooks')} aria-label={t('Show every notebook')} className="grid h-5 w-5 place-items-center rounded-full hover:bg-[var(--muted)]"><X size={12} aria-hidden="true" /></Link>
            </span>
          ) : null
        }
        action={newButton}
        top={
          <>
            {banner ? <LearningErrorState message={banner} onRetry={() => setBanner(null)} /> : null}
            {picker}
          </>
        }
        error={library.error ? library.error : sourceError ?? library.detailError}
        onRetry={() => void library.reload()}
        loading={library.loading || library.detailLoading || (locating && !sourceError && !library.error)}
        label={selected?.name ?? t('Notebooks')}
        storageKey="notes"
        rowTestId="note-row"
        rows={locating ? [] : records}
        rowKey={record => record.id}
        initialKey={sourcePresent ? initialRecordId : null}
        columns={columns}
        filters={filters}
        search={{ placeholder: t('Search records in this notebook'), text: record => [record.title, record.summary, record.output, record.user_query] }}
        bulk={{
          actions: (picked, clear) => (
            <>
              {notebooks.length > 1 ? <Button size="sm" variant="secondary" onClick={() => setRelocating({ records: picked, clear })}><FolderInput size={14} aria-hidden="true" />{t('Move or copy')}</Button> : null}
              <Button size="sm" variant="danger" onClick={() => void removeRecords(picked, clear)}><Trash2 size={14} aria-hidden="true" />{t('Delete')}</Button>
            </>
          ),
        }}
        detail={record => (
          <NotebookRecordDetail
            record={record}
            notebook={current}
            badge={recordBadgeLabel(record, t)}
            onEdit={library.editRecord}
            onRelocate={notebooks.length > 1 ? () => setRelocating({ records: [record], clear: () => undefined }) : undefined}
            onDelete={() => void removeRecords([record])}
          />
        )}
        empty={{
          icon: <NotebookPen size={20} strokeWidth={1.8} aria-hidden="true" />,
          title: selected ? t('This notebook is empty') : courseScope ? t('This subject has no notebook yet') : t('No notebooks yet.'),
          description: selected
            ? t('Save something to it from a chat, research run, or Co-Writer document.')
            : courseScope
              ? t('Make one here and it joins this subject — its notes then travel with everything else in it.')
              : t('A notebook keeps what is worth keeping: a good answer, a passage, a finding.'),
          action: selected ? undefined : newButton,
        }}
      />
      <NotebookDialog
        open={creating}
        title={t('New notebook')}
        name={newName}
        description={newDescription}
        onName={setNewName}
        onDescription={setNewDescription}
        onClose={() => setCreating(false)}
        onSave={() => void handleCreate()}
        saveLabel={t('Create')}
      />
      <NotebookDialog
        open={Boolean(editingNotebookId)}
        title={t('Edit notebook')}
        name={metaName}
        description={metaDescription}
        color={metaColor}
        onName={setMetaName}
        onDescription={setMetaDescription}
        onColor={setMetaColor}
        onClose={() => setEditingNotebookId(null)}
        onSave={() => void saveMeta()}
        saveLabel={t('Save')}
      />
      {relocating ? (
        <RelocateDialog
          count={relocating.records.length}
          targets={notebooks.filter(item => item.id !== selectedId && !item.unreadable)}
          onClose={() => setRelocating(null)}
          onPick={(target, mode) => {
            const job = relocating
            setRelocating(null)
            void relocate(job.records, target, mode).then(({ complete }) => { if (complete) job.clear() }).catch(failed)
          }}
        />
      ) : null}
    </>
  )
}

const field = 'mt-1.5 h-9 w-full rounded-sm border border-[var(--input)] bg-[var(--card)] px-3 text-[14px] font-normal'

function NotebookDialog({
  open,
  title,
  name,
  description,
  color,
  saveLabel,
  onName,
  onDescription,
  onColor,
  onClose,
  onSave,
}: {
  open: boolean
  title: string
  name: string
  description: string
  color?: string
  saveLabel: string
  onName: (value: string) => void
  onDescription: (value: string) => void
  onColor?: (value: string) => void
  onClose: () => void
  onSave: () => void
}) {
  const { t } = useTranslation()
  return (
    <Dialog open={open} onClose={onClose} size="sm" title={title} closeLabel={t('Close')}>
      <form
        aria-label={title}
        className="space-y-4"
        onSubmit={event => {
          event.preventDefault()
          onSave()
        }}
      >
        <label className="block text-[13px] font-medium">
          {t('Notebook name')}
          <input data-autofocus value={name} maxLength={120} onChange={event => onName(event.target.value)} className={field} />
        </label>
        <label className="block text-[13px] font-medium">
          {t('Description (optional)')}
          <input value={description} onChange={event => onDescription(event.target.value)} className={field} />
        </label>
        {onColor ? (
          <div role="group" aria-label={t('Color')} className="flex items-center gap-2">
            {SWATCHES.map(swatch => (
              <button
                key={swatch}
                type="button"
                aria-label={swatch}
                aria-pressed={color === swatch}
                onClick={() => onColor(swatch)}
                className="h-6 w-6 rounded-full aria-pressed:ring-2 aria-pressed:ring-[var(--foreground)] aria-pressed:ring-offset-2 aria-pressed:ring-offset-[var(--card)]"
                style={{ backgroundColor: swatch }}
              />
            ))}
          </div>
        ) : null}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" variant="primary" disabled={!name.trim()}>{saveLabel}</Button>
        </div>
      </form>
    </Dialog>
  )
}

function RelocateDialog({ count, targets, onClose, onPick }: { count: number; targets: NotebookSummary[]; onClose: () => void; onPick: (target: string, mode: 'move' | 'copy') => void }) {
  const { t } = useTranslation()
  const [target, setTarget] = useState(targets[0]?.id ?? '')
  return (
    <Dialog
      open
      size="sm"
      onClose={onClose}
      title={t('Move or copy')}
      description={t('{{count}} notes', { count })}
      closeLabel={t('Close')}
      footer={
        <>
          <Button variant="secondary" disabled={!target} onClick={() => onPick(target, 'copy')}>{t('Copy there')}</Button>
          <Button variant="primary" disabled={!target} onClick={() => onPick(target, 'move')}>{t('Move there')}</Button>
        </>
      }
    >
      <label className="block text-[13px] font-medium">
        {t('Notebook')}
        <select data-autofocus value={target} onChange={event => setTarget(event.target.value)} className={field}>
          {targets.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
    </Dialog>
  )
}
