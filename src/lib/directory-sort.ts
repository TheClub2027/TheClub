export type DirectorySortValue = string | number | null;

/** Match the indicative fee range shown before a report is completed. */
export function directoryFeeRange(value: number) {
  const base = Math.max(25_000, value);
  return { low: Math.floor(base * .65 / 10_000) * 10_000, high: Math.ceil(base * 1.35 / 10_000) * 10_000 };
}

/** Unknown values always follow known values, in either direction. */
export function compareDirectoryValues(a: DirectorySortValue, b: DirectorySortValue, direction: 1 | -1) {
  if (a === null) return b === null ? 0 : 1;
  if (b === null) return -1;
  const comparison = typeof a === "number" && typeof b === "number"
    ? a - b : String(a).localeCompare(String(b), "en", { sensitivity: "base" });
  return comparison * direction;
}

/** Keep only the first requested results in memory while scanning the world. */
export class DirectoryTopResults<T> {
  private items: T[] = [];
  constructor(private limit: number, private compare: (a: T, b: T) => number) {}
  add(item: T) {
    if (this.limit <= 0) return;
    if (this.items.length < this.limit) {
      this.items.push(item);
      let index = this.items.length - 1;
      while (index > 0) {
        const parent = (index - 1) >> 1;
        if (this.compare(this.items[index], this.items[parent]) <= 0) break;
        [this.items[index], this.items[parent]] = [this.items[parent], this.items[index]];
        index = parent;
      }
      return;
    }
    if (this.compare(item, this.items[0]) >= 0) return;
    this.items[0] = item;
    let index = 0;
    while (true) {
      const left = index * 2 + 1, right = left + 1;
      let worst = index;
      if (left < this.items.length && this.compare(this.items[left], this.items[worst]) > 0) worst = left;
      if (right < this.items.length && this.compare(this.items[right], this.items[worst]) > 0) worst = right;
      if (worst === index) break;
      [this.items[index], this.items[worst]] = [this.items[worst], this.items[index]];
      index = worst;
    }
  }
  sorted() { return [...this.items].sort(this.compare); }
}
