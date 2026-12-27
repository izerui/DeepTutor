import {
  BookOpen,
  Bot,
  CalendarDays,
  Compass,
  FileBarChart,
  House,
  LayoutGrid,
  Library,
  MessageCircle,
  NotebookText,
  PenLine,
  Settings,
  Shield,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

import type { Capability } from '@/lib/capability-routes'
import {
  BOOKS_HOME,
  LEARNING_HUB,
  MASTERY_HOME,
  PRACTICE_HOME,
  READING_HOME,
  READING_MATERIALS,
  WATCHING_HOME,
} from '@/lib/learning-routes'

/**
 * The one map of where things live (docs/design/spec/information-architecture.md).
 *
 * Every rendered navigation surface — the rail, the header's location, an
 * area's tabs, the phone tab bar and the command palette — reads from here,
 * so an entry is declared once and cannot drift between them. A destination
 * owns the route prefixes listed in `routes`; the longest matching prefix wins,
 * which is how /learning/books belongs to Books while /learning itself is
 * "My learning".
 */
export type DestinationKey =
  | 'desk'
  | 'learning'
  | 'practice'
  | 'chat'
  | 'library'
  | 'market'
  | 'calendar'
  | 'mine'
  | 'admin'
  | 'settings'
  | 'courses'
  | 'mastery'
  | 'books'
  | 'subjects'
  | 'practiceSets'
  | 'questions'
  | 'partners'
  | 'reading'
  | 'notebooks'
  | 'notes'
  | 'knowledge'
  | 'kanban'
  | 'reports'
  | 'space'
  | 'agents'
  | 'profile'

export interface Destination {
  key: DestinationKey
  href: string
  /** Translation key. */
  label: string
  /** Translation key: what it is for, shown in search and on hover. */
  hint: string
  /** Translation key for its tab inside the area, when shorter than the label. */
  tab?: string
  icon: LucideIcon
  /** Route prefixes this destination owns. */
  routes: readonly string[]
  /** Other addresses of the same first-level page: a list opened on one of its items. */
  also?: RegExp
  /** The area this page belongs to; drives the rail highlight and the location bar. */
  area?: DestinationKey
  requires?: Capability
  adminOnly?: boolean
}

const d = (entry: Destination) => entry

export const DESTINATIONS: Record<DestinationKey, Destination> = {
  desk: d({ key: 'desk', href: '/start', label: 'Today', hint: 'Pick up where you left off, or start something new', icon: House, routes: ['/start'] }),
  learning: d({ key: 'learning', href: LEARNING_HUB, label: 'My learning', hint: 'Everything you are learning and how far you are', tab: 'All', icon: BookOpen, routes: [LEARNING_HUB], requires: 'llm' }),
  practice: d({ key: 'practice', href: PRACTICE_HOME, label: 'Mistake book', hint: 'Daily reviews, mistakes and your question bank', icon: NotebookText, routes: [PRACTICE_HOME], requires: 'llm' }),
  chat: d({ key: 'chat', href: '/chat', label: 'Ask the tutor', hint: 'Ask anything, with your material at hand', icon: MessageCircle, routes: ['/chat', '/session-handoff', '/whisper'], requires: 'llm' }),
  library: d({ key: 'library', href: READING_MATERIALS, label: 'Library', hint: 'Your reading material, notebooks, writing and knowledge bases', icon: Library, routes: [] }),
  market: d({ key: 'market', href: '/market', label: 'Learning market', hint: 'Find courses, paths, books and practice sets', icon: Compass, routes: ['/market'] }),
  calendar: d({ key: 'calendar', href: '/calendar', label: 'Calendar', hint: 'What is due and when', icon: CalendarDays, routes: ['/calendar'] }),
  mine: d({ key: 'mine', href: '/mine', label: 'What I made', hint: 'Courses and paths you made, their listing and who is learning them', tab: 'Content', icon: PenLine, routes: ['/mine'] }),
  admin: d({ key: 'admin', href: '/admin/users', label: 'Platform admin', hint: 'Review, catalog, accounts and quotas', icon: Shield, routes: ['/admin'], adminOnly: true }),
  settings: d({ key: 'settings', href: '/settings', label: 'Settings', hint: 'Models, tools and preferences', icon: Settings, routes: ['/settings'] }),
  // Inside "My learning"
  courses: d({ key: 'courses', href: '/tasks', label: 'My courses', hint: 'Courses you joined', tab: 'Courses', icon: BookOpen, routes: ['/tasks'], area: 'learning' }),
  mastery: d({ key: 'mastery', href: MASTERY_HOME, label: 'Mastery Path', hint: 'Work through a map of knowledge points', icon: BookOpen, routes: [MASTERY_HOME], area: 'learning', requires: 'llm' }),
  books: d({ key: 'books', href: BOOKS_HOME, label: 'Books', hint: 'Read a book written for you, chapter by chapter', icon: BookOpen, routes: [BOOKS_HOME], area: 'learning', requires: 'llm' }),
  subjects: d({ key: 'subjects', href: '/courses', label: 'My subjects', hint: 'Your subjects and their material', tab: 'By subject', icon: BookOpen, routes: ['/courses'], area: 'learning' }),
  // Inside "Mistake book"
  practiceSets: d({ key: 'practiceSets', href: '/practice-sets', label: 'Practice sets', hint: 'Whole sets to answer or write', icon: NotebookText, routes: ['/practice-sets'], area: 'practice' }),
  questions: d({ key: 'questions', href: '/space/questions', label: 'Question bank', hint: 'Every question you have answered', icon: NotebookText, routes: ['/space/questions'], area: 'practice' }),
  // Inside "Ask the tutor"
  partners: d({ key: 'partners', href: '/partners', label: 'Partners', hint: 'Study companions you can talk to', icon: MessageCircle, routes: ['/partners'], area: 'chat', requires: 'llm' }),
  // Inside "Library"
  reading: d({ key: 'reading', href: READING_MATERIALS, label: 'Reading material', hint: 'Read your own material with the tutor beside you', tab: 'Materials', icon: Library, routes: [READING_HOME, WATCHING_HOME], also: /^\/learning\/(watching|reading(\/folders\/[^/]+)?)$/, area: 'library', requires: 'llm' }),
  notebooks: d({ key: 'notebooks', href: '/notebooks', label: 'Notebooks', hint: 'What you collected while learning', icon: Library, routes: ['/notebooks'], also: /^\/notebooks\/[^/]+$/, area: 'library' }),
  notes: d({ key: 'notes', href: '/co-writer', label: 'Writing', hint: 'Write and organise your own pages', icon: Library, routes: ['/co-writer'], area: 'library' }),
  knowledge: d({ key: 'knowledge', href: '/knowledge-bases', label: 'Knowledge Bases', hint: 'Material the tutor can cite from', icon: Library, routes: ['/knowledge-bases'], area: 'library' }),
  // Inside "Calendar" and "What I made"
  kanban: d({ key: 'kanban', href: '/kanban', label: 'Task Board', hint: 'Openings and deadlines by month', icon: CalendarDays, routes: ['/kanban'], area: 'calendar' }),
  reports: d({ key: 'reports', href: '/reports', label: 'Learning reports', hint: 'Read-only progress on what you made', icon: FileBarChart, routes: ['/reports'], area: 'mine' }),
  // Reached from the account menu
  space: d({ key: 'space', href: '/space', label: 'Learning Space', hint: 'Your learning record, memory and tools', icon: LayoutGrid, routes: ['/space', '/memory'] }),
  agents: d({ key: 'agents', href: '/agents', label: 'My Agents', hint: 'Outside agents you have connected', icon: Bot, routes: ['/agents'], area: 'settings' }),
  profile: d({ key: 'profile', href: '/profile', label: 'My profile', hint: 'Your name, avatar and password', icon: UserRound, routes: ['/profile'] }),
}

/** The rail, in order. One entry per thing the learner came to do; nothing appears twice. */
export const RAIL_GROUPS: readonly { id: string; label: string; items: readonly DestinationKey[] }[] = [
  { id: 'study', label: 'Study', items: ['desk', 'learning', 'practice', 'chat', 'library'] },
  { id: 'discover', label: 'Discover', items: ['market'] },
  { id: 'schedule', label: 'Plan ahead', items: ['calendar'] },
  { id: 'author', label: 'Author', items: ['mine'] },
  { id: 'manage', label: 'Manage', items: ['admin'] },
]

/** The pages of one area, shown as tabs under its title. Everything else opens from them. */
export const AREA_TABS: Partial<Record<DestinationKey, readonly DestinationKey[]>> = {
  learning: ['learning', 'courses', 'mastery', 'books', 'subjects'],
  library: ['reading', 'notebooks', 'notes', 'knowledge'],
  mine: ['mine', 'reports'],
}

/** Ways to learn an account may hide (page customization): hidden ones leave the rail and the tabs. */
export const STUDY_WAYS: readonly DestinationKey[] = ['books', 'mastery', 'practice', 'reading']

/** Phone tab bar: the same five as the rail's first group. The header's menu opens the rail. */
export const MOBILE_TABS: readonly DestinationKey[] = RAIL_GROUPS[0].items

/** Account menu, below the profile: the personal places one rarely needs from the rail. */
export const ACCOUNT_LINKS: readonly DestinationKey[] = ['space', 'agents', 'settings']

const byLength = Object.values(DESTINATIONS)
  .flatMap(entry => entry.routes.map(route => ({ route, entry })))
  .sort((a, b) => b.route.length - a.route.length)

function owns(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`)
}

/** The destination a path belongs to (longest prefix), or null for pages outside the map. */
export function destinationFor(pathname: string): Destination | null {
  if (pathname === '/') return DESTINATIONS.desk
  return byLength.find(({ route }) => owns(pathname, route))?.entry ?? null
}

/** The rail group an area sits in, for the location bar. */
export function groupOf(key: DestinationKey): string | null {
  return RAIL_GROUPS.find(group => group.items.includes(key))?.label ?? null
}

/** The rail or tab entry to highlight: a page inside an area lights up the area. */
export function areaFor(pathname: string): Destination | null {
  const entry = destinationFor(pathname)
  return entry?.area ? DESTINATIONS[entry.area] : entry
}

/**
 * Level-three work (spec §2): one thing is being studied or written, so the
 * rail folds to icons and the phone tab bar steps aside. Paths below an
 * object's own page — a book's page, a path's session, an open reading
 * collection, a conversation, an open note.
 */
const WORKSPACE_PATTERNS: readonly RegExp[] = [
  /^\/chat\/[^/]+/,
  /^\/learning\/books\/[^/]+\/pages\//,
  /^\/learning\/mastery\/[^/]+\/sessions(\/|$)/,
  /^\/learning\/reading\/(?!materials|folders)[^/]+/,
  /^\/learning\/watching\/[^/]+/,
  /^\/co-writer\/[^/]+/,
  /^\/partners\/(?!new|groups\/new)[^/]+/,
  /^\/whisper/,
]

export function isWorkspacePath(pathname: string): boolean {
  return WORKSPACE_PATTERNS.some(pattern => pattern.test(pathname))
}
