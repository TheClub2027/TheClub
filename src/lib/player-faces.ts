import { PLAYER_FACE_COUNT, PLAYER_FACE_GRID_SIZE, PLAYER_FACES_PER_ATLAS } from "./player-face-catalog";

export type PlayerFace = {
  fingerprint: string;
  age: number;
  skin: string;
  skinShade: string;
  hair: string;
  eye: string;
  background: string;
  hairStyle: number;
  beardStyle: number;
  faceWidth: number;
  faceHeight: number;
  eyeY: number;
  eyeGap: number;
  noseWidth: number;
  mouthWidth: number;
  browTilt: number;
  earSize: number;
  freckles: number;
  collar: number;
  faceShape: number;
  eyeShape: number;
  noseLength: number;
  lipFullness: number;
  chinWidth: number;
  eyeSize: number;
  irisSize: number;
  browWeight: number;
  noseBridge: number;
  hairline: number;
  skinTexture: number;
  cheekAsymmetry: number;
  lipColor: string;
  eyeTilt: number;
  foreheadHeight: number;
  chinRoundness: number;
  noseTip: number;
  mouthAsymmetry: number;
  hairVolume: number;
  skinMarkings: { x: number; y: number; radius: number; opacity: number }[];
};

const SKIN = ["#f5d6bd", "#eac1a1", "#dca882", "#c68b67", "#a96f51", "#8f5b43", "#734631", "#f0c9a8", "#d8b08e", "#b88262", "#9a715c", "#684638", "#f1d7c6", "#ddb394", "#c68f73", "#ae765e", "#925f4d", "#754d3b", "#e6c09e", "#c99b78", "#aa8065", "#815d4b", "#5f4235", "#edc5a6"];
const HAIR = ["#171817", "#30251f", "#483429", "#74533b", "#a2784f", "#c5a06c", "#d3d0c1", "#552f2c", "#202c39", "#4f534a", "#8c4b36", "#b6a17a", "#211a18", "#49372c", "#655044", "#907151", "#d1b17d", "#34363b"];
const EYES = ["#3d261d", "#513b28", "#66725b", "#5f7f8a", "#8b6f47", "#302a25", "#577264", "#788e92"];
const LIPS = ["#9e6256", "#a86c60", "#8f554e", "#b8796d", "#8a5549", "#a16a5f"];

function fnv32(value: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

function greatestCommonDivisor(left: number, right: number): number {
  return right === 0 ? left : greatestCommonDivisor(right, left % right);
}

function makePortraitPermutation() {
  let multiplier = Math.max(1, Math.floor(PLAYER_FACE_COUNT * 0.38196601125));
  while (greatestCommonDivisor(multiplier, PLAYER_FACE_COUNT) !== 1) {
    multiplier += 1;
    if (multiplier >= PLAYER_FACE_COUNT) multiplier = 1;
  }
  return { multiplier, offset: Math.floor(PLAYER_FACE_COUNT * 0.61803398875) };
}

const PORTRAIT_PERMUTATION = makePortraitPermutation();

function permutePortraitSlot(index: number) {
  return (index * PORTRAIT_PERMUTATION.multiplier + PORTRAIT_PERMUTATION.offset) % PLAYER_FACE_COUNT;
}

type PortraitRegistry = ReturnType<typeof createPlayerPortraitRegistry>;

/**
 * Allocate one source photo to each identity. A finite catalogue cannot cover
 * every generated person, so the allocation is stable and collision-free for
 * the first 35,467 identities and returns null after the catalogue is used.
 */
export function createPlayerPortraitRegistry() {
  const assignments = new Map<string, number>();
  const usedSlots = new Uint8Array(PLAYER_FACE_COUNT);
  let usedCount = 0;

  const assign = (id: string) => {
    const existing = assignments.get(id);
    if (existing !== undefined) return existing;
    const worldId = /^world-(\d+)$/.exec(id);
    if (worldId) {
      const worldIndex = Number(worldId[1]) - 1;
      // A high-numbered world identity can still claim one of the finite photo
      // slots when it belongs to the manager's prioritized active squad.
      if (!Number.isSafeInteger(worldIndex) || worldIndex < 0) return null;
    }

    const preferred = worldId
      ? permutePortraitSlot(Number(worldId[1]) - 1)
      : fnv32(id) % PLAYER_FACE_COUNT;
    let slot = preferred;
    for (let searched = 0; searched < PLAYER_FACE_COUNT && usedSlots[slot]; searched += 1) {
      slot = (slot + 1) % PLAYER_FACE_COUNT;
    }
    if (usedSlots[slot]) return null;
    assignments.set(id, slot);
    usedSlots[slot] = 1;
    usedCount += 1;
    return slot;
  };

  return {
    register(ids: readonly string[], priorityIds: readonly string[] = []) {
      // The active squad reserves distinct faces before the world database is
      // filled. All remaining identities are assigned in a stable order.
      const uniqueIds = [...new Set(ids)];
      const identitySet = new Set(uniqueIds);
      const prioritized = [...new Set(priorityIds)].filter((id) => identitySet.has(id));
      const prioritySet = new Set(prioritized);
      const worldIds = uniqueIds.filter((id) => !prioritySet.has(id) && /^world-\d+$/.test(id)).sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)));
      const otherIds = uniqueIds.filter((id) => !prioritySet.has(id) && !/^world-\d+$/.test(id)).sort((a, b) => a.localeCompare(b));
      for (const id of prioritized) assign(id);
      for (const id of worldIds) assign(id);
      for (const id of otherIds) assign(id);
    },
    get(id: string) {
      return assign(id);
    },
    has(id: string) {
      return assignments.has(id);
    },
    get size() {
      return usedCount;
    },
  };
}

