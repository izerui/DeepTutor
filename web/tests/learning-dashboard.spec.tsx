import React from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { LearningDashboard } from '@/components/learning/LearningDashboard'

const mock = vi.hoisted(() => ({
  books: vi.fn(),
  topics: vi.fn(),
  reading: vi.fn(),
  sessions: vi.fn(),
  practice: vi.fn(),
}))
vi.mock('next/navigation', async importOriginal => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  // Subject cards take their recommended next step through the router.
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/learning',
}))
vi.mock('@/lib/practice-api', () => ({ getPracticeSummary: mock.practice }))
vi.mock('@/lib/courses-api', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/courses-api')>()),
  listCourses: vi.fn(() => Promise.resolve([
    { id: 'c1', name: 'Calculus', description: '', color: '#C65D2E', status: 'active', resources: [] },
  ])),
  createCourse: vi.fn(),
}))
vi.mock('@/lib/session-api', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/session-api')>()),
  listAllSessions: vi.fn(() => Promise.resolve([])),
}))
vi.mock('@/lib/book-api', () => ({ bookApi: { list: mock.books } }))
vi.mock('@/lib/learning-api', () => ({ fetchMasteryTopics: mock.topics }))
vi.mock('@/lib/reading-workspace-api', () => ({ listReadingWorkspaces: mock.reading }))
vi.mock('@/lib/api', () => ({
  apiUrl: (url: string) => url,
  apiFetch: vi.fn(async () => {
    const failed: string[] = []
    const fallback = (kind: string) => { failed.push(kind); return [] }
    const [books, mastery, reading, watching] = await Promise.all([
      mock.books().then((result: { books: unknown[] }) => result.books).catch(() => fallback('books')),
      mock.topics().catch(() => fallback('mastery')),
      mock.reading().catch(() => fallback('reading')),
      mock.sessions().catch(() => fallback('watching')),
    ])
    return { ok: true, json: async () => ({ sources: { books, mastery, reading, watching }, failed }) }
  }),
}))
vi.mock('@/lib/tasks-api', () => ({ getHome: vi.fn(() => Promise.resolve({ joined: [] })) }))
vi.mock('@/lib/workbench-api', () => ({ getWorkbench: vi.fn(() => Promise.resolve({ role: 'learner', sent: [] })) }))
vi.mock('@/components/catalog/MyListings', () => ({ MyListings: () => null }))
vi.mock('@/hooks/useChatWorkspaces', () => ({ useChatWorkspaces: () => ({
  workspaces: [{ workspace_id: 'ws_a', display_name: 'Physics', kind: 'workspace', status: 'ready' }], error: ''
}) }))
/**
 * The card-to-panel morph is framer-motion's to render, and its exit animation
 * never settles under jsdom — the panel would stay mounted for good. What a
 * test can hold is the behaviour around the morph, so motion elements stand in
 * as plain ones here and `AnimatePresence` mounts and unmounts at once.
 */
vi.mock('framer-motion', async () => {
  const { createElement } = await import('react')
  const strip = (props: Record<string, unknown>) => {
    const plain: Record<string, unknown> = {}
    const motionOnly = new Set([
      'layoutId',
      'layout',
      'initial',
      'animate',
      'exit',
      'transition',
      'variants',
      'whileHover',
      'whileTap',
      'layoutRoot',
    ])
    for (const [name, value] of Object.entries(props))
      if (!motionOnly.has(name)) plain[name] = value
    return plain
  }
  const cache: Record<string, unknown> = {}
  // Both names, one proxy: the app renders inside a strict `LazyMotion`, so its
  // components import `m` rather than `motion` (#1549). A mock that exports only
  // `motion` fails the import itself, which is a mock gap, not a real crash.
  const motion = new Proxy(cache, {
    get: (store, tag: string) =>
      (store[tag] ??= (props: Record<string, unknown>) => createElement(tag, strip(props))),
  })
  return {
    motion,
    m: motion,
    AnimatePresence: ({ children }: { children?: unknown }) => children,
    useReducedMotion: () => false,
  }
})
const t = (key: string, values?: Record<string, unknown>) =>
  (({ Home: '主页', Settings: '设置', Memory: '记忆' }) as Record<string, string>)[key] ||
  key.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(values?.[name] ?? ''))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t, i18n: { language: 'en' } }) }))

beforeEach(() => {
  vi.clearAllMocks()
  mock.practice.mockResolvedValue({ total: 0, mistakes: 0, due: 0, overdue: 0 })
  mock.books.mockResolvedValue({
    books: [{ id: 'b', title: 'Home', updated_at: 10, status: 'ready', metadata: {} }],
  })
  mock.topics.mockResolvedValue([])
  mock.reading.mockResolvedValue([])
  mock.sessions.mockResolvedValue([
    {
      session_id: 'v',
      title: 'Memory',
      updated_at: 20,
      preferences: { workspace_mode: 'immersive_watching' },
    },
  ])
})

