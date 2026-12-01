'use client'

import Link from 'next/link'
import { CalendarDays, SquareKanban } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SEGMENT_TRACK_CLASS, segmentTabClass } from '@/components/layout/FeaturePage'

/** Calendar ↔ task board: two views of the same plan, one segmented switch. */
export default function CalendarBoardSwitch({ current }: { current: 'calendar' | 'kanban' }) {
  const { t } = useTranslation()
  const items = [
    { key: 'calendar', href: '/calendar', label: t('Calendar'), icon: CalendarDays },
    { key: 'kanban', href: '/kanban', label: t('Task Board'), icon: SquareKanban },
  ] as const
  return (
    <nav aria-label={`${t('Calendar')} / ${t('Task Board')}`} className={SEGMENT_TRACK_CLASS}>
      {items.map(({ key, href, label, icon: Icon }) => (
        <Link
          key={key}
          href={href}
          prefetch={false}
          aria-current={current === key ? 'page' : undefined}
          className={`${segmentTabClass(current === key)} inline-flex items-center gap-1.5`}
        >
          <Icon aria-hidden size={14} strokeWidth={1.8} />
          {label}
        </Link>
      ))}
    </nav>
  )
}