let playerPortraitRegistry: PortraitRegistry = createPlayerPortraitRegistry();
let playerPortraitRegistryScope = "";
let playerPortraitReserveSignature = "";

type PortraitCareerPlayer = { id: string; age: number; retired?: boolean; clubId: string | null; squadLevel?: string };

/** Keep senior first teams ahead of the large youth and free-agent pool. */
export function getPortraitRegistrationOrder(players: readonly PortraitCareerPlayer[], managedClubId: string) {
  const eligible = players.filter((player) => Number.isFinite(player.age) && player.age >= 16);
  const managed = eligible.filter((player) => player.clubId === managedClubId && !player.retired);
  const firstTeams = eligible.filter((player) => player.squadLevel === "First team" && !player.retired && player.clubId !== managedClubId);
  const managedIds = managed.map((player) => player.id).sort((left, right) => left.localeCompare(right));
  const managedIdSet = new Set(managedIds);
  const firstTeamIdSet = new Set(firstTeams.map((player) => player.id));
  const remaining = eligible.filter((player) => !managedIdSet.has(player.id) && !firstTeamIdSet.has(player.id));
  return {
    eligibleIds: eligible.map((player) => player.id),
    managedIds,
    priorityIds: [...managedIds, ...firstTeams.map((player) => player.id), ...remaining.map((player) => player.id)],
  };
}

/** Register a career's identities together so roster order never causes duplicate faces. */
export function registerPlayerPhotoPortraits(
  ids: readonly (string | { id: string })[],
  priorityIds: readonly string[] = [],
  scope = "default",
  reservePriorityIds: readonly string[] = priorityIds,
) {
  const identities = [...new Set(ids.map((identity) => typeof identity === "string" ? identity : identity.id))];
  const priorities = [...new Set(priorityIds)];
  const reserveSignature = [...new Set(reservePriorityIds)].join("\u0000");
  if (scope !== playerPortraitRegistryScope || reserveSignature !== playerPortraitReserveSignature) {
    playerPortraitRegistry = createPlayerPortraitRegistry();
    playerPortraitRegistryScope = scope;
    playerPortraitReserveSignature = reserveSignature;
    playerPortraitRegistry.register(identities, priorities);
    return;
  }
  const unseen = identities.filter((id) => !playerPortraitRegistry.has(id));
  if (unseen.length) {
    const unseenSet = new Set(unseen);
    playerPortraitRegistry.register(unseen, priorities.filter((id) => unseenSet.has(id)));
  }
}

function mix(seed: number, salt: number) {
  let value = (seed ^ Math.imul(salt, 0x9e3779b9)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b) >>> 0;
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35) >>> 0;
  return (value ^ (value >>> 16)) >>> 0;
}

function randomPart(seedA: number, seedB: number, salt: number) {
  const high = mix(seedA, salt);
  const low = mix(seedB, salt * 31 + 1) >>> 11;
  return (high * 0x200000 + low) / 0x20000000000000;
}

