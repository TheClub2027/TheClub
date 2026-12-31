import sharp from "sharp";
import { mkdir } from "node:fs/promises";

// Produce lightweight, stable variations of the commissioned staff portraits.
// The source sheets remain available for rebuilding the catalogue.
const size = 128, grid = 8, count = 2304;
const output = "public/staff-face-atlases";
await mkdir(output, { recursive: true });
const sources = [];
for (let sheet = 1; sheet <= 2; sheet++) {
  const raw = await sharp(`public/staff-portraits-v${sheet}.webp`).removeAlpha().raw().toBuffer();
  sources.push(raw);
}
for (let atlas = 0; atlas < count / (grid * grid); atlas++) {
  const layers = [];
  for (let cell = 0; cell < grid * grid; cell++) {
    const slot = atlas * grid * grid + cell, base = slot % 72, variant = Math.floor(slot / 72);
    const sheet = sources[Math.floor(base / 36)], tile = base % 36;
    const left = tile % 6 * 200, top = Math.floor(tile / 6) * 200;
    const pixels = Buffer.alloc(size * size * 3);
    const phase = variant * 2.399963, mirror = variant % 2 === 1;
    const width = 1 + Math.sin(phase) * .065, height = 1 + Math.cos(phase * .81) * .035;
    const jaw = Math.sin(phase * 1.7) * .07, brow = Math.cos(phase * 1.3) * .025;
    const warmth = Math.sin(phase * .7) * 3, light = Math.cos(phase * 1.1) * 3;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1) - .5), ny = y / (size - 1);
      const centre = Math.max(0, 1 - Math.abs(nx) * 3) * Math.max(0, 1 - Math.abs(ny - .45) * 2);
      let sx = .5 + nx / (width + jaw * Math.max(0, ny - .46) * 3);
      let sy = .43 + (ny - .43) / height + brow * centre;
      if (mirror) sx = 1 - sx;
      sx = Math.max(0, Math.min(198.999, sx * 199)); sy = Math.max(0, Math.min(198.999, sy * 199));
      const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
      for (let channel = 0; channel < 3; channel++) {
        const at = (dx, dy) => sheet[((top + iy + dy) * 1200 + left + ix + dx) * 3 + channel];
        const value = at(0,0)*(1-fx)*(1-fy)+at(1,0)*fx*(1-fy)+at(0,1)*(1-fx)*fy+at(1,1)*fx*fy;
        pixels[(y*size+x)*3+channel] = Math.max(0, Math.min(255, Math.round(value + light + (channel === 0 ? warmth : channel === 2 ? -warmth : 0))));
      }
    }
    layers.push({ input: pixels, raw: { width: size, height: size, channels: 3 }, left: cell % grid * size, top: Math.floor(cell / grid) * size });
  }
  await sharp({ create: { width: size * grid, height: size * grid, channels: 3, background: "#172a28" } })
    .composite(layers).webp({ quality: 82 }).toFile(`${output}/staff-atlas-${String(atlas).padStart(2, "0")}.webp`);
}