const row = (name: string | RegExp) => screen.findByRole('row', { name })
const rows = () => screen.getAllByTestId('learning-row').map(item => item.textContent ?? '')

it('a failed source preserves other activities and user titles are never translated', async () => {
  mock.reading.mockRejectedValue(new Error('offline'))
  render(<LearningDashboard />)
  fireEvent.click(await row(/Home/))
  // The chosen row's detail holds the one button back into it.
  const detail = screen.getByTestId('learning-detail')
  expect(within(detail).getByRole('link', { name: 'Continue learning' })).toHaveAttribute('href', '/learning/books/b?dt_workspace=')
  fireEvent.click(await row(/Memory/))
  expect(within(screen.getByTestId('learning-detail')).getByRole('link', { name: 'Continue learning' })).toHaveAttribute(
    'href',
    '/learning/watching/v?dt_workspace='
  )
  expect(screen.queryByText('主页')).toBeNull()
  expect(screen.getByRole('alert')).toBeInTheDocument()
  mock.reading.mockResolvedValue([])
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
})

it('a failed refresh keeps already loaded work visible', async () => {
  render(<LearningDashboard />)
  await row(/Home/)
  mock.books.mockRejectedValue(new Error('offline'))
  await act(async () => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(await row(/Home/)).toBeInTheDocument()
})

it('sums up what is in progress and what is due, without a to-do list of its own', async () => {
  mock.practice.mockResolvedValue({ total: 5, mistakes: 4, open_mistakes: 2, due: 3, overdue: 1 })
  render(<LearningDashboard />)
  await row(/Home/)
  const header = screen.getByRole('heading', { level: 1 }).closest('header')!
  await waitFor(() => expect(header).toHaveTextContent('In progress 2'))
  expect(header).toHaveTextContent('Due today 3')
  expect(header).toHaveTextContent('Not right yet 2')
  expect(mock.practice).toHaveBeenCalledWith('', '*')
})

it('resolved historical mistakes are not counted', async () => {
  mock.practice.mockResolvedValue({ total: 1, mistakes: 1, open_mistakes: 0, due: 0, overdue: 0 })
  render(<LearningDashboard />)
  await row(/Home/)
  expect(screen.queryByText(/Not right yet/)).toBeNull()
})

it('a practice summary failure leaves the rest of the page alone', async () => {
  mock.practice.mockRejectedValue(new Error('offline'))
  render(<LearningDashboard />)
  expect(await row(/Home/)).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('says how to begin when nothing is in progress', async () => {
  mock.books.mockResolvedValue({ books: [] })
  mock.sessions.mockResolvedValue([])
  render(<LearningDashboard />)
  const empty = (await screen.findByText('Nothing in progress yet')).parentElement!
  expect(within(empty).getByRole('link', { name: 'Start something new' })).toHaveAttribute('href', '/start')
})

// docs/design/prototype/learning.html: one table grouped by subject, the
// chosen row's detail beside it, ↑ ↓ to move.
it('groups by subject, lists what was joined once, and moves with the arrow keys', async () => {
  const courses = await import('@/lib/courses-api')
  vi.mocked(courses.listCourses).mockResolvedValue([
    { id: 'c1', name: 'Calculus', status: 'active', resources: [{ kind: 'book', ref_id: 'b' }] },
  ] as never)
  const tasks = await import('@/lib/tasks-api')
  vi.mocked(tasks.getHome).mockResolvedValue({
    joined: [
      { kind: 'course', id: 'crs_9', title: 'Mechanics', joined_at: 1, study: { kind: 'course', id: 'crs_9' } },
      { kind: 'book', id: 'b', title: 'Home', joined_at: 1, study: { kind: 'book', id: 'b' } },
    ],
  } as never)
  render(<LearningDashboard />)
  await row(/Mechanics/)
  await screen.findByRole('link', { name: 'Calculus' })
  expect(rows()).toHaveLength(3)
  expect(rows()[0]).toContain('Home')
  const home = await row(/Home/)
  fireEvent.click(home)
  expect(home).toHaveAttribute('aria-selected', 'true')
  fireEvent.keyDown(home, { key: 'ArrowDown' })
  expect(await row(/Memory/)).toHaveAttribute('aria-selected', 'true')
  expect(within(screen.getByTestId('learning-detail')).getByRole('heading', { level: 2 })).toHaveTextContent('Memory')
})
