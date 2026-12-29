import type { Career } from "./game";
let database: Promise<IDBDatabase> | undefined;

async function transaction(key: string, career?: Career) {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("the-club-careers", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("saves");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const db = await database;
  return new Promise<Career | undefined>((resolve, reject) => {
    const tx = db.transaction("saves", career ? "readwrite" : "readonly");
    const store = tx.objectStore("saves");
    const request = career ? store.put(career, key) : store.get(key);
    tx.oncomplete = () => resolve(career ? undefined : request.result);
    tx.onabort = () => reject(tx.error);
  });
}

export async function loadLocal(key: string) {
  const saved = await transaction(key);
  if (saved) return saved;
  const legacy = localStorage.getItem(key);
  return legacy ? (JSON.parse(legacy) as Career) : undefined;
}

export async function saveLocal(key: string, career: Career) {
  await transaction(key, career);
  // Keep the old copy until a successful transaction has completed.
  try {
    localStorage.removeItem(key);
  } catch {}
}
