import { getBroadcastPlayerMotion } from "@/lib/stadium-broadcast";
import type { BroadcastActionMotion, BroadcastPlayerMotion } from "@/lib/stadium-broadcast";

export const LIVE_SIMULATION_STEP_SECONDS = 1 / 20;
// A match segment advances 15 game minutes. At 1× that segment plays over
// 15 real seconds, giving each pass, run and restart time to read clearly.
export const LIVE_MATCH_SEQUENCE_SECONDS = 15;
export const LIVE_MATCH_ACTION_SECONDS = LIVE_MATCH_SEQUENCE_SECONDS - 0.6;
// Keep each player model and its boots inside the painted touchlines.
const PLAYER_PITCH_LIMIT_X = 51.7;
const PLAYER_PITCH_LIMIT_Z = 33.2;

export type LiveSimulationPlayer = BroadcastPlayerMotion & {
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
};

export type LiveSimulationState = {
  players: Record<string, LiveSimulationPlayerState>;
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  activeActionId: string | null;
  actionStart: { x: number; z: number };
  possessionPlayerId: string | null;
  possessionClubId: string | null;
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

export function createLiveSimulationState(players: LiveSimulationPlayer[], ballStart?: LiveSimulationBallStart): LiveSimulationState {
  const ball = ballStart ? broadcastPitchPoint(ballStart.x, ballStart.y) : { x: 0, z: 0 };
  return {
    players: Object.fromEntries(players.map((player) => [player.id, {
      id: player.id,
      clubId: player.clubId,
      position: player.position,
      x: clamp(player.baseX, -PLAYER_PITCH_LIMIT_X, PLAYER_PITCH_LIMIT_X),
      z: clamp(player.baseZ, -PLAYER_PITCH_LIMIT_Z, PLAYER_PITCH_LIMIT_Z),
      vx: 0,
      vz: 0,
    }])),
    ball: { x: ball.x, y: 0.2, z: ball.z, vx: 0, vy: 0, vz: 0 },
    activeActionId: null,
    actionStart: { x: ball.x, z: ball.z },
    possessionPlayerId: null,
    possessionClubId: null,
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

function playerTopSpeed(player: LiveSimulationPlayer) {
  const positionSpeed = player.position === "GK" ? 5.3 : player.position === "DEF" ? 6.7 : player.position === "MID" ? 7.1 : 7.35;
  const pace = clamp(player.pace ?? 58, 20, 99);
  const stamina = clamp(player.stamina ?? 58, 20, 99);
  const condition = clamp(player.condition ?? 100, 20, 100);
  return positionSpeed * (0.8 + pace / 250) * (0.86 + stamina / 750) * (0.74 + condition / 385);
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
  const isRestart = action?.type === "corner" || action?.type === "throw-in" || action?.type === "free-kick";
  // The ball is dead between passages. A restart deliberately begins from the
  // marked touchline/foul location instead of continuing a previous move.
  const actionStart = newAction
    ? isRestart && action ? broadcastPitchPoint(action.x, action.y) : { x: state.ball.x, z: state.ball.z }
    : state.actionStart;
  const nextPlayers: Record<string, LiveSimulationPlayerState> = {};

  for (const player of players) {
    const current = state.players[player.id] ?? {
      id: player.id, clubId: player.clubId, position: player.position,
      x: player.baseX, z: player.baseZ, vx: 0, vz: 0,
    };
    const target = action
      ? getBroadcastPlayerMotion(player, action, progress, settle)
      : { x: player.baseX, z: player.baseZ };
    const desired = cappedVelocity(target.x - current.x, target.z - current.z, 3.6, playerTopSpeed(player));
    const acceleration = 20 * dt;
    const vx = approachVelocity(current.vx, desired.x, acceleration);
    const vz = approachVelocity(current.vz, desired.z, acceleration);
    nextPlayers[player.id] = {
      id: player.id,
      clubId: player.clubId,
      position: player.position,
      x: clamp(current.x + vx * dt, -PLAYER_PITCH_LIMIT_X, PLAYER_PITCH_LIMIT_X),
      z: clamp(current.z + vz * dt, -PLAYER_PITCH_LIMIT_Z, PLAYER_PITCH_LIMIT_Z),
      vx,
      vz,
    };
  }

  // Resolve close contacts symmetrically so markers do not occupy the same spot.
  const movedPlayers = Object.values(nextPlayers);
  for (let index = 0; index < movedPlayers.length; index += 1) {
    for (let otherIndex = index + 1; otherIndex < movedPlayers.length; otherIndex += 1) {
      const first = movedPlayers[index];
      const second = movedPlayers[otherIndex];
      const dx = second.x - first.x;
      const dz = second.z - first.z;
      const distance = Math.hypot(dx, dz);
      if (distance >= 1.08) continue;
      const angle = distance > 0.001 ? Math.atan2(dz, dx) : ((index * 17 + otherIndex * 31) % 360) * Math.PI / 180;
      const separation = (1.08 - distance) * 0.5;
      first.x = clamp(first.x - Math.cos(angle) * separation, -PLAYER_PITCH_LIMIT_X, PLAYER_PITCH_LIMIT_X);
      first.z = clamp(first.z - Math.sin(angle) * separation, -PLAYER_PITCH_LIMIT_Z, PLAYER_PITCH_LIMIT_Z);
      second.x = clamp(second.x + Math.cos(angle) * separation, -PLAYER_PITCH_LIMIT_X, PLAYER_PITCH_LIMIT_X);
      second.z = clamp(second.z + Math.sin(angle) * separation, -PLAYER_PITCH_LIMIT_Z, PLAYER_PITCH_LIMIT_Z);
    }
  }

  let ballTarget = { x: state.ball.x, z: state.ball.z };
  let possessionPlayerId: string | null = null;
  let possessionClubId: string | null = null;
  let ballMaxSpeed = 0;
  let ballHeight = 0.2;
  if (action) {
    const endpoint = broadcastPitchPoint(action.targetX, action.targetY);
    const travel = smoothstep(progress, 0.06, 1);
    if (action.type === "carry") {
      const carrier = nextPlayers[action.playerId];
      const source = players.find((player) => player.id === action.playerId);
      if (carrier && source) {
        const speed = Math.hypot(carrier.vx, carrier.vz);
        const directionX = speed > 0.1 ? carrier.vx / speed : source.attacksRight ? 1 : -1;
        const directionZ = speed > 0.1 ? carrier.vz / speed : 0;
        ballTarget = { x: carrier.x + directionX * 0.48, z: carrier.z + directionZ * 0.48 };
        possessionPlayerId = source.id;
        possessionClubId = source.clubId;
      }
      ballMaxSpeed = 10;
    } else {
      ballTarget = {
        x: actionStart.x + (endpoint.x - actionStart.x) * travel,
        z: actionStart.z + (endpoint.z - actionStart.z) * travel,
      };
      ballMaxSpeed = action.type === "shot" ? 39 : action.type === "corner" ? 26 : action.type === "throw-in" ? 18 : action.type === "free-kick" ? 30 : 34;
      const lift = action.type === "shot" ? 0.62 : action.type === "corner" ? 1.55 : action.type === "throw-in" ? 1.1 : action.type === "free-kick" ? 0.85 : 0.2;
      ballHeight = 0.2 + Math.sin(Math.PI * travel) * lift;
      if ((action.type === "pass" || isRestart) && progress >= 0.92 && action.targetPlayerId) {
        possessionPlayerId = action.targetPlayerId;
        possessionClubId = action.clubId;
      }
    }
  }

  const ballDesired = cappedVelocity(ballTarget.x - state.ball.x, ballTarget.z - state.ball.z, 9, ballMaxSpeed);
  const ballAcceleration = 92 * dt;
  const ballVx = approachVelocity(state.ball.vx, ballDesired.x, ballAcceleration);
  const ballVz = approachVelocity(state.ball.vz, ballDesired.z, ballAcceleration);
  const ball = {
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
    actionStart,
    possessionPlayerId,
    possessionClubId,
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
