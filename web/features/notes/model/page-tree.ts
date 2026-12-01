import type { NoteSummary } from '@/lib/notes-api'

export function pageDescendants(pages: NoteSummary[], id: string): Set<string> {
  const result = new Set([id])
  const queue = [id]
  for (let i = 0; i < queue.length; i++) {
    for (const page of pages) {
      if (page.parent_id === queue[i] && !result.has(page.id)) {
        result.add(page.id)
        queue.push(page.id)
      }
    }
  }
  return result
}

/**
 * The pages a title search keeps in the tree: every page whose title
 * contains the query (case-insensitive), and the pages above it so it can
 * still be reached through its parents.
 */
export function filterPageTree(
  pages: Pick<NoteSummary, 'id' | 'title' | 'parent_id'>[],
  query: string
): Set<string> {
  const needle = query.trim().toLocaleLowerCase()
  const byId = new Map(pages.map(page => [page.id, page]))
  const shown = new Set<string>()
  if (!needle) {
    for (const page of pages) shown.add(page.id)
    return shown
  }
  for (const page of pages) {
    if (!(page.title || '').toLocaleLowerCase().includes(needle)) continue
    for (
      let current: typeof page | undefined = page, guard = 0;
      current && !shown.has(current.id) && guard < 64;
      current = current.parent_id ? byId.get(current.parent_id) : undefined, guard++
    )
      shown.add(current.id)
  }
  return shown
}
