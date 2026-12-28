'use client'

import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { AreaTabs, useAreaHome } from './AreaTabs'
import { PAGE_DESCRIPTION_CLASS, PAGE_SECTION_TITLE_CLASS, PAGE_TITLE_CLASS } from './page-classes'
import { DESTINATIONS } from './nav-model'
import { PageTitle } from './PageTitle'

/** Title row of a page. The first-level pages of one area ("My learning",
 * "Library", "What I made") all carry the area's name, with the pages as tabs
 * underneath, so moving between them reads as one place. Secondary sections
 * use level 2, so a page always has one main heading.
 */
export function PageHeader({
  title,
  description,
  action,
  meta,
  level = 1,
  titleId,
  headingTour,
}: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  meta?: ReactNode
  level?: 1 | 2
  titleId?: string
  headingTour?: string
}) {
  const { t } = useTranslation()
  const home = useAreaHome()
  const area = level === 1 ? home : null
  return (
    <div className={area ? 'dt-area-head mb-4' : 'mb-5'}>
      <header data-page-header className="dt-page-header flex min-w-0 flex-col gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            {level === 1 ? (
              <PageTitle silent={Boolean(area)} id={titleId} data-tour={headingTour} className={PAGE_TITLE_CLASS}>
                {area ? t(DESTINATIONS[area].label) : title}
              </PageTitle>
            ) : (
              <h2 id={titleId} data-tour={headingTour} className={PAGE_SECTION_TITLE_CLASS}>{title}</h2>
            )}
            {meta}
          </div>
          {description && !area ? <p className={PAGE_DESCRIPTION_CLASS}>{description}</p> : null}
        </div>
        {action && <div data-page-actions className="flex max-w-full shrink-0 flex-wrap items-center gap-2 [&>div]:max-w-full [&>div]:flex-wrap">{action}</div>}
      </header>
      {area ? <AreaTabs area={area} /> : null}
    </div>
  )
}
