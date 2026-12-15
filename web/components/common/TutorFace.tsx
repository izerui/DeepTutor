/**
 * TutorFace — the round, two-eyed identity mark of the 2026-12 redesign.
 * A colour disc with a soft highlight and one of five eye shapes. Purely
 * decorative: always aria-hidden; put the meaning in adjacent text.
 */

export type TutorFaceKind =
  | "tutor"
  | "solve"
  | "guide"
  | "quiz"
  | "research"
  | "viz"
  | "reader"
  | "warm"
  | "mint"
  | "sage"
  | "sand"
  | "stone";

type Eyes = "pill" | "white" | "round" | "side" | "dot";

const FACES: Record<TutorFaceKind, { color: string; eyes: Eyes }> = {
  tutor: { color: "#1F1E1C", eyes: "white" },
  solve: { color: "#F2B49B", eyes: "pill" },
  guide: { color: "#C8C2E8", eyes: "round" },
  quiz: { color: "#CADBCF", eyes: "pill" },
  research: { color: "#B9D0E8", eyes: "dot" },
  viz: { color: "#E7D2AA", eyes: "side" },
  reader: { color: "#F4B3C3", eyes: "round" },
  warm: { color: "#F2B49B", eyes: "pill" },
  mint: { color: "#B8DCD6", eyes: "dot" },
  sage: { color: "#C9DDBD", eyes: "side" },
  sand: { color: "#E3C59D", eyes: "dot" },
  stone: { color: "#DAD3C4", eyes: "round" },
};

/** A face's colour, for surfaces that wear it (a book's cover). */
export function faceColor(kind: TutorFaceKind): string {
  return (FACES[kind] ?? FACES.tutor).color;
}

/** Ink on a face colour: the colours stay light in both themes, so the ink stays dark. */
export const FACE_INK = "#3C3A35";

/** Stable face for an arbitrary key (a subject id, a title…). */
export function faceForKey(key: string): TutorFaceKind {
  const pool: TutorFaceKind[] = ["warm", "mint", "sage", "sand", "guide", "research", "viz", "reader"];
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  return pool[hash % pool.length];
}

function EyesSvg({ eyes }: { eyes: Eyes }) {
  switch (eyes) {
    case "pill":
      return (
        <>
          <rect x="13.2" y="13.5" width="4.6" height="10" rx="2.3" fill="#1B1B1A" />
          <rect x="22.2" y="13.5" width="4.6" height="10" rx="2.3" fill="#1B1B1A" />
          <circle cx="15" cy="16" r="1" fill="#fff" />
          <circle cx="24" cy="16" r="1" fill="#fff" />
        </>
      );
    case "white":
      return (
        <>
          <rect x="13.2" y="13.5" width="4.4" height="10" rx="2.2" fill="#fff" />
          <rect x="22.4" y="13.5" width="4.4" height="10" rx="2.2" fill="#fff" />
        </>
      );
    case "round":
      return (
        <>
          <circle cx="15" cy="18" r="4.4" fill="#fff" />
          <circle cx="25" cy="18" r="4.4" fill="#fff" />
          <circle cx="16" cy="18.6" r="2.2" fill="#1B1B1A" />
          <circle cx="26" cy="18.6" r="2.2" fill="#1B1B1A" />
        </>
      );
    case "side":
      return (
        <>
          <ellipse cx="16" cy="19" rx="2" ry="3.4" fill="#1B1B1A" />
          <ellipse cx="24" cy="19" rx="2" ry="3.4" fill="#1B1B1A" />
          <circle cx="16.6" cy="17.6" r=".8" fill="#fff" />
          <circle cx="24.6" cy="17.6" r=".8" fill="#fff" />
        </>
      );
    default:
      return (
        <>
          <circle cx="15.5" cy="19" r="2.1" fill="#1B1B1A" />
          <circle cx="24.5" cy="19" r="2.1" fill="#1B1B1A" />
        </>
      );
  }
}

export function TutorFace({
  kind = "tutor",
  size = 32,
  className = "",
}: {
  kind?: TutorFaceKind;
  size?: number;
  className?: string;
}) {
  const face = FACES[kind] ?? FACES.tutor;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      <circle cx="20" cy="20" r="19.5" fill={face.color} />
      <circle cx="14" cy="11" r="9" fill="#fff" opacity=".16" />
      <circle cx="20" cy="20" r="19" fill="none" stroke="rgba(0,0,0,.08)" />
      <EyesSvg eyes={face.eyes} />
    </svg>
  );
}
