import type { ComponentPropsWithRef, ReactNode, Ref, UIEventHandler } from 'react'

/** Page frame (DESIGN.md「Layout」):
 * - Content is capped at 1520px, with 16px / 20px / 24px gutters.
 *   Tabbed lists stay left-aligned when the detail column comes and goes.
 *   Forms and prose keep their own reading width inside it.
 * - Title 24px (22px under 640px of content); one h1 per page. The pages of
 *   one area share its title and switch with tabs (AREA_TABS).
 * - Actions sit at the end of the title row and wrap below it when narrow.
 * - Readers, editors and chats keep their own pane toolbars.
 * Use FeaturePage once per scrolling page, or PageContainer inside an
 * existing scroller. Child components must not add another page gutter.
 */
export function PageContainer({
  children,
  className = '',
  spacing = 'page',
  ...props
}: ComponentPropsWithRef<'div'> & { spacing?: 'page' | 'toolbar' }) {
  return (
    <div
      {...props}
      data-page-container
      className={`dt-page-container mx-auto w-full min-w-0 max-w-[1568px] px-4 md:px-5 lg:px-6 ${spacing === 'page' ? 'pb-12 pt-4 md:pt-5' : 'py-3'} ${className}`}
    >
      {children}
    </div>
  )
}

export function FeaturePage({
  children,
  className = '',
  scrollRef,
  onScroll,
}: {
  children: ReactNode
  className?: string
  scrollRef?: Ref<HTMLElement>
  onScroll?: UIEventHandler<HTMLElement>
}) {
  return (
    <section
      ref={scrollRef}
      onScroll={onScroll}
      data-feature-page
      className={`h-full min-h-0 w-full min-w-0 overflow-y-auto bg-[var(--background)] text-[var(--foreground)] [scrollbar-gutter:stable] ${className}`}
    >
      <PageContainer>{children}</PageContainer>
    </section>
  )
}


export { PageHeader } from './PageHeader'
export { PAGE_DESCRIPTION_CLASS, PAGE_SECTION_TITLE_CLASS, PAGE_TITLE_CLASS } from './page-classes'

export function pageActionClass(variant: 'primary' | 'secondary' = 'primary') {
  return `dt-page-action dt-action inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2 text-[14px] font-medium leading-[18px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
    variant === 'primary'
      ? 'dt-page-primary bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]'
      : 'border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]'
  }`
}

/** Column limits describe the content, while one set of container breakpoints
 * controls every library. Works on divs and semantic lists alike.
 */
export function pageGridClass(columns: 2 | 3 | 4 | 5 | 'board' = 2) {
  return `dt-page-grid dt-page-grid-${columns}`
}

export const SEGMENT_TRACK_CLASS = 'dt-segment inline-flex max-w-full flex-wrap gap-0.5 rounded-sm bg-muted p-[3px]'

export function segmentTabClass(selected: boolean) {
  return `min-h-[30px] px-3 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
    selected
      ? 'bg-card text-foreground shadow-[var(--shadow-control)]'
      : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
  }`
}
