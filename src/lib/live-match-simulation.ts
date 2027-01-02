import { getBroadcastPlayerMotion, LIVE_ACTION_RELEASE_PROGRESS } from "@/lib/stadium-broadcast";
import type { BroadcastActionMotion, BroadcastPlayerMotion } from "@/lib/stadium-broadcast";

export const LIVE_SIMULATION_STEP_SECONDS = 1 / 20;
// A match segment advances 15 game minutes. At 1× that segment plays over
// 15 real seconds, giving each pass, run and restart time to read clearly.
export const LIVE_MATCH_SEQUENCE_SECONDS = 15;
export const LIVE_MATCH_ACTION_SECONDS = LIVE_MATCH_SEQUENCE_SECONDS - 0.6;
const playbackSchedules = new WeakMap<readonly object[], { weights: number[]; total: number }>();

/** Allocate more screen time to longer deliveries and set pieces. The same
 * schedule drives each camera, including when playback is paused or sped up. */
export function getLivePlaybackAction<T extends { type: string; x: number; y: number; targetX: number; targetY: number }>(actions: readonly T[], progress: number) {
  if (!actions.length) return { action: undefined, index: -1, progress: 0 };
  let schedule = playbackSchedules.get(actions);
  if (!schedule) {
  const weights = actions.map(action => {
    const distance = Math.hypot((action.targetX - action.x) * 1.05, (action.targetY - action.y) * 1.0625);
    const setup = action.type === "corner" || action.type === "free-kick" ? 1.8
      : action.type === "kickoff" || action.type === "goal-kick" || action.type === "throw-in" ? 1.4
      : action.type === "shot" ? 1.3 : action.type === "carry" ? 1.15 : 1;
    return setup + Math.min(1.8, distance / 24);
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  schedule = { weights, total };
  playbackSchedules.set(actions, schedule);
  }
  const { weights, total } = schedule;
  const elapsed = clamp(progress, 0, 1) * total;
  let start = 0;
  for (let index = 0; index < actions.length; index++) {
    const end = start + weights[index];
    if (elapsed < end || index === actions.length - 1) {
      return { action: actions[index], index, progress: clamp((elapsed - start) / weights[index], 0, 1) };
    }
    start = end;
  }
  return { action: actions[actions.length - 1], index: actions.length - 1, progress: 1 };
}

export type LiveSimulationPlaybackClock = { actionSignature: string; elapsed: number; remainder: number };

/** Scale a render-frame delta only while the match or a replay is running. */
export function getLiveSimulationFrameDelta(frameDelta: number, matchSpeed: number, isPlaying: boolean) {
  if (!isPlaying) return 0;
  const boundedFrameDelta = clamp(frameDelta, 0, 0.1);
  const boundedSpeed = clamp(matchSpeed, 1, 16);
  return boundedFrameDelta * boundedSpeed;
}

/** Keep the current highlight time when tactics or layout change mid-action. */
export function resumeLiveSimulationPlaybackClock(
  previous: LiveSimulationPlaybackClock | null,
  actionSignature: string,
): LiveSimulationPlaybackClock {
  return previous?.actionSignature === actionSignature
    ? previous
    : { actionSignature, elapsed: 0, remainder: 0 };
}
// Keep each player model and its boots inside the painted touchlines.
const PLAYER_PITCH_LIMIT_X = 51.7;
const PLAYER_PITCH_LIMIT_Z = 33.2;

export type LiveSimulationPlayer = BroadcastPlayerMotion & {
  phaseBases?: Record<"attack" | "transition" | "defence", { baseX: number; baseZ: number }>;
  pace?: number;
  stamina?: number;
  condition?: number;
  role?: string;
};

export type LiveSimulationPlayerState = {
  id: string;
  clubId: string;
  position: BroadcastPlayerMotion["position"];
  x: number;
  z: number;
  vx: number;
  vz: number;
  energy: number;
};

export type LiveSimulationState = {
  players: Record<string, LiveSimulationPlayerState>;
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  activeActionId: string | null;
  actionStart: { x: number; z: number };
  possessionPlayerId: string | null;
  possessionClubId: string | null;
  transitionActionId?: string | null;
  transitionAttackClubId?: string | null;
  transitionLosingClubId?: string | null;
};

export type LiveSimulationBallStart = { x: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const smoothstep = (value: number, min: number, max: number) => {
  const amount = clamp((value - min) / Math.max(0.0001, max - min), 0, 1);
  return amount * amount * (3 - 2 * amount);
};

export function broadcastPitchPoint(x: number, y: number) {
  return {
    x: (clamp(x, 0, 100) - 50) * 1.05,
    z: (clamp(y, 0, 64) - 32) * 1.0625,
  };
}

export function createLiveSimulationState(players: LiveSimulationPlayer[], ballStart?: LiveSimulationBallStart, previous?: LiveSimulationState, restartAtBallStart = false): LiveSimulationState {
  const restartBall = ballStart ? broadcastPitchPoint(ballStart.x, ballStart.y) : null;
  // Keep the live ball, including its height and velocity, across each
  // broadcast segment. Only a genuine restart should reset it to a marked
  // location; otherwise the previous code snapped it to the next action's
  // planned origin every 15 minutes and made open play look like a loop.
  const continueBall = previous && !restartAtBallStart ? previous.ball : null;
  const ball = continueBall ?? (restartBall
    ? { ...restartBall, y: 0.34, vx: 0, vy: 0, vz: 0 }
    : { x: 0, y: 0.34, z: 0, vx: 0, vy: 0, vz: 0 });
  const continuingPossession = previous && !restartAtBallStart;
  return {
    players: Object.fromEntries(players.map((player) => [player.id, {
      id: player.id,
      clubId: player.clubId,
      position: player.position,
      x: clamp(previous?.players[player.id]?.x ?? player.baseX, -PLAYER_PITCH_LIMIT_X, PLAYER_PITCH_LIMIT_X),
      z: clamp(previous?.players[player.id]?.z ?? player.baseZ, -PLAYER_PITCH_LIMIT_Z, PLAYER_PITCH_LIMIT_Z),
      vx: previous?.players[player.id]?.vx ?? 0,
      vz: previous?.players[player.id]?.vz ?? 0,
      energy: clamp(previous?.players[player.id]?.energy ?? player.condition ?? 100, 0, 100),
    }])),
    // The Three.js pitch is at world y=0.22 and the ball radius is 0.12m.
    // Keep the centre above the turf so ground passes are visible instead of
    // being clipped by the grass plane.
    ball: { ...ball },
    activeActionId: null,
    actionStart: { x: ball.x, z: ball.z },
    possessionPlayerId: continuingPossession ? previous.possessionPlayerId : null,
    possessionClubId: continuingPossession ? previous.possessionClubId : null,
    transitionActionId: continuingPossession ? previous.transitionActionId : null,
    transitionAttackClubId: continuingPossession ? previous.transitionAttackClubId : null,
    transitionLosingClubId: continuingPossession ? previous.transitionLosingClubId : null,
  };
}

function approachVelocity(current: number, desired: number, maxChange: number) {
  return current + clamp(desired - current, -maxChange, maxChange);
}

function cappedVelocity(dx: number, dz: number, response: number, maxSpeed: number) {
  const x = dx * response;
  const z = dz * response;
  const speed = Math.hypot(x, z);
  if (speed <= maxSpeed || speed === 0) return { x, z };
  return { x: x / speed * maxSpeed, z: z / speed * maxSpeed };
}

function playerTopSpeed(player: LiveSimulationPlayer, energy = 100) {
  const positionSpeed = player.position === "GK" ? 5.3 : player.position === "DEF" ? 6.7 : player.position === "MID" ? 7.1 : 7.35;
  const pace = clamp(player.pace ?? 58, 20, 99);
  const stamina = clamp(player.stamina ?? 58, 20, 99);
  const condition = clamp(player.condition ?? 100, 20, 100);
  const matchEnergy = 0.68 + clamp(energy, 0, 100) / 312.5;
  return positionSpeed * (0.8 + pace / 250) * (0.86 + stamina / 750) * (0.74 + condition / 385) * matchEnergy;
}

type PressingRole = NonNullable<BroadcastPlayerMotion["pressingRole"]>;

function assignPressingRoles(
  players: LiveSimulationPlayer[],
  state: LiveSimulationState,
  action: BroadcastActionMotion | undefined,
  transitionActive: boolean,
  transitionLosingClubId: string | null,
) {
  const roles = new Map<string, PressingRole>();
  if (!action) return roles;

  const source = broadcastPitchPoint(action.x, action.y);
  for (const clubId of new Set(players.map((player) => player.clubId).filter((id) => id !== action.clubId))) {
    const defenders = players.filter((player) => player.clubId === clubId && player.position !== "GK");
    if (!defenders.length) continue;
    defenders.forEach((player) => roles.set(player.id, "hold"));

    const exemplar = defenders[0];
    const plan = exemplar.tacticalPhasePlan;
    const offBall = plan?.offBall ?? (exemplar.style === "High press" ? "High press" : exemplar.style === "Counter attack" ? "Low block" : "Mid block");
    const transition = plan?.transition ?? (exemplar.style === "Counter attack" ? "Counter-attack" : "Regroup");
    const isGoalKick = action.type === "goal-kick";
    const losingTeamTransition = transitionActive && transitionLosingClubId === clubId;
    let pressers = 0;
    let maximumRange = 0;
    let favorFrontPlayers = false;

    const targetedPress = defenders.some(player => player.pressTargetIds?.includes(action.playerId));
    if (targetedPress && Math.hypot(state.ball.x - source.x, state.ball.z - source.z) < 12) {
      pressers = 2;
      maximumRange = 32;
    } else if (losingTeamTransition) {
      if (transition === "Counter-press") {
        pressers = 3;
        maximumRange = 52;
        favorFrontPlayers = true;
      } else if (transition === "Regroup" || transition === "Hold shape" || transition === "Counter-attack") {
        // These transitions deliberately recover a compact block. A team set
        // to counter must leave its forwards available to break after a regain.
        continue;
      } else {
        pressers = 1;
        maximumRange = 24;
      }
    } else if (offBall === "High press") {
      pressers = 3;
      maximumRange = 52;
      favorFrontPlayers = true;
    } else if (offBall === "Press on goal kicks" && isGoalKick) {
      pressers = 4;
      maximumRange = 58;
      favorFrontPlayers = true;
    } else if (offBall === "Mid block") {
      pressers = 2;
      maximumRange = 34;
      favorFrontPlayers = true;
    } else if (offBall === "Force play wide") {
      pressers = 2;
      maximumRange = 28;
    } else if (offBall === "Protect the centre") {
      pressers = 1;
      maximumRange = 22;
    } else if (offBall === "Press on goal kicks") {
      pressers = 1;
      maximumRange = 18;
    } else if (offBall === "Low block") {
      pressers = 1;
      maximumRange = 13;
    }

    if (action.type === "kickoff" || action.type === "corner" || action.type === "throw-in" || action.type === "free-kick") {
      pressers = 0;
    }
    if (!pressers) continue;

    const laneEnd = broadcastPitchPoint(action.targetX, action.targetY);
    const ranked = defenders.map((player) => {
      const position = state.players[player.id] ?? { x: player.baseX, z: player.baseZ };
      const distance = Math.hypot(position.x - state.ball.x, position.z - state.ball.z);
      const roleBias = favorFrontPlayers ? player.position === "FWD" ? 4 : player.position === "MID" ? 2 : 0 : 0;
      const laneX = laneEnd.x - source.x;
      const laneZ = laneEnd.z - source.z;
      const laneLengthSquared = laneX * laneX + laneZ * laneZ;
      const projection = laneLengthSquared > 0.001
        ? clamp(((position.x - source.x) * laneX + (position.z - source.z) * laneZ) / laneLengthSquared, 0, 1)
        : 0;
      const laneDistance = Math.hypot(position.x - (source.x + laneX * projection), position.z - (source.z + laneZ * projection));
      return { player, distance, laneDistance, rank: distance - roleBias };
    }).filter((item) => item.distance <= maximumRange).sort((first, second) => first.rank - second.rank);
    const primary = ranked[0];
    if (!primary) continue;
    roles.set(primary.player.id, "primary");
    // The first defender pressures the carrier. The next wave positions on
    // the likely pass lane, giving a coordinated press a chance to screen an
    // outlet instead of sending every player toward the same point.
    ranked.filter((item) => item.player.id !== primary.player.id)
      .sort((first, second) => first.laneDistance + first.distance * 0.12 - (second.laneDistance + second.distance * 0.12))
      .slice(0, Math.max(0, pressers - 1))
      .forEach(({ player }) => roles.set(player.id, "cover"));
  }
  return roles;
}

/** One deterministic physics tick for the current saved action and all 22 players. */
export function stepLiveSimulation(
  state: LiveSimulationState,
  players: LiveSimulationPlayer[],
  action: BroadcastActionMotion | undefined,
  actionProgress: number,
  deltaSeconds = LIVE_SIMULATION_STEP_SECONDS,
  settle = 0,
): LiveSimulationState {
  const dt = clamp(deltaSeconds, 0, 0.1);
  if (dt === 0) return state;
  const progress = clamp(actionProgress, 0, 1);
  const newAction = action?.playerId && action.id !== state.activeActionId;
  const transitionStarted = Boolean(newAction && action && state.possessionClubId && state.possessionClubId !== action.clubId);
  const transitionActionId = transitionStarted ? action!.id ?? null
    : !newAction && action?.id && action.id === state.transitionActionId ? state.transitionActionId : null;
  const transitionAttackClubId = transitionStarted ? action!.clubId : transitionActionId ? state.transitionAttackClubId : null;
  const transitionLosingClubId = transitionStarted ? state.possessionClubId ?? null : transitionActionId ? state.transitionLosingClubId ?? null : null;
  const transitionActive = Boolean(transitionActionId && action && actionProgress <= 0.32);
  const pressingRoles = assignPressingRoles(players, state, action, transitionActive, transitionLosingClubId);
  const isKickoff = action?.type === "kickoff";
  const isRestart = action?.isPenalty === true || action?.type === "corner" || action?.type === "throw-in" || action?.type === "free-kick" || action?.type === "goal-kick";
  // The ball is dead between passages. A restart deliberately begins from the
  // marked touchline/foul location instead of continuing a previous move.
  const actionStart = newAction
    ? (isRestart || isKickoff) && action ? broadcastPitchPoint(action.x, action.y) : { x: state.ball.x, z: state.ball.z }
    : state.actionStart;
  const movementTargets = new Map<string, { x: number; z: number }>();
  for (const player of players) {
    const phase = transitionActive ? "transition" : action?.clubId === player.clubId ? "attack" : "defence";
    const base = action && !isRestart && !isKickoff ? player.phaseBases?.[phase] : undefined;
    const target = action
      ? getBroadcastPlayerMotion({ ...player, ...base, ...(pressingRoles.has(player.id) ? { pressingRole: pressingRoles.get(player.id) } : {}) }, action, progress, settle, player.clubId === transitionAttackClubId && transitionActive ? "attacking" : player.clubId === transitionLosingClubId && transitionActive ? "defending" : null)
      : { x: player.baseX, z: player.baseZ };
    const marked = player.markPlayerId ? state.players[player.markPlayerId] : undefined;
    const marking = marked && marked.clubId !== player.clubId && action && action.clubId !== player.clubId && !isRestart && !isKickoff;
    const goalSide = player.attacksRight ? -1 : 1;
    movementTargets.set(player.id, marking ? {
      x: clamp(target.x * 0.28 + (marked.x + goalSide * 2) * 0.72, -PLAYER_PITCH_LIMIT_X, PLAYER_PITCH_LIMIT_X),
      z: clamp(target.z * 0.28 + marked.z * 0.72 + (player.forceFoot === "Left" ? goalSide * 1.2 : player.forceFoot === "Right" ? -goalSide * 1.2 : 0), -PLAYER_PITCH_LIMIT_Z, PLAYER_PITCH_LIMIT_Z),
    } : target);
  }
  // Defenders move as a unit when the opponent has the ball. Independent
  // ball-chasing targets made full-backs and centre-backs split into uneven
  // lines, especially when the pressing trigger differed by player. Keep the
  // shared line depth, while allowing the designated presser a small step out.
  const defensiveLineX = new Map<string, number>();
  if (action) {
    for (const clubId of new Set(players.map((player) => player.clubId).filter((id) => id !== action.clubId))) {
      const defenders = players.filter((player) => player.clubId === clubId && player.position === "DEF");
      if (!defenders.length) continue;
      const lineX = defenders.reduce((total, player) => total + (movementTargets.get(player.id)?.x ?? player.baseX), 0) / defenders.length;
      for (const defender of defenders) defensiveLineX.set(defender.id, lineX);
    }
  }
  const nextPlayers: Record<string, LiveSimulationPlayerState> = {};
  const movementPlans = new Map<string, {
    player: LiveSimulationPlayer;
    current: LiveSimulationPlayerState;
    desired: { x: number; z: number };
  }>();

  for (const player of players) {
    const current = state.players[player.id] ?? {
      id: player.id, clubId: player.clubId, position: player.position,
      x: player.baseX, z: player.baseZ, vx: 0, vz: 0, energy: clamp(player.condition ?? 100, 0, 100),
    };
    const target = movementTargets.get(player.id) ?? { x: player.baseX, z: player.baseZ };
    const lineX = defensiveLineX.get(player.id);
    const lineOffset = pressingRoles.get(player.id) === "primary" ? clamp(target.x - (lineX ?? target.x), -1.5, 1.5) : 0;
    const isInterceptionTarget = action?.type === "pass" && action.targetPlayerId === player.id && player.clubId !== action.clubId;
    const isNamedTackleTarget = action?.type === "carry" && action.targetPlayerId === player.id && player.clubId !== action.clubId;
    const movementTarget = lineX === undefined || isInterceptionTarget || isNamedTackleTarget || player.markPlayerId ? target : { ...target, x: lineX + lineOffset };
    const desired = cappedVelocity(movementTarget.x - current.x, movementTarget.z - current.z, 3.6, playerTopSpeed(player, current.energy));
    const acceleration = 20 * dt * (0.82 + clamp(current.energy, 0, 100) / 555);
    const vx = approachVelocity(current.vx, desired.x, acceleration);
    const vz = approachVelocity(current.vz, desired.z, acceleration);
    movementPlans.set(player.id, { player, current, desired });
    // Project the ordinary acceleration-limited movement first. Nearby
    // players can then steer away before the next position is committed.
    nextPlayers[player.id] = {
      id: player.id,
      clubId: player.clubId,
      position: player.position,
      x: clamp(current.x + vx * dt, -PLAYER_PITCH_LIMIT_X, PLAYER_PITCH_LIMIT_X),
      z: clamp(current.z + vz * dt, -PLAYER_PITCH_LIMIT_Z, PLAYER_PITCH_LIMIT_Z),
      vx,
      vz,
      energy: current.energy,
    };
  }

  // Treat nearby players as a soft collision-avoidance problem. The projected
  // positions are used to steer their velocities apart on this tick; their
  // positions are never teleported to resolve a collision. Teammates keep
  // more room for support runs, while opponents may close enough to contest
  // the ball naturally.
  const avoidance = new Map<string, { x: number; z: number }>();
  const movedPlayers = Object.values(nextPlayers);
  for (let index = 0; index < movedPlayers.length; index += 1) {
    for (let otherIndex = index + 1; otherIndex < movedPlayers.length; otherIndex += 1) {
      const first = movedPlayers[index];
      const second = movedPlayers[otherIndex];
      const dx = second.x - first.x;
      const dz = second.z - first.z;
      const distance = Math.hypot(dx, dz);
      const sameTeam = first.clubId === second.clubId;
      const preferredDistance = sameTeam ? 1.12 : 0.72;
      const avoidanceRadius = preferredDistance + (sameTeam ? 0.72 : 0.48);
      if (distance >= avoidanceRadius) continue;
      const angle = distance > 0.001 ? Math.atan2(dz, dx) : ((index * 17 + otherIndex * 31) % 360) * Math.PI / 180;
      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      const compression = clamp((avoidanceRadius - distance) / Math.max(0.01, avoidanceRadius - preferredDistance), 0, 1);
      const firstPlan = movementPlans.get(first.id);
      const secondPlan = movementPlans.get(second.id);
      const closingSpeed = firstPlan && secondPlan
        ? Math.max(0, -((secondPlan.current.vx - firstPlan.current.vx) * nx + (secondPlan.current.vz - firstPlan.current.vz) * nz))
        : 0;
      const steeringSpeed = Math.min(3.2, 2.25 * compression + closingSpeed * 0.55);
      const firstAvoidance = avoidance.get(first.id) ?? { x: 0, z: 0 };
      const secondAvoidance = avoidance.get(second.id) ?? { x: 0, z: 0 };
      firstAvoidance.x -= nx * steeringSpeed;
      firstAvoidance.z -= nz * steeringSpeed;
      secondAvoidance.x += nx * steeringSpeed;
      secondAvoidance.z += nz * steeringSpeed;
      avoidance.set(first.id, firstAvoidance);
      avoidance.set(second.id, secondAvoidance);
    }
  }

  // Re-run the same acceleration-limited integration with the avoidance
  // steering included. This keeps separation continuous at the fixed step
  // rate and leaves the pitch-bound clamps as the final authority.
  for (const [playerId, plan] of movementPlans) {
    const current = plan.current;
    const avoid = avoidance.get(playerId) ?? { x: 0, z: 0 };
    const maxSpeed = playerTopSpeed(plan.player, current.energy);
    const preferred = cappedVelocity(plan.desired.x + avoid.x, plan.desired.z + avoid.z, 1, maxSpeed);
    const acceleration = 20 * dt * (0.82 + clamp(current.energy, 0, 100) / 555);
    const vx = approachVelocity(current.vx, preferred.x, acceleration);
    const vz = approachVelocity(current.vz, preferred.z, acceleration);
    const speed = Math.hypot(vx, vz);
    const effort = clamp((speed - 1.25) / Math.max(0.1, maxSpeed - 1.25), 0, 1);
    const pressingLoad = pressingRoles.has(playerId) ? 1.1 : 1;
    const endurance = 1.12 - clamp(plan.player.stamina ?? 58, 20, 99) / 500;
    const energy = clamp(current.energy - dt * (0.16 + effort * 0.48) * endurance * pressingLoad, 0, 100);
    nextPlayers[playerId] = {
      id: plan.player.id,
      clubId: plan.player.clubId,
      position: plan.player.position,
      x: clamp(current.x + vx * dt, -PLAYER_PITCH_LIMIT_X, PLAYER_PITCH_LIMIT_X),
      z: clamp(current.z + vz * dt, -PLAYER_PITCH_LIMIT_Z, PLAYER_PITCH_LIMIT_Z),
      vx,
      vz,
      energy,
    };
  }

  let ballTarget = { x: state.ball.x, z: state.ball.z };
  let possessionPlayerId: string | null = null;
  let possessionClubId: string | null = null;
  let ballMaxSpeed = 0;
  let ballHeight = 0.34;
  if (action) {
    const endpoint = broadcastPitchPoint(action.targetX, action.targetY);
    const travel = action.type === "carry"
      ? smoothstep(progress, 0.06, 1)
      : smoothstep(progress, LIVE_ACTION_RELEASE_PROGRESS, 1);
    const pathX = endpoint.x - actionStart.x;
    const pathZ = endpoint.z - actionStart.z;
    const pathLength = Math.hypot(pathX, pathZ);
    if (action.type === "carry") {
      const carrier = nextPlayers[action.playerId];
      const source = players.find((player) => player.id === action.playerId);
      if (carrier && source) {
        const speed = Math.hypot(carrier.vx, carrier.vz);
        // A carry can begin from a standing touch, so the player's attacking
        // direction is not always the direction of the dribble (for example,
        // when they turn back or move across the pitch). Use the planned run
        // until the body has built enough speed for its live velocity to lead.
        const directionLength = pathLength > 0.01 ? pathLength : 1;
        const directionX = speed > 0.7 ? carrier.vx / speed : pathX / directionLength;
        const directionZ = speed > 0.7 ? carrier.vz / speed : pathZ / directionLength;
        ballTarget = { x: carrier.x + directionX * 0.4, z: carrier.z + directionZ * 0.4 };
        possessionPlayerId = source.id;
        possessionClubId = source.clubId;
      }
      ballMaxSpeed = 10;
    } else {
      const identity = action.id ?? `${action.playerId}:${action.x}:${action.y}:${action.targetX}:${action.targetY}`;
      const identitySeed = [...identity].reduce((seed, character) => (Math.imul(seed, 33) + character.charCodeAt(0)) | 0, 5381);
      const curveDirection = identitySeed % 2 === 0 ? 1 : -1;
      // Keep repeatable match replays, but give each passage its own flight
      // shape: some deliveries bend early, others late; long passes can stay
      // low or travel as a deliberate clipped ball.
      const arcExponent = 0.78 + ((identitySeed >>> 2) % 6) * 0.09;
      const curveProgress = Math.pow(travel, arcExponent);
      const curveStrength = action.type === "corner" ? clamp(pathLength * 0.055, 1.1, 2.8)
        : action.type === "free-kick" ? clamp(pathLength * 0.035, 0.45, 1.8)
          : action.type === "shot" ? clamp(pathLength * 0.012, 0.2, 0.65)
            : action.type === "throw-in" ? clamp(pathLength * 0.018, 0.15, 0.7)
              : action.type === "pass" || isKickoff ? 0 : clamp(pathLength * 0.014, 0.12, 0.8);
      const curve = Math.sin(Math.PI * curveProgress) * curveStrength * curveDirection;
      const normalX = pathLength > 0.01 ? -pathZ / pathLength : 0;
      const normalZ = pathLength > 0.01 ? pathX / pathLength : 0;
      // A deflected effort first travels toward the goal mouth, then redirects
      // across the line to the corner flag instead of flying straight at it.
      const deflectionPoint = action.type === "shot" && action.shotOutcome === "deflected"
        ? broadcastPitchPoint(action.targetX, 32)
        : undefined;
      const approachProgress = deflectionPoint ? smoothstep(travel, 0, 0.76) : travel;
      const redirectProgress = deflectionPoint ? smoothstep(travel, 0.72, 0.98) : 0;
      const approachX = actionStart.x + ((deflectionPoint?.x ?? endpoint.x) - actionStart.x) * approachProgress;
      const approachZ = actionStart.z + ((deflectionPoint?.z ?? endpoint.z) - actionStart.z) * approachProgress;
      ballTarget = {
        x: approachX + (endpoint.x - approachX) * redirectProgress + normalX * curve,
        z: approachZ + (endpoint.z - approachZ) * redirectProgress + normalZ * curve,
      };
      ballMaxSpeed = action.type === "shot" ? 39 : action.type === "corner" ? 26 : action.type === "throw-in" ? 18 : action.type === "free-kick" ? 30 : pathLength > 20 ? 23 : 17;
      const passer = players.find((player) => player.id === action.playerId);
      const longBallIntent = passer?.tacticalPhasePlan?.onBall === "Direct play"
        || passer?.tacticalPhasePlan?.onBall === "Switch play early"
        || (passer?.tacticalPhasePlan?.transition === "Counter-attack" && pathLength > 24);
      // Keep routine circulation on the grass. Lofted passes are reserved for
      // tactics that call for direct or cross-field play, not a random arc on
      // every long enough passage.
      const clippedPass = (action.type === "pass" || action.type === "goal-kick" || isKickoff) && pathLength > 24 && longBallIntent && ((identitySeed >>> 1) & 1) === 1;
      const lift = action.type === "shot" ? 0.48 + ((identitySeed >>> 1) % 5) * 0.11
        : action.type === "corner" ? 1.25 + ((identitySeed >>> 1) % 5) * 0.12
          : action.type === "throw-in" ? 0.9 + ((identitySeed >>> 1) % 4) * 0.12
            : action.type === "free-kick" ? 0.58 + ((identitySeed >>> 1) % 5) * 0.12
              : clippedPass ? 0.3 + ((identitySeed >>> 1) % 3) * 0.08 : 0.025;
      ballHeight = 0.34 + Math.sin(Math.PI * curveProgress) * lift;
      if ((action.type === "pass" || isKickoff || isRestart) && progress >= 0.92 && action.targetPlayerId) {
        possessionPlayerId = action.targetPlayerId;
        possessionClubId = action.clubId;
      }

      // Keep open-play touches joined to the player who is about to play them.
      // Previously a pass or shot animation could wind up several metres from
      // the ball because the ball waited at the planned action origin while
      // the player was still moving into position. The ball now settles at
      // the taker's feet during the run-up and leaves only at the contact beat.
      const isGroundedTouch = action.type === "pass" || action.type === "shot" || isKickoff
        || action.type === "corner" || action.type === "throw-in" || action.type === "free-kick" || action.type === "goal-kick";
      if (isGroundedTouch && progress < LIVE_ACTION_RELEASE_PROGRESS) {
        const taker = nextPlayers[action.playerId];
        // The run-up and leg swing must not move the ball before contact.
        // Earlier, anchoring it to the taker's moving foot made it drift on
        // kick-off and gave every pass a small, visible pre-strike roll.
        // Hold it at the saved action start and award control only once the
        // taker is actually close enough to play it.
        ballTarget = actionStart;
        ballHeight = 0.34;
        ballMaxSpeed = 0;
        if (taker && Math.hypot(taker.x - actionStart.x, taker.z - actionStart.z) <= 1.25) {
          possessionPlayerId = taker.id;
          possessionClubId = taker.clubId;
        }
      }
    }
  }

  // A completed pass should arrive at the receiver's feet and slow into a
  // controlled touch. Previously the ball kept following its abstract spline
  // even after the receiver had supposedly taken possession, which looked
  // like an airborne ball with no player in control.
  const isReceivingAction = action && (action.type === "pass" || isKickoff || isRestart)
    && action.targetPlayerId && progress >= 0.86;
  if (isReceivingAction && action) {
    const receiver = nextPlayers[action.targetPlayerId!];
    const receiverSource = players.find((player) => player.id === action.targetPlayerId);
    if (receiver && receiverSource) {
      const meetBall = smoothstep(progress, 0.86, 1);
      const controlledPoint = { x: receiver.x + (receiverSource.attacksRight ? 0.28 : -0.28), z: receiver.z };
      ballTarget = {
        x: ballTarget.x + (controlledPoint.x - ballTarget.x) * meetBall,
        z: ballTarget.z + (controlledPoint.z - ballTarget.z) * meetBall,
      };
      ballHeight = 0.34;
      const interceptionControlSpeed = receiverSource.clubId === action.clubId ? 2.2 : 7;
      ballMaxSpeed = Math.min(ballMaxSpeed, progress >= 0.92 ? interceptionControlSpeed : 8);
      if (progress >= 0.92) {
        possessionPlayerId = receiver.id;
        possessionClubId = receiver.clubId;
      }
    }
  }

  // The defending player named on a challenged carry takes control when they
  // reach the duel. This makes the clean-tackle action itself transfer the
  // ball at contact; the next saved counter-carry then starts at that touch.
  if (action?.type === "carry" && action.targetPlayerId && progress >= 0.92) {
    const tackler = nextPlayers[action.targetPlayerId];
    const tacklerSource = players.find((player) => player.id === action.targetPlayerId);
    if (tackler && tacklerSource && tacklerSource.clubId !== action.clubId) {
      ballTarget = {
        x: tackler.x + (tacklerSource.attacksRight ? 0.28 : -0.28),
        z: tackler.z,
      };
      ballHeight = 0.34;
      ballMaxSpeed = Math.min(ballMaxSpeed, 2.2);
      possessionPlayerId = tackler.id;
      possessionClubId = tackler.clubId;
    }
  }

  // On-target efforts marked as saved finish at the keeper's feet. The keeper
  // still has to get across in the normal acceleration-limited simulation;
  // this only resolves control once the shot reaches the keeper late in flight.
  if (action?.type === "shot" && action.shotOutcome === "saved" && action.goalkeeperId && progress >= 0.76) {
    const goalkeeper = nextPlayers[action.goalkeeperId];
    const goalkeeperSource = players.find((player) => player.id === action.goalkeeperId);
    if (goalkeeper && goalkeeperSource) {
      const gather = smoothstep(progress, 0.76, 0.98);
      const controlledPoint = {
        x: goalkeeper.x + (goalkeeperSource.attacksRight ? 0.34 : -0.34),
        z: goalkeeper.z,
      };
      ballTarget = {
        x: ballTarget.x + (controlledPoint.x - ballTarget.x) * gather,
        z: ballTarget.z + (controlledPoint.z - ballTarget.z) * gather,
      };
      ballHeight = 0.34;
      ballMaxSpeed = Math.min(ballMaxSpeed, progress >= 0.94 ? 2.2 : 9);
      if (progress >= 0.94) {
        possessionPlayerId = goalkeeper.id;
        possessionClubId = goalkeeper.clubId;
      }
    }
  }

  // A parried effort stays live. The ball deflects back into the area, where
  // the named nearest player can reach it and take control before the saved
  // recovery carry begins. This keeps the keeper save and second ball in one
  // continuous, seeded passage.
  if (action?.type === "shot" && action.shotOutcome === "rebound"
    && action.reboundPlayerId && action.reboundX !== undefined && action.reboundY !== undefined) {
    const looseBall = broadcastPitchPoint(action.reboundX, action.reboundY);
    const parry = smoothstep(progress, 0.7, 0.94);
    ballTarget = {
      x: ballTarget.x + (looseBall.x - ballTarget.x) * parry,
      z: ballTarget.z + (looseBall.z - ballTarget.z) * parry,
    };
    const bounceProgress = clamp((progress - 0.69) / 0.29, 0, 1);
    ballHeight = 0.34 + Math.sin(Math.PI * bounceProgress) * 0.52;
    ballMaxSpeed = Math.min(ballMaxSpeed, progress >= 0.9 ? 8 : 22);
    if (progress >= 0.9) {
      const rebounder = nextPlayers[action.reboundPlayerId];
      const rebounderSource = players.find((player) => player.id === action.reboundPlayerId);
      if (rebounder && rebounderSource) {
        ballTarget = {
          x: rebounder.x + (rebounderSource.attacksRight ? 0.28 : -0.28),
          z: rebounder.z,
        };
        ballHeight = 0.34;
        ballMaxSpeed = Math.min(ballMaxSpeed, 2.2);
        possessionPlayerId = rebounder.id;
        possessionClubId = rebounder.clubId;
      }
    }
  }

  const ballDesired = cappedVelocity(ballTarget.x - state.ball.x, ballTarget.z - state.ball.z, 9, ballMaxSpeed);
  const ballAcceleration = 92 * dt;
  const ballVx = approachVelocity(state.ball.vx, ballDesired.x, ballAcceleration);
  const ballVz = approachVelocity(state.ball.vz, ballDesired.z, ballAcceleration);
  const waitingForContact = Boolean(action && action.type !== "carry" && progress < LIVE_ACTION_RELEASE_PROGRESS);
  const ball = waitingForContact ? {
    x: ballTarget.x,
    y: ballHeight,
    z: ballTarget.z,
    vx: 0,
    vy: 0,
    vz: 0,
  } : {
    x: clamp(state.ball.x + ballVx * dt, -52.3, 52.3),
    y: ballHeight,
    z: clamp(state.ball.z + ballVz * dt, -33.7, 33.7),
    vx: ballVx,
    vy: 0,
    vz: ballVz,
  };

  return {
    players: nextPlayers,
    ball,
    activeActionId: action?.id ?? null,
    // Preserve the original grounded touch point during the run-up so the
    // ball starts its pass or shot from the same place the manager saw it.
    actionStart,
    possessionPlayerId,
    possessionClubId,
    transitionActionId,
    transitionAttackClubId,
    transitionLosingClubId,
  };
}

/** Blend fixed simulation steps to the browser's render cadence. */
export function interpolateLiveSimulation(previous: LiveSimulationState, current: LiveSimulationState, alpha: number): LiveSimulationState {
  const amount = clamp(alpha, 0, 1);
  const players: Record<string, LiveSimulationPlayerState> = {};
  for (const [id, player] of Object.entries(current.players)) {
    const before = previous.players[id] ?? player;
    players[id] = {
      ...player,
      x: before.x + (player.x - before.x) * amount,
      z: before.z + (player.z - before.z) * amount,
      vx: before.vx + (player.vx - before.vx) * amount,
      vz: before.vz + (player.vz - before.vz) * amount,
    };
  }
  return {
    ...current,
    players,
    ball: {
      x: previous.ball.x + (current.ball.x - previous.ball.x) * amount,
      y: previous.ball.y + (current.ball.y - previous.ball.y) * amount,
      z: previous.ball.z + (current.ball.z - previous.ball.z) * amount,
      vx: previous.ball.vx + (current.ball.vx - previous.ball.vx) * amount,
      vy: previous.ball.vy + (current.ball.vy - previous.ball.vy) * amount,
      vz: previous.ball.vz + (current.ball.vz - previous.ball.vz) * amount,
    },
  };
}
