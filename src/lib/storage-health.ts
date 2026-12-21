export type StorageProtection = "protected" | "temporary" | "unsupported" | "unavailable";
export type StorageHealth = { protection: StorageProtection; usage?: number; quota?: number };

export type StorageManagerLike = {
  persisted?: () => Promise<boolean>;
  persist?: () => Promise<boolean>;
  estimate?: () => Promise<{ usage?: number; quota?: number }>;
};

/** Storage requests are made only on explicit user action. Browsers may decline. */
export async function getStorageHealth(storage?: StorageManagerLike, requestProtection = false): Promise<StorageHealth> {
  if (!storage?.persisted) return { protection: "unsupported" };
  try {
    let protectedStorage = await storage.persisted();
    if (!protectedStorage && requestProtection && storage.persist) protectedStorage = await storage.persist();
    const estimate = await storage.estimate?.().catch(() => ({} as { usage?: number; quota?: number }));
    return { protection: protectedStorage ? "protected" : "temporary", usage: estimate?.usage, quota: estimate?.quota };
  } catch { return { protection: "unavailable" }; }
}
