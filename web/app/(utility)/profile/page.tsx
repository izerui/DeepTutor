"use client";

import { FeaturePage, PAGE_TITLE_CLASS, PageHeader, pageActionClass } from '@/components/layout/FeaturePage'
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createElement } from "react";
import { ImageUp, KeyRound, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import { Skeleton } from "@/shared/ui/Skeleton";
import { useTranslation } from "react-i18next";
import { fetchAuthStatus, logout } from "@/lib/auth";
import { browserPath } from "@/lib/workspace-scope";
import {
  getProfile,
  removeAvatarImage,
  setAvatarMarker,
  uploadAvatarImage,
  type ProfileInfo,
} from "@/lib/profile-api";
import {
  AVATAR_COLOR_NAMES,
  AVATAR_COLORS,
  AVATAR_ICON_NAMES,
  AVATAR_ICONS,
  fallbackAvatarFor,
  UserAvatar,
} from "@/components/UserAvatar";
import { AVATAR_FACE_KINDS, parseAvatarMarker } from "@/lib/avatar";
import { TutorFace } from "@/components/common/TutorFace";
import { LearningProgressCard } from "@/components/profile/LearningProgressCard";
import { formatDate, type Language } from "@/lib/datetime";
import { accountRoleLabelKey } from "@/lib/account-role";
import { DeleteAccountCard } from "@/components/profile/DeleteAccountCard";
import { PasswordCard } from "@/components/profile/PasswordCard";
import { PageTitle } from '@/components/layout/PageTitle';

const AVATAR_OUTPUT_SIZE = 256;
// Decoding a huge photo just to throw away most pixels wastes memory; the
// server enforces its own 1 MB cap on the (much smaller) cropped result.
const MAX_SOURCE_BYTES = 20 * 1024 * 1024;

/** Center-crop to a square and downscale; canvas re-encode also strips EXIF. */
async function cropToSquareBlob(file: File): Promise<Blob> {
  let source: CanvasImageSource;
  let width: number;
  let height: number;
  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    source = bitmap;
    width = bitmap.width;
    height = bitmap.height;
  } catch {
    // Older Safari: fall back to decoding via an <img> element.
    const url = URL.createObjectURL(file);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not decode image"));
        el.src = url;
      });
      source = image;
      width = image.naturalWidth;
      height = image.naturalHeight;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  if (!width || !height) throw new Error("Could not decode image");

  const side = Math.min(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_OUTPUT_SIZE;
  canvas.height = AVATAR_OUTPUT_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not decode image");
  ctx.drawImage(
    source,
    (width - side) / 2,
    (height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_OUTPUT_SIZE,
    AVATAR_OUTPUT_SIZE,
  );
  // Release the decoder/GPU memory now instead of waiting for GC.
  if (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap) {
    source.close();
  }

  const toBlob = (type: string, quality?: number) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, quality),
    );
  // WebP keeps avatars tiny; browsers without a WebP encoder return null.
  const blob =
    (await toBlob("image/webp", 0.85)) ?? (await toBlob("image/png"));
  if (!blob) throw new Error("Could not encode image");
  return blob;
}

const DEFAULT_ICON_COLOR = "amber";

