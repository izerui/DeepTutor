import { apiFetch, apiUrl } from "@/lib/api";
import { invalidateAuthStatusCache } from "@/lib/auth";

/** Fired after the signed-in account's avatar changes, so chrome showing it
 *  (the top navigation's account menu) can re-read the profile. */
export const AUTH_PROFILE_CHANGED_EVENT = "deeptutor:auth-profile-changed";

function announceProfileChange(): void {
  invalidateAuthStatusCache();
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_PROFILE_CHANGED_EVENT));
}
import type { AccountRole } from "@/lib/account-role";

export interface LearnerProfile {
  age?: number;
  grade_level?: string;
  curriculum?: string;
  language?: string;
  reading_level?: string;
  explanation_style?: string;
}

export async function getOwnLearnerProfile(): Promise<LearnerProfile | null> {
  const res = await apiFetch(apiUrl("/api/auth/profile/learner-profile"));
  if (!res.ok) throw new Error("Failed to fetch learner profile");
  const data = (await res.json()) as {
    learner_profile?: LearnerProfile | null;
  };
  return data.learner_profile ?? null;
}

export async function setOwnLearnerProfile(
  profile: LearnerProfile,
): Promise<LearnerProfile | null> {
  const res = await apiFetch(apiUrl("/api/auth/profile/learner-profile"), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error("Failed to save learner profile");
  const data = (await res.json()) as {
    learner_profile?: LearnerProfile | null;
  };
  return data.learner_profile ?? null;
}

export interface ProfileInfo {
  id: string;
  username: string;
  role: AccountRole;
  created_at: string;
  disabled?: boolean;
  /** True while the account still uses an administrator-assigned password. */
  must_change_password?: boolean;
  /** False where passwords are not managed locally (PocketBase or auth off). */
  can_change_password?: boolean;
  /** Avatar marker: "", "icon:<name>:<color>", "face:<kind>", or "img:<version>". */
  avatar?: string;
}

function extractDetail(data: unknown, fallback: string): string {
  if (typeof data === "object" && data !== null && "detail" in data) {
    const detail = (data as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
}

/** Change one's own password; other sessions end, this one continues. */
export async function changeOwnPassword(currentPassword: string, newPassword: string): Promise<void> {
  const res = await apiFetch(apiUrl("/api/auth/profile/password"), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  });
  if (!res.ok) throw new Error(extractDetail(await res.json().catch(() => ({})), "Failed to change password"));
}

/**
 * Polish batch §3: a learner deletes their own account after confirming the
 * password. What they made goes to an administrator; this browser is signed out.
 */
export async function deleteOwnAccount(password: string): Promise<void> {
  const res = await apiFetch(apiUrl("/api/auth/profile/delete"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error(extractDetail(await res.json().catch(() => ({})), "Failed to delete the account"));
}

/** Fetch the signed-in user's own profile. */
export async function getProfile(): Promise<ProfileInfo> {
  const res = await apiFetch(apiUrl("/api/auth/profile"));
  if (!res.ok) throw new Error("Failed to fetch profile");
  return res.json();
}

/**
 * Persist an icon-based avatar choice ("icon:<name>:<color>") or reset to the
 * deterministic fallback (""). Uploaded-image markers are managed by
 * `uploadAvatarImage`.
 */
export async function setAvatarMarker(avatar: string): Promise<string> {
  const res = await apiFetch(apiUrl("/api/auth/profile"), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ avatar }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(extractDetail(data, "Failed to update avatar"));
  }
  const data = await res.json();
  announceProfileChange();
  return String(data.avatar ?? avatar);
}

/** Upload an avatar image (already cropped/resized client-side). */
export async function uploadAvatarImage(blob: Blob): Promise<string> {
  const form = new FormData();
  form.append("file", blob, "avatar");
  const res = await apiFetch(apiUrl("/api/auth/profile/avatar"), {
    method: "PUT",
    body: form,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(extractDetail(data, "Failed to upload avatar"));
  }
  const data = await res.json();
  announceProfileChange();
  return String(data.avatar ?? "");
}

/** Remove the uploaded avatar image and reset the marker. */
export async function removeAvatarImage(): Promise<void> {
  const res = await apiFetch(apiUrl("/api/auth/profile/avatar"), {
    method: "DELETE",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(extractDetail(data, "Failed to remove avatar"));
  }
  announceProfileChange();
}

/** Build the image URL for an "img:<version>" marker (version cache-busts). */
export function avatarImageUrl(userId: string, marker: string): string {
  const version = marker.startsWith("img:") ? marker.slice(4) : "0";
  return apiUrl(
    `/api/auth/avatar/${encodeURIComponent(userId)}?v=${encodeURIComponent(version)}`,
  );
}

/** One learning path's mastery summary, from any of the account's workspaces. */
export interface AccountProgressSummary {
  book_id: string;
  name: string;
  kp_count: number;
  avg_mastery_pct: number;
  /** Knowledge points cleared; absent from servers older than this field. */
  mastered_kp_count?: number;
  updated_at: number;
  content_workspace_id?: string;
  content_workspace_name?: string;
}

/** Mastery summaries for every learning path across all workspaces. */
export async function fetchAccountProgress(): Promise<AccountProgressSummary[]> {
  const res = await apiFetch(apiUrl("/api/mastery-paths/progress?all_workspaces=true"));
  if (!res.ok) throw new Error("Failed to fetch learning progress");
  const data = (await res.json()) as { summaries?: AccountProgressSummary[] };
  return data.summaries ?? [];
}