function shadeHex(hex: string, amount: number) {
  const value = hex.replace("#", "");
  const channel = (offset: number) => Math.max(0, Math.min(255, Math.round(parseInt(value.slice(offset, offset + 2), 16) * amount))).toString(16).padStart(2, "0");
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

export function getPlayerFace(id: string, requestedAge = 24): PlayerFace {
  const seed = fnv32(id);
  const secondarySeed = fnv32(`face:${id}`);
  const number = (slot: number, min: number, max: number) => min + randomPart(seed, secondarySeed, slot + 1) * (max - min);
  const age = Math.max(5, Math.min(48, Math.round(Number.isFinite(requestedAge) ? requestedAge : 24)));
  const skin = SKIN[Math.floor(number(0, 0, SKIN.length))];
  const beardStyle = age < 15 ? 0 : age < 18 ? Math.floor(number(7, 0, 3)) : Math.floor(number(7, 0, 7));
  const skinMarkings = Array.from({ length: 6 }, (_, index) => {
    const side = number(32 + index * 4, 0, 1) < 0.5 ? -1 : 1;
    return {
      x: 36 + side * number(33 + index * 4, 5, 15),
      y: number(34 + index * 4, 43, 53),
      radius: number(35 + index * 4, 0.16, 0.46),
      opacity: number(36 + index * 4, 0.12, 0.39),
    };
  });
  return {
    fingerprint: `${seed.toString(16).padStart(8, "0")}${secondarySeed.toString(16).padStart(8, "0")}-${id}`,
    age,
    skin,
    skinShade: shadeHex(skin, number(1, 0.64, 0.81)),
    hair: HAIR[Math.floor(number(2, 0, HAIR.length))],
    eye: EYES[Math.floor(number(3, 0, EYES.length))],
    background: `hsl(${Math.floor(number(4, 150, 215))} 20% ${Math.floor(number(5, 18, 33))}%)`,
    hairStyle: Math.floor(number(6, 0, 20)),
    beardStyle,
    faceWidth: number(8, 19.5, 23),
    faceHeight: number(9, 26, 30),
    eyeY: number(10, 37, 42),
    eyeGap: number(11, 7.5, 10),
    noseWidth: number(12, 3.1, 5.6),
    mouthWidth: number(13, 7, 12),
    browTilt: number(14, -2.5, 2.5),
    earSize: number(15, 3.6, 5.3),
    freckles: Math.floor(number(16, 0, 3)),
    collar: number(17, -3, 3),
    faceShape: Math.floor(number(18, 0, 5)),
    eyeShape: Math.floor(number(19, 0, 4)),
    noseLength: number(20, 7.5, 12),
    lipFullness: number(21, 0.7, 1.5),
    chinWidth: number(22, -1.2, 1.2),
    eyeSize: number(23, 1.7, 2.35),
    irisSize: number(24, 0.78, 1.08),
    browWeight: number(25, 1.05, 1.9),
    noseBridge: number(26, 0.65, 1.3),
    hairline: number(27, -1.7, 1.7),
    skinTexture: Math.floor(number(28, 1, 8)),
    cheekAsymmetry: number(29, -1.35, 1.35),
    lipColor: LIPS[Math.floor(number(30, 0, LIPS.length))],
    eyeTilt: number(61, -1.1, 1.1),
    foreheadHeight: number(62, -2.2, 2.2),
    chinRoundness: number(63, -1.7, 1.7),
    noseTip: number(64, -0.7, 0.7),
    mouthAsymmetry: number(65, -0.6, 0.6),
    hairVolume: number(66, 0.82, 1.2),
    skinMarkings,
  };
}

export function getPlayerFaceFingerprint(id: string) {
  return getPlayerFace(id).fingerprint;
}

/** Selects an original photo portrait when this player has a unique catalogue assignment. */
export function getPlayerPhotoPortrait(id: string) {
  const portraitSlot = playerPortraitRegistry.get(id);
  return portraitForSlot(portraitSlot);
}

/** Staff use a stable catalog sequence without altering player portrait assignments. */
export function getStaffPhotoPortrait(id: string) {
  const match = /^staff-(\d+)$/.exec(id);
  if (!match) return null;
  const index = Number(match[1]);
  if (!Number.isSafeInteger(index) || index < 0 || index >= PLAYER_FACE_COUNT) return null;
  return portraitForSlot(permutePortraitSlot(index));
}

function portraitForSlot(portraitSlot: number | null) {
  if (portraitSlot === null) return null;
  const atlasIndex = Math.floor(portraitSlot / PLAYER_FACES_PER_ATLAS);
  const cell = portraitSlot % PLAYER_FACES_PER_ATLAS;
  return {
    src: `/player-face-atlases/face-atlas-${String(atlasIndex).padStart(4, "0")}.webp`,
    atlasIndex,
    cell,
    slot: portraitSlot,
    gridSize: PLAYER_FACE_GRID_SIZE,
    column: cell % PLAYER_FACE_GRID_SIZE,
    row: Math.floor(cell / PLAYER_FACE_GRID_SIZE),
  };
}

export function getPlayerPhotoPortraitPoolSize() {
  return PLAYER_FACE_COUNT;
}

export function isPlayerPortraitUnlocked(age: number) {
  return Number.isFinite(age) && age >= 16;
}