export default function ProfilePage() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [profile, setProfile] = useState<ProfileInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const status = await fetchAuthStatus();
      if (cancelled) return;
      if (!status?.enabled) {
        router.replace("/");
        return;
      }
      if (!status.authenticated) {
        router.replace("/login");
        return;
      }
      try {
        const info = await getProfile();
        if (!cancelled) setProfile(info);
      } catch {
        if (!cancelled) setError(t("Failed to load profile"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router, t]);

  const applyMarker = useCallback(async (marker: string) => {
    setBusy(true);
    setError(null);
    try {
      const saved = await setAvatarMarker(marker);
      setProfile((prev) => (prev ? { ...prev, avatar: saved } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const handleUpload = useCallback(
    async (file: File) => {
      setBusy(true);
      setError(null);
      try {
        if (file.size > MAX_SOURCE_BYTES) {
          throw new Error(t("Image is too large"));
        }
        const blob = await cropToSquareBlob(file);
        const marker = await uploadAvatarImage(blob);
        setProfile((prev) => (prev ? { ...prev, avatar: marker } : prev));
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [t],
  );

  const handleRemoveImage = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      await removeAvatarImage();
      setProfile((prev) => (prev ? { ...prev, avatar: "" } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await logout();
    window.location.replace(browserPath("/login"));
  }, []);

  const descriptor = parseAvatarMarker(profile?.avatar);
  const hasImage = descriptor.kind === "image";
  const selectedFace = descriptor.kind === "face" ? descriptor.face : null;
  const fallback = fallbackAvatarFor(profile?.username ?? "");
  // Nothing is highlighted until the learner picks: the default avatar is the
  // initial face, not the derived icon and colour.
  const selectedIcon = descriptor.kind === "icon" ? descriptor.icon : null;
  const selectedColor = descriptor.kind === "icon" ? descriptor.color : null;
  const isAdmin = profile?.role === "admin";
  const lang: Language = i18n.language?.startsWith("zh") ? "zh" : "en";
  const joinedDate = profile?.created_at ? new Date(profile.created_at) : null;
  const joined =
    joinedDate && !Number.isNaN(joinedDate.getTime())
      ? formatDate(joinedDate, lang)
      : null;

  return (
    <FeaturePage>
        {/* One header: the person is the title. It is reached from the
            account menu, so there is no back link; while loading, a skeleton
            of the same header holds its place. */}
        {!profile && !loading ? (
          <PageHeader title={t("My profile")} description={t("View your account and personalize your avatar")} />
        ) : null}

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-[color-mix(in_srgb,var(--destructive)_30%,transparent)] bg-[var(--card)] px-4 py-3 text-sm text-[var(--destructive)]">
            {error}
          </div>
        )}

        {loading ? (
          <div role="status" aria-label={t("Loading…")}>
            <div className="mb-6 flex items-center gap-5">
              <Skeleton className="size-20 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <Skeleton className="h-64 rounded-lg" />
              <Skeleton className="h-64 rounded-lg" />
            </div>
          </div>
        ) : !profile ? null : (
          <>
            {/* Identity header: the person is the page title. */}
            <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-5">
                <UserAvatar
                  username={profile.username}
                  userId={profile.id}
                  avatar={profile.avatar}
                  role={profile.role}
                  size={80}
                />
                <div className="min-w-0">
                  <PageTitle className={`${PAGE_TITLE_CLASS} truncate text-[28px] sm:text-[28px]`}>
                    {profile.username}
                  </PageTitle>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[14px] text-[var(--muted-foreground)]">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium ${
                        isAdmin
                          ? "bg-[var(--warning-surface)] text-[var(--warning-foreground)]"
                          : "bg-[var(--secondary)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      {isAdmin && <ShieldCheck size={12} strokeWidth={2} />}
                      {t(accountRoleLabelKey(profile.role))}
                    </span>
                    {joined && (
                      <span>
                        {t("Joined")}: {joined}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <Link href="/session-handoff" className={pageActionClass("secondary")}>
                <KeyRound size={14} />
                {t("Public device sign-in")}
              </Link>
            </header>

            <div className="grid items-start gap-4 lg:grid-cols-2">
            <div className="min-w-0 space-y-4">
            {/* Avatar card */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-6">
              <h2 className="text-[16px] font-semibold text-[var(--foreground)]">
                {t("Avatar")}
              </h2>
              <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                {t("Upload a picture, or pick an eye face or an icon")}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleUpload(file);
                  }}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className={pageActionClass("secondary")}
                >
                  <ImageUp size={14} />
                  {t("Upload image")}
                </button>
                {hasImage && (
                  <button
                    onClick={() => void handleRemoveImage()}
                    disabled={busy}
                    className={`${pageActionClass("secondary")} hover:text-[var(--destructive)]`}
                  >
                    <Trash2 size={14} />
                    {t("Remove photo")}
                  </button>
                )}
              </div>

              {/* Eye faces: the same round two-eyed marks the tutors wear. */}
              <div className="mt-5">
                <p className="mb-2 text-[13px] font-medium text-[var(--muted-foreground)]">
                  {t("Eye face")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_FACE_KINDS.map((face, index) => {
                    const active = face === selectedFace;
                    return (
                      <button
                        key={face}
                        type="button"
                        onClick={() => void applyMarker(`face:${face}`)}
                        disabled={busy}
                        aria-label={t("Eye face {{n}}", { n: index + 1 })}
                        aria-pressed={active}
                        className={`flex h-11 w-11 items-center justify-center rounded-lg border bg-[var(--card)] transition-colors disabled:opacity-50 ${
                          active
                            ? "border-[var(--foreground)] shadow-[inset_0_0_0_1px_var(--foreground)]"
                            : "border-[var(--border)] hover:border-[var(--muted-foreground)]"
                        }`}
                      >
                        <TutorFace kind={face} size={30} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Icon grid */}
              <div className="mt-5">
                <p className="mb-2 text-[13px] font-medium text-[var(--muted-foreground)]">
                  {t("Or pick an icon")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_ICON_NAMES.map((name) => {
                    const active = !hasImage && name === selectedIcon;
                    // Until a colour is picked, icons preview (and apply) in the warm amber
                    // that matches the theme, not the colour hashed from the name.
                    const color = selectedColor ?? DEFAULT_ICON_COLOR;
                    return (
                      <button
                        key={name}
                        onClick={() =>
                          void applyMarker(`icon:${name}:${color}`)
                        }
                        disabled={busy}
                        aria-label={name}
                        aria-pressed={active}
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-white transition-all disabled:opacity-50 ${
                          active
                            ? "ring-2 ring-[var(--foreground)] ring-offset-2 ring-offset-[var(--card)]"
                            : "opacity-75 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: AVATAR_COLORS[color] }}
                      >
                        {createElement(AVATAR_ICONS[name], {
                          size: 18,
                          strokeWidth: 1.8,
                        })}
                      </button>
                    );
                  })}
                </div>
                <p className="mb-2 mt-4 text-[13px] font-medium text-[var(--muted-foreground)]">
                  {t("Color")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_COLOR_NAMES.map((name) => {
                    const active = !hasImage && name === selectedColor;
                    const icon = selectedIcon ?? fallback.icon;
                    return (
                      <button
                        key={name}
                        onClick={() => void applyMarker(`icon:${icon}:${name}`)}
                        disabled={busy}
                        aria-label={name}
                        aria-pressed={active}
                        className={`h-7 w-7 rounded-full transition-all disabled:opacity-50 ${
                          active
                            ? "ring-2 ring-[var(--foreground)] ring-offset-2 ring-offset-[var(--card)]"
                            : "opacity-75 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: AVATAR_COLORS[name] }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {profile.can_change_password && profile.must_change_password && (
              <div
                role="status"
                className="rounded-lg border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-[var(--warning-surface)] px-4 py-3 text-sm text-[var(--warning-foreground)]"
              >
                {t("You are still using the password an administrator gave you. Please set your own below.")}
              </div>
            )}

            {profile.can_change_password && (
              <PasswordCard
                onChanged={() =>
                  setProfile((prev) => (prev ? { ...prev, must_change_password: false } : prev))
                }
              />
            )}

            </div>
            <div className="min-w-0 space-y-4">
            <LearningProgressCard />

            {/* Polish batch §3: learners delete their own account; administrators cannot here. */}
            {!isAdmin && <DeleteAccountCard />}

            {/* Sign out card */}
            <div className="flex items-center justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--card)] p-6">
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--foreground)]">
                  {t("Sign out")}
                </h2>
                <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                  {t("End your session on this device")}
                </p>
              </div>
              <button
                onClick={() => void handleSignOut()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--destructive)_40%,transparent)] bg-[var(--card)] px-4 py-2 text-[14px] font-medium text-[var(--destructive)] transition-colors hover:bg-[var(--secondary)]"
              >
                <LogOut size={14} />
                {t("Sign out")}
              </button>
            </div>
            </div>
            </div>
          </>
        )}
    </FeaturePage>
  );
}
