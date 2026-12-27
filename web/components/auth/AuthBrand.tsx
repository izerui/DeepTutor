"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import { assetPath } from "@/lib/workspace-scope";
import { DotField } from "./DotField";

const LIGHTS = [
  ["2%", "--chart-orange", "11s"],
  ["26%", "--chart-brick", "14s"],
  ["50%", "--chart-honey", "9s"],
  ["74%", "--chart-orange", "12s"],
] as const;

const STEPS = [
  ["Read and ask", "Lessons, courses and your own material: select whatever is unclear and ask."],
  ["Mistakes keep themselves", "Every wrong answer is kept with its reason, under its knowledge point."],
  ["Do them again when due", "A right answer comes back later, a wrong one tomorrow."],
] as const;

/**
 * The dark half of the sign-in page (docs/design/prototype/login.html): how
 * one learns here, in three steps. The slow lights and the title coming into
 * focus belong to this page only.
 */
export function AuthBrand() {
  const { t } = useTranslation();
  const lines = (t("Learn a little, understand a little.\nWhat you got wrong stays with you.") as string).split("\n");
  let index = 0;
  return (
    <section aria-label="DeepTutor" className="dt-auth-brand">
      {LIGHTS.map(([left, color, duration]) => (
        <i key={left} aria-hidden="true" className="dt-aurora" style={{ left, "--light": `var(${color})`, "--sway": duration } as CSSProperties} />
      ))}
      <DotField />
      <span className="flex items-center gap-2.5 text-[17px] font-bold tracking-[-0.015em]">
        <Image src={assetPath("/logo.png")} alt="" width={26} height={26} className="h-[26px] w-[26px]" priority />
        <span>Deep<span className="text-[var(--on-dark-accent)]">Tutor</span></span>
      </span>
      <div className="flex max-w-[460px] flex-1 flex-col justify-center max-[960px]:hidden">
        <p className="text-[32px] font-semibold leading-[1.35] tracking-[-0.01em]" aria-label={lines.join(" ")}>
          {lines.map((line) => (
            <span key={line} aria-hidden="true" className="block">
              {[...line].map((char) => (
                <span key={index} className="dt-blur-in" style={{ "--i": index++ } as CSSProperties}>{char}</span>
              ))}
            </span>
          ))}
        </p>
        <p className="mt-2.5 text-[15px] text-[var(--on-dark-muted)]">{t("The tutor knows how far you are and where you slip, and moves at your pace.")}</p>
        <ol className="mt-8 divide-y divide-[var(--line-dark)] overflow-hidden rounded-lg border border-[var(--line-dark)] bg-[var(--surface-dark-raised)]">
          {STEPS.map(([title, detail], step) => (
            <li key={title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 px-4 py-3.5">
              <span aria-hidden="true" style={{ "--step": step } as CSSProperties} className="dt-auth-step grid h-6 w-6 place-items-center rounded-full bg-[var(--line-dark)] text-[12px] font-semibold text-[var(--on-dark-accent)]">{step + 1}</span>
              <span>
                <b className="block text-[14px] font-medium">{t(title)}</b>
                <span className="text-[13px] text-[var(--on-dark-muted)]">{t(detail)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <p className="text-[12px] text-[var(--on-dark-muted)] max-[960px]:hidden">{t("DeepTutor · Learning platform")}</p>
    </section>
  );
}
