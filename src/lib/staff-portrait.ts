/** Stable catalogue slot. Source portraits are reused with distinct variations. */
export const STAFF_PORTRAIT_COUNT = 2304;
export function staffPortraitSlot(id: string) {
  const numbered = /^staff-(\d+)$/.exec(id);
  if (numbered) return (Number(numbered[1]) * 37 + 17) % STAFF_PORTRAIT_COUNT;
  let seed = 2166136261;
  for (const char of id) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  return seed % STAFF_PORTRAIT_COUNT;
}
// Approximate age bands of the source portraits, in sheet order.
const ageBands = [
  [1,3,5,6,11,14,18,20,23,24,26,29,34,37,38,39,40,44,46,47,49,53,56,58,59,64,67,69],
  [0,2,4,7,9,10,12,13,15,16,17,19,21,22,25,27,28,30,31,32,33,35,36,41,42,43,45,48,50,51,54,57,60,61,62,63,65,66,68,70,71],
];
export function staffPortraitLocation(id: string, age?: number) {
  let slot = staffPortraitSlot(id);
  if (age !== undefined && Number.isFinite(age)) {
    const band = age < 45 ? ageBands[0] : age < 55 ? ageBands[1] : [4,8,12,19,21,26,30,35,45,50,51,54,57,60,63,65,68,70,71];
    const base = band[slot % band.length];
    slot = Math.floor(slot / 72) * 72 + base;
  }
  const cell = slot % 64;
  return { src: `/staff-face-atlases/staff-atlas-${String(Math.floor(slot / 64)).padStart(2, "0")}.webp`,
    position: `${cell % 8 / 7 * 100}% ${Math.floor(cell / 8) / 7 * 100}%` };
}
