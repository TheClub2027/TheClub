/** The storage adapter must perform a conditional update atomically. */
export class CloudCareerConflictError extends Error {
  constructor() {
    super("This career changed on another device. Choose which version to keep.");
    this.name = "CloudCareerConflictError";
  }
}

export type CloudRevisionWriter<T> = {
  insert: (revision: string) => Promise<T | null>;
  update: (expected: string, revision: string) => Promise<T | null>;
};

export async function writeWithCloudRevision<T>(
  expected: string | undefined, writer: CloudRevisionWriter<T>, now = Date.now(),
): Promise<T> {
  const previousTime = expected ? Date.parse(expected) : NaN;
  const revision = new Date(Math.max(now, Number.isFinite(previousTime) ? previousTime + 1 : 0)).toISOString();
  const result = expected ? await writer.update(expected, revision) : await writer.insert(revision);
  if (result === null) throw new CloudCareerConflictError();
  return result;
}
