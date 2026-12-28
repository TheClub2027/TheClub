import type { ClubBadge } from "@/lib/game";

/** Fine linework follows the devices in the shared 128 × 136 crest coordinate system. */
const engraving: Partial<Record<ClubBadge["emblem"], string>> = {
  tower: "M52 37h24M52 52h24m-24 5h24m-18-5v5m13-5v5M56 30v4m8-4v4m8-4v4",
  castle: "M33 53h62M33 60h17m28 0h17M34 68h14m32 0h14M42 53v7m45-7v7M37 60v8m53-8v8",
  oak: "M63 75V45m0 13-19-14m19 21 19-18M39 39l8 3m11-11 5 5m15 3 7 3",
  eagle: "m27 47 20-6 10 7m-25 5 17-5 10 7m-22 5 14-4 8 5m42-14-20-6-10 7m25 5-17-5-10 7m22 5-14-4-8 5",
  falcon: "m25 43 20 8 13-8m-26 9 15 6 11-7m44-8-19 8-8-5m20 6-13 6-9-6",
  phoenix: "m33 61 18 16m-9-22 16 19m35-13-13 17m-1-36q9 21 0 29M47 84h33",
  lion: "m40 42 8 3m7-12 5 8m14-8-5 8m19 1-8 3m-40 19 8 5m40-5-8 5M59 66l5 4 5-4",
  stag: "m44 34 5 8m-12-8 4 7m40-7-4 8m14-8-4 7M55 55l5 3m13-3-5 3",
  horse: "m43 34 13 7-8 13m-5-13 9 6m-9 1 7 6m-8 5 8 4m15-22 4 5m-5 1 4 4",
  fox: "m40 49 12 5m36-5-12 5M42 61l13 9m31-9-13 9m-15 5 6 4 6-4",
  boar: "M36 47l10-8 9 2m37 6-10-8-9 2M39 58l9 8m41-8-9 8M54 68l4 2m12-2-4 2",
  badger: "m37 47 13 4m-14 4 11 4m44-12-13 4m14 4-11 4M53 39l5 21m17-21-5 21",
  ram: "M35 37q-6 10 9 11m49-11q6 10-9 11M54 64l10 11 10-11",
  heron: "m47 56 11 9 14-4m-17 4 11 6m-8-39q1 10 10 15",
  anchor: "M60 45v30m-19-9q4 11 16 14m30-14q-4 11-16 14",
  ship: "M38 71h52m-42 5h33M68 39l12 20m-29-12-8 13",
  lighthouse: "M55 58h20m-22 8h22M55 38h18m-15-5v7m10-7v7",
  bridge: "M35 68h58M42 45v19m12-24v24m20-24v24m12-19v19",
  crown: "M45 67h38m-35-7 6 5 5-7 5 7 5-7 5 7 6-5",
  mountain: "m36 70 13-20 11 15 13-15 19 20M38 75h49",
  rose: "M56 49q8-9 16 0m-15 9q7 7 14 0",
  wheel: "M42 54a22 22 0 0 1 22-22m22 22a22 22 0 0 1-22 22",
  mill: "M50 67h28m-24 6h20M50 28l7 8m21-8-7 8",
  cross: "M59 29v19H40m29-19v19h19M59 58v22m10-22v22",
  football: "M39 54q0-14 12-23m38 23q0 14-12 23",
  key: "M42 42a11 11 0 0 0-7 13m26 9 26 20",
  pine: "M64 36 53 48m11 2L49 64m15 1L44 80m20-44 11 12m-11 2 15 14m-15 1 20 15",
  fern: "M48 58l-8-6m13 15-10-4m33-13 9-8m-13 20 10-5",
  bell: "M51 43q0-10 10-14m-18 36h42m-47 15h52",
  flame: "M41 72q-3-13 8-26m30 31q8-13 0-26",
  torch: "M55 59h18m-15 5h12m-11 5h10",
  compass: "M64 28v9m0 35v9M38 54h9m34 0h9",
  crescent: "M34 54q0 21 23 31",
  knot: "M43 41h42m-42 28h42",
  river: "M35 47q14-8 28 0t28 0m-56 17q14-8 28 0t28 0",
  star: "M64 30v16m24 0-15 5m7 23-12-13m-20 13 12-13m-20-15 15 5",
};

export function ClubEmblemEngraving({ emblem, color }: { emblem: ClubBadge["emblem"]; color: string }) {
  const path = engraving[emblem];
  return path ? <path d={path} fill="none" stroke={color} strokeWidth="1.35" strokeLinecap="round"
    strokeLinejoin="round" opacity=".85" pointerEvents="none"/> : null;
}
