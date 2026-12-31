import { createClient } from "@supabase/supabase-js";
import type { Career } from "./game";
import { summarizeCareerSave, type CareerSaveSummary } from "./career-save-store";
import { serializeCareerWrite } from "./career-save-queue";
import { CloudCareerConflictError, writeWithCloudRevision } from "./cloud-revision";
import { collectCloudSavePages, readCloudSaveSummary } from "./cloud-save-summary";
export { CloudCareerConflictError } from "./cloud-revision";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(url && publishableKey);
export const supabase = isSupabaseConfigured ? createClient(url!, publishableKey!) : null;

export type OnlineCareerSummary = {
  summary: CareerSaveSummary;
};
export type OnlineCareerSave = OnlineCareerSummary & {
  career: Career;
};

// Keep the exact timestamp returned by Postgres as the version token.
const cloudRevisions = new Map<string, string>();
const revisionKey = (userId: string, careerId: string) => `${userId}:${careerId}`;

function rememberRevision(userId: string, row: { career_id: string; updated_at: string }) {
  const key = revisionKey(userId, row.career_id);
  cloudRevisions.set(key, row.updated_at);
  try { localStorage.setItem(`the-club-cloud-revision:${key}`, row.updated_at); } catch { /* Storage may be unavailable. */ }
}

export function getDeviceCloudRevision(userId: string, careerId: string): string | null {
  try { return localStorage.getItem(`the-club-cloud-revision:${revisionKey(userId, careerId)}`); } catch { return null; }
}

/** Call only when the user has explicitly selected a cloud version or chosen to keep their device copy. */
export function selectCloudRevision(userId: string, save: OnlineCareerSave) {
  rememberRevision(userId, { career_id: save.summary.id, updated_at: save.summary.updatedAt });
}

function expectedRevision(userId: string, careerId: string) {
  const key = revisionKey(userId, careerId);
  // Each open tab retains its own revision. Another tab updating localStorage
  // must not silently authorize this tab's older in-memory career to overwrite it.
  return cloudRevisions.get(key);
}

function fromRow(row: { career_id: string; career_payload: Career; updated_at: string }): OnlineCareerSave {
  const career = row.career_payload;
  if (!career || typeof career !== "object" || career.id !== row.career_id) {
    throw new Error("The cloud career record is incomplete or does not match its save ID.");
  }
  return {
    career,
    summary: summarizeCareerSave(career, row.updated_at),
  };
}

export async function saveOnlineCareer(userId: string, career: Career): Promise<OnlineCareerSave> {
  if (!supabase) throw new Error("Online saves are not configured for this deployment.");
  return serializeCareerWrite(`${userId}:${career.id}`, async () => {
    const expected = expectedRevision(userId, career.id);
    const summary = summarizeCareerSave(career);
    const readResult = async (query: PromiseLike<{ data: unknown; error: { code?: string } | null }>) => {
      const { data, error } = await query;
      if (error?.code === "23505") throw new CloudCareerConflictError();
      if (error) throw error;
      return data as { career_id: string; updated_at: string } | null;
    };
    const row = await writeWithCloudRevision(expected, {
      insert: updated_at => readResult(supabase!.from("career_saves").insert({ career_payload: career, updated_at, user_id: userId, career_id: career.id }).select("career_id,updated_at").maybeSingle()),
      update: (revision, updated_at) => readResult(supabase!.from("career_saves").update({ career_payload: career, updated_at }).eq("user_id", userId).eq("career_id", career.id).eq("updated_at", revision).select("career_id,updated_at").maybeSingle()),
    });
    rememberRevision(userId, row);
    return { career, summary: { ...summary, updatedAt: row.updated_at } };
  });
}

export async function listOnlineCareerSaves(userId: string): Promise<OnlineCareerSummary[]> {
  if (!supabase) return [];
  return collectCloudSavePages(async (start, end) => {
    const { data, error } = await supabase!
      .from("career_saves")
      .select("career_id,save_summary,updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .order("career_id", { ascending: true })
      .range(start, end);
    if (error) throw error;
    return (data ?? []).map(row => ({ summary: readCloudSaveSummary(row) }));
  });
}

export async function loadOnlineCareer(userId: string, careerId: string): Promise<OnlineCareerSave | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("career_saves")
    .select("career_id,career_payload,updated_at")
    .eq("user_id", userId)
    .eq("career_id", careerId)
    .maybeSingle();
  if (error) throw error;
  return data ? fromRow(data as { career_id: string; career_payload: Career; updated_at: string }) : null;
}

export async function deleteOnlineCareer(userId: string, careerId: string): Promise<void> {
  if (!supabase) throw new Error("Online saves are not configured for this deployment.");
  const { error } = await supabase
    .from("career_saves")
    .delete()
    .eq("user_id", userId)
    .eq("career_id", careerId);
  if (error) throw error;
  cloudRevisions.delete(revisionKey(userId, careerId));
  try { localStorage.removeItem(`the-club-cloud-revision:${revisionKey(userId, careerId)}`); } catch { /* Storage may be unavailable. */ }
}
