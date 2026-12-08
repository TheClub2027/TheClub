const writeTails = new Map<string, Promise<void>>();

/** Serialize writes for one career so a slow older request cannot overwrite a newer one. */
export function serializeCareerWrite<T>(key: string, write: () => Promise<T>): Promise<T> {
  const previous = writeTails.get(key) ?? Promise.resolve();
  const current = previous.then(write, write);
  const tail = current.then(() => undefined, () => undefined);
  writeTails.set(key, tail);
  void tail.then(() => {
    if (writeTails.get(key) === tail) writeTails.delete(key);
  });
  return current;
}
