import {
  BOOKS_HOME,
  LEARNING_HUB,
  PRACTICE_HOME,
  READING_HOME,
  WATCHING_HOME,
} from '@/lib/learning-routes'
import {
  BookMarked,
  BookOpen,
  Bot,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  HeartHandshake,
  House,
  LayoutGrid,
  Library,
  ListTodo,
  MessagesSquare,
  PenLine,
  Settings,
  Store,
  type LucideIcon,
} from 'lucide-react'

import type { Capability } from '@/lib/capability-routes'

export interface NavEntry {
  href: string
  label: string
  icon: LucideIcon
  tooltipKey?: string
  defaultCollapsed?: boolean
  /** Model capability this feature needs; locked when the user lacks it. */
  requires?: Capability
}

/**
 * The workspace features, in the order they ship in.
 *
 * This is the *default* arrangement, not the rendered one — a learner can
 * reorder these and fold the ones they don't use into "More"
 * (``lib/sidebar-layout.ts``). Adding an entry here places it for everyone,
 * including people who have already arranged their sidebar: it arrives next to
 * the neighbour it follows below rather than at the bottom of their list.
 */
export const PRIMARY_NAV: NavEntry[] = [
  // Spec 2026-11-03 batch 1 §2: what came from one's courses, what is new in the market, what is one's own.
  { href: '/start', label: 'Home', icon: House, tooltipKey: 'Home page tooltip' },
  // Platform batch 1 §5.1: the learning market, for everyone.
  { href: '/market', label: 'Learning market', icon: Store, tooltipKey: 'Learning market tooltip' },
  {
    href: '/chat',
    label: 'Chat',
    icon: MessagesSquare,
    tooltipKey: 'Home tooltip',
    requires: 'llm',
  },
  {
    href: '/partners',
    label: 'Partners',
    icon: HeartHandshake,
    tooltipKey: 'Partners tooltip',
    requires: 'llm',
  },
  {
    href: LEARNING_HUB,
    label: 'Personalized Learning',
    icon: GraduationCap,
    tooltipKey: 'One tutor, your own way to learn.',
  },
  { href: '/space', label: 'Learning Space', icon: LayoutGrid, tooltipKey: 'Space tooltip' },
  // Spec 2026-11-05: every learner writes practice sets and answers the ones
  // they joined from the market.
  {
    href: '/practice-sets',
    label: 'Practice sets',
    icon: ClipboardList,
    tooltipKey: 'Practice sets tooltip',
  },
  // Spec 2026-11-06 §1: the courses one joined and made (the route keeps its old name).
  { href: '/tasks', label: 'My courses', icon: ClipboardCheck, tooltipKey: 'Courses tooltip' },
  // Spec 2026-11-03 batch 2 §7: openings and deadlines by month.
  {
    href: '/kanban',
    label: 'Task Board',
    icon: ListTodo,
    tooltipKey: 'kanban.intro',
  },
  {
    href: '/calendar',
    label: 'Calendar',
    icon: CalendarDays,
  },
  {
    href: '/co-writer',
    label: 'Notes',
    icon: PenLine,
    defaultCollapsed: true,
  },
  {
    href: '/agents',
    label: 'My Agents',
    icon: Bot,
    tooltipKey: 'Agents tooltip',
    defaultCollapsed: true,
  },
]

export const SECONDARY_NAV: NavEntry[] = [{ href: '/settings', label: 'Settings', icon: Settings }]

export const DEFAULT_COLLAPSED_NAV = PRIMARY_NAV.filter(entry => entry.defaultCollapsed).map(
  entry => entry.href
)

export const PRIMARY_NAV_HREFS = PRIMARY_NAV.map(entry => entry.href)

export const NAV_BY_HREF = new Map(
  [...PRIMARY_NAV, ...SECONDARY_NAV].map(entry => [entry.href, entry])
)

export function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

/* ────────────────────────────────────────────────────────────────────────
   Top navigation (2026-12 redesign). Desktop shows a fixed bar: six primary
   destinations and a "More" menu for the rest. It is not user-arrangeable.
   The mobile drawer keeps the sidebar list above.
   ──────────────────────────────────────────────────────────────────────── */

export interface TopNavEntry {
  href: string
  label: string
  icon: LucideIcon
  requires?: Capability
  /** Extra route prefixes that count as this entry. */
  also?: string[]
  /** Route prefixes that belong to another entry even though they match. */
  except?: string[]
}

export const TOP_NAV: TopNavEntry[] = [
  { href: '/start', label: 'Home', icon: House },
  { href: '/chat', label: 'Chat', icon: MessagesSquare, requires: 'llm' },
  {
    href: LEARNING_HUB,
    label: 'Learning',
    icon: GraduationCap,
    also: ['/courses'],
    except: [READING_HOME, WATCHING_HOME, PRACTICE_HOME, BOOKS_HOME],
  },
  { href: READING_HOME, label: 'Reading', icon: BookOpen, also: [WATCHING_HOME] },
  { href: PRACTICE_HOME, label: 'Practice', icon: ClipboardCheck },
  { href: '/market', label: 'Learning market', icon: Store },
]

export const MORE_NAV: TopNavEntry[] = [
  { href: '/partners', label: 'Partners', icon: HeartHandshake, requires: 'llm' },
  { href: '/co-writer', label: 'Note', icon: PenLine, also: ['/notebooks'] },
  { href: '/knowledge-bases', label: 'Knowledge Bases', icon: Library },
  { href: BOOKS_HOME, label: 'Books', icon: BookMarked },
  { href: '/tasks', label: 'My courses', icon: ClipboardCheck },
  { href: '/practice-sets', label: 'Practice sets', icon: ClipboardList },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/kanban', label: 'Task Board', icon: ListTodo },
  { href: '/space', label: 'Learning Space', icon: LayoutGrid, also: ['/memory'] },
  { href: '/agents', label: 'My Agents', icon: Bot },
]

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

export function isTopNavActive(pathname: string, entry: TopNavEntry) {
  if (entry.except?.some(prefix => matchesPrefix(pathname, prefix))) return false
  if (entry.href === '/start' && pathname === '/') return true
  return [entry.href, ...(entry.also ?? [])].some(prefix => matchesPrefix(pathname, prefix))
}
