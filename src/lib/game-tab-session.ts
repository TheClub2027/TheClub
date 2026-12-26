/** Resume the same tab after browser memory pressure or a refresh. */
export const GAME_TAB_SESSION_KEY = "the-club-tab-session-v1";
/** Read the tab's own career before consulting the shared active-save preference. */
export function readGameTabCareerId(storage: Pick<Storage, "getItem">, validViews: readonly string[]): string | null {
  try {
    const value = JSON.parse(storage.getItem(GAME_TAB_SESSION_KEY) ?? "null") as { careerId?: unknown; view?: unknown } | null;
    return typeof value?.careerId === "string" && value.careerId.length > 0 && typeof value.view === "string" && validViews.includes(value.view) ? value.careerId : null;
  } catch { return null; }
}
export function readGameTabSession(storage: Pick<Storage, "getItem">, careerId: string, validViews: readonly string[]): string | null {
  try {
    const value = JSON.parse(storage.getItem(GAME_TAB_SESSION_KEY) ?? "null") as { careerId?: string; view?: string } | null;
    return value?.careerId === careerId && value.view && validViews.includes(value.view) ? value.view : null;
  } catch { return null; }
}
export function writeGameTabSession(storage: Pick<Storage, "setItem" | "removeItem">, careerId: string | null, view?: string) {
  try {
    if (careerId && view) storage.setItem(GAME_TAB_SESSION_KEY, JSON.stringify({ careerId, view }));
    else storage.removeItem(GAME_TAB_SESSION_KEY);
  } catch { /* Storage may be unavailable in private browsing. */ }
}
