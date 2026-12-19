import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { parseDatabasePack, type DatabasePack } from "./database-packs";

const MAX_ARCHIVE_BYTES = 100_000_000;
const MAX_EXPANDED_BYTES = 100_000_000;
const files = ["manifest.json", "clubs.json", "players.json", "staff.json", "competitions.json",
  "clubs.csv", "players.csv", "staff.csv"] as const;

// CSV fields contain ordinary text, numbers, or JSON for nested values.
export function parsePackCsv(text: string): Record<string, unknown>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else if (quoted || !field) quoted = !quoted;
      else field += char;
    } else if (!quoted && (char === "," || char === "\n" || char === "\r")) {
      row.push(field); field = "";
      if (char !== ",") {
        if (char === "\r" && text[i + 1] === "\n") i++;
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else field += char;
  }
  if (quoted) throw new Error("Unclosed CSV field.");
  row.push(field);
  if (row.some(Boolean)) rows.push(row);
  const headers = rows.shift() ?? [];
  if (!headers.length || headers.some(h => !/^[a-zA-Z][a-zA-Z0-9]*$/.test(h))
    || new Set(headers).size !== headers.length) throw new Error("Invalid CSV headings.");
  return rows.map(cells => {
    if (cells.length !== headers.length) throw new Error("CSV row has the wrong number of columns.");
    return Object.fromEntries(headers.flatMap((key, i) => {
      const value = cells[i];
      if (!value) return [];
      // Preserve identifiers and names even when they look numeric.
      const numeric = ["age", "overall", "potential", "wage", "contractYears", "reputation", "targetPosition", "ability"].includes(key);
      if (numeric) return [[key, Number(value)]];
      if (["colors", "attributes", "positions", "badge", "rivals", "history", "member"].includes(key)) return [[key, JSON.parse(value)]];
      return [[key, value]];
    }));
  });
}

/** A portable data-only archive. No files are written to the filesystem. */
export function exportDatabaseArchive(pack: DatabasePack): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  const put = (name: string, value: unknown) => { entries[name] = strToU8(JSON.stringify(value)); };
  put("manifest.json", { format: "the-club-database-archive", version: 1,
    name: pack.name, creator: pack.creator, description: pack.description });
  put("clubs.json", pack.clubs);
  put("players.json", pack.players);
  put("staff.json", pack.staff ?? []);
  put("competitions.json", pack.competitions ?? {});
  return zipSync(entries, { level: 6 });
}

export function importDatabaseArchive(bytes: Uint8Array): DatabasePack {
  if (bytes.byteLength > MAX_ARCHIVE_BYTES) throw new Error("Archive exceeds the 100 MB limit.");
  let expanded = 0;
  const seen = new Set<string>();
  const entries = unzipSync(bytes, { filter: file => {
    // Only named data files are accepted. Paths, executables and assets are never extracted.
    if (!(files as readonly string[]).includes(file.name)) throw new Error("Unexpected archive file: " + file.name);
    if (seen.has(file.name)) throw new Error("Duplicate archive file: " + file.name);
    seen.add(file.name);
    expanded += file.originalSize;
    if (expanded > MAX_EXPANDED_BYTES) throw new Error("Expanded archive exceeds the 100 MB limit.");
    return true;
  } });
  return parseDatabaseArchiveFiles(entries);
}

/** Shared validation for ZIPs and folders selected in the editor. */
export function parseDatabaseArchiveFiles(entries: Record<string, Uint8Array>): DatabasePack {
  let size = 0;
  for (const [name, bytes] of Object.entries(entries)) {
    if (!(files as readonly string[]).includes(name)) throw new Error("Unexpected archive file: " + name);
    size += bytes.byteLength;
    if (size > MAX_EXPANDED_BYTES) throw new Error("Expanded archive exceeds the 100 MB limit.");
  }
  const read = (name: string, fallback?: unknown): unknown => {
    if (!entries[name]) {
      if (fallback !== undefined) return fallback;
      throw new Error("Missing archive file: " + name);
    }
    return JSON.parse(strFromU8(entries[name]));
  };
  const table = (name: string, fallback?: unknown): unknown => {
    const csv = name.replace(".json", ".csv");
    if (entries[name] && entries[csv]) throw new Error("Choose one format for " + name);
    return entries[csv] ? parsePackCsv(strFromU8(entries[csv])) : read(name, fallback);
  };
  const manifest = read("manifest.json") as Record<string, unknown>;
  if (!manifest || manifest.format !== "the-club-database-archive" || manifest.version !== 1)
    throw new Error("Unsupported database archive version.");
  return parseDatabasePack({ format: "the-club-database-pack", version: 1,
    name: manifest.name, creator: manifest.creator, description: manifest.description,
    clubs: table("clubs.json"), players: table("players.json"),
    staff: table("staff.json", []), competitions: read("competitions.json", {}) });
}
