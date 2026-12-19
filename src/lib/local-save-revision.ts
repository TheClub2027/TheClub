/** A missing record and a legacy record at revision zero are distinct. */
export function canWriteLocalRevision(stored: number | undefined, expected: number | undefined) {
  return stored === expected;
}
