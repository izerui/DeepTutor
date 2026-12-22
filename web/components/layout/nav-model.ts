import {
  BookMarked,
  BookText,
  Bot,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileBarChart,
  GraduationCap,
  HeartHandshake,
  House,
  LayoutGrid,
  Library,
  ListTodo,
  MessagesSquare,
  PenLine,
  Route,
  Settings,
  Shield,
  UserRound,
  Store,
  type LucideIcon,
} from 'lucide-react'

import type { Capability } from '@/lib/capability-routes'
import {
  BOOKS_HOME,
  LEARNING_HUB,
  MASTERY_HOME,
  PRACTICE_HOME,
  READING_HOME,
  WATCHING_HOME,
} from '@/lib/learning-routes'

/**
 * The one map of where things live (docs/design/spec/navigation-and-layout.md).
 *
 * Every rendered navigation surface — the rail and its children, the header's
 * location, the phone tab bar and the command palette — reads from here,
 * so an entry is declared once and cannot drift between them. A destination
 * owns the route prefixes listed in `routes`; the longest matching prefix wins,
 * which is how /learning/books belongs to Books while /learning itself is
 * "My learning".
 */
export type DestinationKey =
  | 'desk'
  | 'learning'
  | 'market'
  | 'books'
  | 'mastery'
  | 'practice'
  | 'reading'
  | 'notes'
  | 'knowledge'
  | 'calendar'
  | 'settings'
  | 'admin'
  | 'chat'
  | 'partners'
  | 'courses'
  | 'subjects'
  | 'reports'
  | 'practiceSets'
  | 'questions'
  | 'kanban'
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
  /** Translation key for the phone tab bar, where a full label does not fit. */
  short?: string
  icon: LucideIcon
  /** Route prefixes this destination owns. */
  routes: readonly string[]
  /** The area a sibling page belongs to; drives the rail highlight and the location bar. */
  area?: DestinationKey
  requires?: Capability
  adminOnly?: boolean
}

const d = (entry: Destination) => entry

