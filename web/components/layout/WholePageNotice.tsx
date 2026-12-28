"use client";

import type { ReactNode } from "react";

import { PAGE_TITLE_CLASS } from "./page-classes";
import { PageTitle } from "./PageTitle";

/** A page that is only a message: an address that leads nowhere, a page that broke. */
export function WholePageNotice({ icon, title, description, children }: { icon: ReactNode; title: ReactNode; description: ReactNode; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--background)] p-6">
      <section className="dt-panel w-full max-w-[460px] px-6 py-10 text-center">
        <span aria-hidden="true" className="mx-auto grid size-11 place-items-center rounded-md bg-[var(--muted)] text-[var(--muted-foreground)]">{icon}</span>
        <PageTitle className={`${PAGE_TITLE_CLASS} mt-4`}>{title}</PageTitle>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--muted-foreground)]">{description}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
      </section>
    </main>
  );
}
