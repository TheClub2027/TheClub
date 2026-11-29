import { createHash } from "node:crypto";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const CELL_SIZE = 160;
const GRID_SIZE = 8;
const FACES_PER_ATLAS = GRID_SIZE * GRID_SIZE;
const DEFAULT_OUTPUT = "public/player-face-atlases";
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

type FaceCell = { raw: Buffer; sourceHash: string };

function readArgs() {
  const [, , sourceRoot, outputPath = DEFAULT_OUTPUT, ...options] = process.argv;
  if (!sourceRoot) throw new Error("Usage: pnpm build:player-faces <portrait-directory> [output-directory] [--limit N] [--catalog src/lib/player-face-catalog.ts]");
  const limitArg = options.findIndex((value) => value === "--limit");
  const limitValue = limitArg >= 0 ? Number(options[limitArg + 1]) : Number(options.find((value) => value.startsWith("--limit="))?.slice("--limit=".length));
  const catalogArg = options.findIndex((value) => value === "--catalog");
  const catalogValue = catalogArg >= 0 ? options[catalogArg + 1] : options.find((value) => value.startsWith("--catalog="))?.slice("--catalog=".length);
  const limit = Number.isInteger(limitValue) && limitValue > 0 ? limitValue : undefined;
  return {
    sourceRoot: path.resolve(sourceRoot),
    outputPath: path.resolve(outputPath),
    catalogPath: catalogValue ? path.resolve(catalogValue) : undefined,
    limit,
  };
}

async function listPngs(root: string, directory = root): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((left, right) => collator.compare(left.name, right.name));
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "__MACOSX") continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listPngs(root, fullPath));
    else if (entry.isFile() && path.extname(entry.name).toLowerCase() === ".png") files.push(fullPath);
  }
  return files;
}

async function flushAtlas(cells: FaceCell[], atlasIndex: number, outputPath: string) {
  const layers = cells.map(({ raw }, cell) => ({
    input: raw,
    left: (cell % GRID_SIZE) * CELL_SIZE,
    top: Math.floor(cell / GRID_SIZE) * CELL_SIZE,
    raw: { width: CELL_SIZE, height: CELL_SIZE, channels: 4 as const },
  }));
  const fileName = `face-atlas-${String(atlasIndex).padStart(4, "0")}.webp`;
  const filePath = path.join(outputPath, fileName);
  const metadata = await sharp({
    create: {
      width: CELL_SIZE * GRID_SIZE,
      height: CELL_SIZE * GRID_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  }).composite(layers).webp({ quality: 82, alphaQuality: 82, effort: 5, smartSubsample: true }).toFile(filePath);
  return { fileName, bytes: metadata.size };
}

async function main() {
  const { sourceRoot, outputPath, catalogPath, limit } = readArgs();
  const sourceFiles = await listPngs(sourceRoot);
  const inputs = limit ? sourceFiles.slice(0, limit) : sourceFiles;
  if (!inputs.length) throw new Error(`No PNG portraits found in ${sourceRoot}`);
  await mkdir(outputPath, { recursive: true });

  const seenHashes = new Set<string>();
  const catalogHash = createHash("sha256");
  const atlases: { file: string; bytes: number; faces: number }[] = [];
  let cells: FaceCell[] = [];
  let duplicateCount = 0;
  let processedCount = 0;

  for (let offset = 0; offset < inputs.length; offset += FACES_PER_ATLAS) {
    const batch = inputs.slice(offset, offset + FACES_PER_ATLAS);
    const normalized = await Promise.all(batch.map(async (file) => {
      const { data } = await sharp(file).rotate().resize(CELL_SIZE, CELL_SIZE, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const sourceHash = createHash("sha256").update(data).digest("hex");
      return { raw: data, sourceHash };
    }));

    for (const face of normalized) {
      processedCount += 1;
      if (seenHashes.has(face.sourceHash)) {
        duplicateCount += 1;
        continue;
      }
      seenHashes.add(face.sourceHash);
      catalogHash.update(face.sourceHash);
      cells.push(face);
      if (cells.length === FACES_PER_ATLAS) {
        const output = await flushAtlas(cells, atlases.length, outputPath);
        atlases.push({ file: output.fileName, bytes: output.bytes, faces: cells.length });
        cells = [];
      }
    }
    if (processedCount % 1024 === 0 || processedCount === inputs.length) {
      process.stdout.write(`Packed ${processedCount.toLocaleString()} / ${inputs.length.toLocaleString()} source images · ${seenHashes.size.toLocaleString()} unique portraits\n`);
    }
  }

  if (cells.length) {
    const output = await flushAtlas(cells, atlases.length, outputPath);
    atlases.push({ file: output.fileName, bytes: output.bytes, faces: cells.length });
  }

  const manifest = {
    schemaVersion: 1,
    sourceLabel: "User-supplied UltraRealistic NewGAN male portrait collection",
    generatedAt: new Date().toISOString(),
    sourceFileCount: inputs.length,
    duplicatePixelImageCount: duplicateCount,
    portraitCount: seenHashes.size,
    cellSize: CELL_SIZE,
    gridSize: GRID_SIZE,
    portraitsPerAtlas: FACES_PER_ATLAS,
    atlasCount: atlases.length,
    catalogSha256: catalogHash.digest("hex"),
    atlases,
  };
  await writeFile(path.join(outputPath, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  if (catalogPath) {
    await mkdir(path.dirname(catalogPath), { recursive: true });
    const faceCount = seenHashes.size.toLocaleString("en-US").replaceAll(",", "_");
    await writeFile(catalogPath, [
      "/** Generated from the portrait atlas manifest. Rebuild with `pnpm build:player-faces`. */",
      `export const PLAYER_FACE_COUNT = ${faceCount};`,
      `export const PLAYER_FACE_GRID_SIZE = ${GRID_SIZE};`,
      `export const PLAYER_FACES_PER_ATLAS = PLAYER_FACE_GRID_SIZE * PLAYER_FACE_GRID_SIZE;`,
      "",
    ].join("\n"), "utf8");
  }
  process.stdout.write(`Complete: ${manifest.portraitCount.toLocaleString()} unique portraits in ${manifest.atlasCount} atlases (${(atlases.reduce((total, atlas) => total + atlas.bytes, 0) / 1024 / 1024).toFixed(1)} MiB).\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
  process.exitCode = 1;
});