export const DESTINATIONS: Record<DestinationKey, Destination> = {
  desk: d({ key: 'desk', href: '/start', label: 'Study desk', short: 'Desk tab', hint: 'Pick up where you left off, or start something new', icon: House, routes: ['/start'] }),
  learning: d({ key: 'learning', href: LEARNING_HUB, label: 'My learning', short: 'Learning tab', hint: 'Everything you are learning and how far you are', icon: GraduationCap, routes: [LEARNING_HUB], requires: 'llm' }),
  market: d({ key: 'market', href: '/market', label: 'Learning market', short: 'Market tab', hint: 'Find courses, paths, books and practice sets', icon: Store, routes: ['/market'] }),
  books: d({ key: 'books', href: BOOKS_HOME, label: 'Books', hint: 'Read a book written for you, chapter by chapter', icon: BookMarked, routes: [BOOKS_HOME], requires: 'llm' }),
  mastery: d({ key: 'mastery', href: MASTERY_HOME, label: 'Mastery Path', hint: 'Work through a map of knowledge points', icon: Route, routes: [MASTERY_HOME], requires: 'llm' }),
  practice: d({ key: 'practice', href: PRACTICE_HOME, label: 'Practice', hint: 'Daily reviews, mistakes and your question bank', icon: ClipboardCheck, routes: [PRACTICE_HOME], requires: 'llm' }),
  reading: d({ key: 'reading', href: READING_HOME, label: 'Immersive Reading', hint: 'Read your own material with the tutor beside you', icon: BookText, routes: [READING_HOME, WATCHING_HOME], requires: 'llm' }),
  notes: d({ key: 'notes', href: '/co-writer', label: 'Notes area', hint: 'Write and organise your notes', icon: PenLine, routes: ['/co-writer', '/notebooks'] }),
  knowledge: d({ key: 'knowledge', href: '/knowledge-bases', label: 'Knowledge Bases', hint: 'Material the tutor can cite from', icon: Library, routes: ['/knowledge-bases'] }),
  calendar: d({ key: 'calendar', href: '/calendar', label: 'Calendar', hint: 'What is due and when', icon: CalendarDays, routes: ['/calendar'] }),
  settings: d({ key: 'settings', href: '/settings', label: 'Settings', hint: 'Models, tools and preferences', icon: Settings, routes: ['/settings'] }),
  admin: d({ key: 'admin', href: '/admin/users', label: 'Admin', hint: 'Review, catalog, accounts and quotas', icon: Shield, routes: ['/admin'], adminOnly: true }),
  chat: d({ key: 'chat', href: '/chat', label: 'Ask the tutor', short: 'Ask tab', hint: 'Ask anything, with your material at hand', icon: MessagesSquare, routes: ['/chat', '/session-handoff', '/whisper'], requires: 'llm' }),
  partners: d({ key: 'partners', href: '/partners', label: 'Partners', hint: 'Study companions you can talk to', icon: HeartHandshake, routes: ['/partners'], area: 'chat', requires: 'llm' }),
  courses: d({ key: 'courses', href: '/tasks', label: 'My courses', hint: 'Courses you joined or made', icon: ClipboardList, routes: ['/tasks'], area: 'learning' }),
  subjects: d({ key: 'subjects', href: '/courses', label: 'My subjects', hint: 'Your subjects and their material', icon: LayoutGrid, routes: ['/courses'], area: 'learning' }),
  reports: d({ key: 'reports', href: '/reports', label: 'Learning reports', hint: 'Read-only progress on what you made', icon: FileBarChart, routes: ['/reports'], area: 'learning' }),
  practiceSets: d({ key: 'practiceSets', href: '/practice-sets', label: 'Practice sets', hint: 'Whole sets to answer or write', icon: ClipboardList, routes: ['/practice-sets'], area: 'practice' }),
  questions: d({ key: 'questions', href: '/space/questions', label: 'Question bank', hint: 'Every question you have answered', icon: ClipboardCheck, routes: ['/space/questions'], area: 'practice' }),
  kanban: d({ key: 'kanban', href: '/kanban', label: 'Task Board', hint: 'Openings and deadlines by month', icon: ListTodo, routes: ['/kanban'], area: 'calendar' }),
  space: d({ key: 'space', href: '/space', label: 'Learning Space', hint: 'Your learning record, memory and tools', icon: LayoutGrid, routes: ['/space', '/memory'] }),
  agents: d({ key: 'agents', href: '/agents', label: 'My Agents', hint: 'Outside agents you have connected', icon: Bot, routes: ['/agents'], area: 'space' }),
  profile: d({ key: 'profile', href: '/profile', label: 'My profile', hint: 'Your name, avatar and password', icon: UserRound, routes: ['/profile'] }),
}

/** The rail, in order. One entry per destination; nothing appears twice. */
export const RAIL_GROUPS: readonly { id: string; label?: string; items: readonly DestinationKey[] }[] = [
  { id: 'main', items: ['desk', 'learning', 'market'] },
  { id: 'ways', label: 'Ways to learn', items: ['books', 'mastery', 'practice', 'reading'] },
  { id: 'materials', label: 'My materials', items: ['notes', 'knowledge'] },
]
export const RAIL_FOOT: readonly DestinationKey[] = ['calendar', 'settings', 'admin']

/** The ways to learn, shown on the desk's first screen as well (they are the rail's middle group). */
export const STUDY_WAYS = RAIL_GROUPS[1].items

/** Phone tab bar; the last slot opens the rail itself. */
export const MOBILE_TABS: readonly DestinationKey[] = ['desk', 'learning', 'chat', 'market']

/** Pages that open under their area in the left rail (decision 2026-12-22,
 * prototype option C): the area's own page shows as "Overview" first. The
 * header names only where you are; it no longer lists siblings beside it.
 * Twin pages with their own switch beside the title (calendar ↔ task board)
 * stay out. Partners is reached from chat, agents from the account menu. */
export const RAIL_CHILDREN: Partial<Record<DestinationKey, readonly DestinationKey[]>> = {
  learning: ['courses', 'subjects', 'reports'],
}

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

/** The rail or tab entry to highlight: a sibling page lights up its area. */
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
  /^\/notebooks\/[^/]+/,
  /^\/partners\/(?!new|groups\/new)[^/]+/,
  /^\/whisper/,
]

export function isWorkspacePath(pathname: string): boolean {
  return WORKSPACE_PATTERNS.some(pattern => pattern.test(pathname))
}
