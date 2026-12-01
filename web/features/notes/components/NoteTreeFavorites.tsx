'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bookmark, Folder, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createNotebook, listNotebooks, type NotebookSummary } from '@/lib/notebook-api'
import { notebookRoute } from '@/lib/resource-routes'
import { scopedUrl } from '@/lib/workspace-scope'

/**
 * The favorites collections under the page tree: each with its record
 * count, opening its detail at /notebooks/<id>. The links carry
 * `data-note-source`, so the notebook saves the page before leaving.
 */
export default function NoteTreeFavorites() {
  const { t } = useTranslation()
  const router = useRouter()
  const [notebooks, setNotebooks] = useState<NotebookSummary[] | null>(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    void listNotebooks()
      .then(list => {
        setNotebooks(list)
        setError('')
      })
      .catch(err => setError(err instanceof Error ? err.message : String(err)))
  }, [])
  useEffect(load, [load])
  const create = async () => {
    const trimmed = name.trim()
    if (!trimmed || busy) return
    setBusy(true)
    try {
      const notebook = await createNotebook({ name: trimmed })
      setName('')
      setCreating(false)
      load()
      router.push(scopedUrl(notebookRoute(notebook.id)))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="dt-note-tree-favorites" aria-label={t('Favorites')}>
      <h2 className="dt-note-tree-group">
        <Bookmark size={12} aria-hidden />
        <Link href={scopedUrl('/notebooks')} data-note-source="">
          {t('Favorites')}
        </Link>
        <button
          type="button"
          className="dt-note-tree-group-action"
          aria-expanded={creating}
          onClick={() => setCreating(value => !value)}
        >
          <Plus size={13} />
          {t('New')}
        </button>
      </h2>
      {creating && (
        <input
          autoFocus
          className="dt-note-tree-fav-input"
          value={name}
          disabled={busy}
          aria-label={t('Notebook name')}
          placeholder={t('Notebook name')}
          onChange={event => setName(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') void create()
            if (event.key === 'Escape') setCreating(false)
          }}
        />
      )}
      {error && (
        <p role="alert" className="dt-note-tree-none">
          {error}
        </p>
      )}
      {notebooks?.map(notebook => (
        <Link
          key={notebook.id}
          href={scopedUrl(notebookRoute(notebook.id))}
          data-note-source=""
          className="dt-note-tree-fav"
        >
          <Folder size={15} strokeWidth={1.6} aria-hidden />
          <span className="truncate">{notebook.name}</span>
          <span className="dt-note-tree-fav-count">
            {t('{{n}} records', { n: notebook.record_count ?? 0 })}
          </span>
        </Link>
      ))}
      {notebooks && !notebooks.length && !creating && (
        <p className="dt-note-tree-none">{t('No notebooks yet.')}</p>
      )}
    </section>
  )
}
