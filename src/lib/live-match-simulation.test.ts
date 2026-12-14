import assert from "node:assert/strict";
import test from "node:test";
import {
  LIVE_SIMULATION_STEP_SECONDS,
  broadcastPitchPoint,
  createLiveSimulationState,
  getLiveSimulationFrameDelta,
  resumeLiveSimulationPlaybackClock,
  stepLiveSimulation,
} from "./live-match-simulation";
import type { BroadcastActionMotion } from "./stadium-broadcast";
import type { LiveSimulationPlayer } from "./live-match-simulation";

const makePlayers = (): LiveSimulationPlayer[] => Array.from({ length: 22 }, (_, index) => {
  const team = index < 11 ? "home" : "away";
  const teamIndex = index % 11;
  const x = team === "home" ? 12 + teamIndex * 6.5 : 88 - teamIndex * 6.5;
  const y = 5 + (teamIndex % 5) * 12;
  return {
    id: `player-${index}`,
    clubId: team,
    position: teamIndex === 0 ? "GK" : teamIndex < 5 ? "DEF" : teamIndex < 9 ? "MID" : "FWD",
    attacksRight: team === "home",
    baseX: (x - 50) * 1.05,
    baseZ: (y - 32) * 1.0625,
    phase: index * 1.7,
    pace: 52 + (index % 7) * 6,
    stamina: 55 + (index % 5) * 7,
    condition: 100,
  };
});

const passAction: BroadcastActionMotion = {
  id: "fixture-pass-1",
  clubId: "home",
  playerId: "player-5",
  targetPlayerId: "player-8",
  type: "pass",
  x: 45,
  y: 30,
  targetX: 66,
  targetY: 22,
};

test("live match playback respects pause and scales only active frames", () => {
  assert.equal(getLiveSimulationFrameDelta(0.05, 4, false), 0,
    "pausing the manager's match freezes the visual simulation");
  assert.equal(getLiveSimulationFrameDelta(0.05, 1, true), 0.05,
    "normal playback consumes the current frame delta");
  assert.equal(getLiveSimulationFrameDelta(0.05, 4, true), 0.2,
    "higher playback speeds scale the active simulation");
  assert.equal(getLiveSimulationFrameDelta(1, 20, true), 1.6,
    "a slow render frame and invalid speed are bounded before advancing physics");
});

test("live tactical edits and responsive layout changes keep the current playhead", () => {
  const current = { actionSignature: "passage-1", elapsed: 6.425, remainder: 0.0125 };
  assert.deepEqual(resumeLiveSimulationPlaybackClock(current, "passage-1"), current,
    "changing a player's tactical instructions must continue the current match action");
  assert.deepEqual(resumeLiveSimulationPlaybackClock(current, "passage-2"),
    { actionSignature: "passage-2", elapsed: 0, remainder: 0 },
    "a newly generated highlight passage must begin at its own kick-off time");
});

function runPassage() {
  const players = makePlayers();
  let state = createLiveSimulationState(players, { x: passAction.x, y: passAction.y });
  for (let frame = 1; frame <= 80; frame += 1) {
    const progress = frame / 80;
    state = stepLiveSimulation(state, players, passAction, progress, LIVE_SIMULATION_STEP_SECONDS);
  }
  return state;
}

test("fixed-step match movement is deterministic for the same saved action", () => {
  const first = runPassage();
  const second = runPassage();
  assert.deepEqual(first, second);
  assert.equal(Object.keys(first.players).length, 22);
  assert.equal(first.possessionPlayerId, passAction.targetPlayerId);
});

test("both teams hold their kickoff shape until the ball is released", () => {
  const teamSlots = [
    { x: -43, z: 0 },
    { x: -22, z: -21 }, { x: -22, z: -7 }, { x: -22, z: 7 }, { x: -22, z: 21 },
    { x: -7, z: -13 }, { x: -7, z: 0 }, { x: -7, z: 13 },
    { x: 14, z: -13 }, { x: 14, z: 13 }, { x: 0, z: 0 },
  ];
  const players = makePlayers().map((player, index) => {
    const teamIndex = index % 11;
    const slot = teamSlots[teamIndex];
    const attacksRight = player.clubId === "home";
    return {
      ...player,
      attacksRight,
      // Only the home-side striker is on the centre mark; the other striker
      // waits in their own half until the ball is released.
      baseX: attacksRight ? slot.x : teamIndex === 10 ? 10.1 : -slot.x,
      baseZ: slot.z,
    };
  });
  const kickoff: BroadcastActionMotion = {
    ...passAction,
    id: "fixture-kickoff-shape",
    type: "kickoff",
    playerId: "player-10",
    targetPlayerId: "player-6",
    x: 50,
    y: 32,
    targetX: 44,
    targetY: 32,
  };
  let state = createLiveSimulationState(players, { x: 50, y: 32 });

  for (let tick = 0; tick < 80; tick += 1) {
    state = stepLiveSimulation(state, players, kickoff, 0.2, LIVE_SIMULATION_STEP_SECONDS);
  }

  for (const player of players) {
    const current = state.players[player.id];
    assert.ok(Math.abs(current.x - player.baseX) < 0.01, `${player.id} left their starting half before the kick`);
    assert.ok(Math.abs(current.z - player.baseZ) < 0.01, `${player.id} left their starting lane before the kick`);
  }
  assert.ok(Math.hypot(state.ball.x, state.ball.z) < 0.01, "the ball stays on the centre mark until contact");

  for (let tick = 0; tick < 40; tick += 1) {
    state = stepLiveSimulation(state, players, kickoff, 0.6, LIVE_SIMULATION_STEP_SECONDS);
  }
  assert.ok(state.ball.x < -0.1, "the ball travels to the receiver after the taker plays it");
});

test("players and ball remain inside the playing area through long movement", () => {
  const players = makePlayers();
  let state = createLiveSimulationState(players);
  for (let tick = 0; tick < 4000; tick += 1) {
    const progress = (tick % 80) / 80;
    state = stepLiveSimulation(state, players, passAction, progress, LIVE_SIMULATION_STEP_SECONDS);
  }
  for (const player of Object.values(state.players)) {
    assert.ok(player.x >= -52.3 && player.x <= 52.3);
    assert.ok(player.z >= -33.7 && player.z <= 33.7);
    assert.ok(Number.isFinite(player.vx) && Number.isFinite(player.vz));
  }
  assert.ok(state.ball.x >= -52.3 && state.ball.x <= 52.3);
  assert.ok(state.ball.z >= -33.7 && state.ball.z <= 33.7);
  assert.ok(Number.isFinite(state.ball.vx) && Number.isFinite(state.ball.vz));
});

test("ball movement is continuous across action changes", () => {
  const players = makePlayers();
  const nextAction: BroadcastActionMotion = { ...passAction, id: "fixture-carry-2", type: "carry", playerId: "player-8", targetPlayerId: undefined, targetX: 76, targetY: 28 };
  let state = createLiveSimulationState(players, { x: passAction.x, y: passAction.y });
  for (let tick = 1; tick <= 40; tick += 1) state = stepLiveSimulation(state, players, passAction, tick / 40);
  const before = state.ball;
  state = stepLiveSimulation(state, players, nextAction, 0.01);
  const travel = Math.hypot(state.ball.x - before.x, state.ball.z - before.z);
  assert.ok(travel < 2, `ball jumped ${travel.toFixed(2)} metres when the next action began`);
  assert.equal(state.possessionPlayerId, nextAction.playerId);
});

test("open play keeps the live ball across broadcast segments while restarts use the marked spot", () => {
  const players = makePlayers();
  const previous = runPassage();
  const plannedNextAction = { x: 72, y: 12 };
  const continued = createLiveSimulationState(players, plannedNextAction, previous);
  assert.deepEqual(continued.ball, previous.ball, "open play must not snap to the next action's planned origin");
  assert.equal(continued.possessionPlayerId, previous.possessionPlayerId, "the receiving player's control continues through the segment boundary");
  assert.equal(continued.possessionClubId, previous.possessionClubId);

  const restarted = createLiveSimulationState(players, plannedNextAction, previous, true);
  const markedPoint = { x: (plannedNextAction.x - 50) * 1.05, z: (plannedNextAction.y - 32) * 1.0625 };
  assert.equal(restarted.ball.x, markedPoint.x);
  assert.equal(restarted.ball.z, markedPoint.z);
  assert.equal(restarted.ball.y, 0.34);
  assert.equal(restarted.ball.vx, 0);
  assert.equal(restarted.ball.vz, 0);
  assert.equal(restarted.possessionPlayerId, null, "a dead-ball restart clears the previous carrier");
  assert.equal(restarted.possessionClubId, null);
});

test("a short open-play pass stays on the turf and is controlled by its receiver", () => {
  const players = makePlayers();
  const shortPass: BroadcastActionMotion = {
    ...passAction,
    id: "fixture-short-ground-pass",
    x: 45,
    y: 30,
    targetX: 51,
    targetY: 29,
  };
  let state = createLiveSimulationState(players, { x: shortPass.x, y: shortPass.y });
  for (let frame = 1; frame <= 80; frame += 1) {
    state = stepLiveSimulation(state, players, shortPass, frame / 80, LIVE_SIMULATION_STEP_SECONDS);
    assert.ok(state.ball.y <= 0.37, `ordinary pass lifted to ${state.ball.y.toFixed(3)} metres`);
  }

  assert.equal(state.possessionPlayerId, shortPass.targetPlayerId);
  assert.equal(state.ball.y, 0.34, "the ball returns to ground height at the controlled touch");
  assert.ok(Math.hypot(state.ball.vx, state.ball.vz) <= 2.2, "the ball slows as the receiver takes control");
  const receiver = state.players[shortPass.targetPlayerId!];
  const distanceToFoot = Math.hypot(state.ball.x - (receiver.x + 0.28), state.ball.z - receiver.z);
  assert.ok(distanceToFoot < 1.2, `the received ball is ${distanceToFoot.toFixed(2)} metres from the receiver's feet`);
});

test("an intercepted pass reaches the defender who wins possession", () => {
  const players = makePlayers().map((player) => player.id === "player-15"
    ? { ...player, baseX: (65 - 50) * 1.05, baseZ: (20 - 32) * 1.0625 }
    : player.clubId === "away"
      ? {
      ...player,
      tacticalPhasePlan: { onBall: "Patient build-up" as const, offBall: "Low block" as const, transition: "Counter-attack" as const },
      }
      : player);
  const interception: BroadcastActionMotion = {
    ...passAction,
    id: "fixture-pass-intercepted",
    targetPlayerId: "player-15",
    targetX: 58,
    targetY: 25,
  };
  let state = createLiveSimulationState(players, { x: interception.x, y: interception.y });
  for (let frame = 1; frame <= 80; frame += 1) {
    state = stepLiveSimulation(state, players, interception, frame / 80, LIVE_SIMULATION_STEP_SECONDS);
  }

  const interceptor = state.players["player-15"];
  assert.equal(state.possessionPlayerId, "player-15");
  assert.equal(state.possessionClubId, "away", "an interception transfers possession to the defending club");
  assert.equal(state.ball.y, 0.34, "the interception ends with a controlled ball on the turf");
  const interceptionPoint = { x: (interception.targetX - 50) * 1.05, z: (interception.targetY - 32) * 1.0625 };
  const distanceToLane = Math.hypot(interceptor.x - interceptionPoint.x, interceptor.z - interceptionPoint.z);
  assert.ok(distanceToLane < 4, `the named defender meets the pass in the lane (${distanceToLane.toFixed(2)}m away)`);
  const distanceToFoot = Math.hypot(state.ball.x - (interceptor.x - 0.28), state.ball.z - interceptor.z);
  assert.ok(distanceToFoot < 1.2, `the intercepted ball is ${distanceToFoot.toFixed(2)} metres from the defender's feet`);
});

test("a named tackler closes on the carrier and controls the ball before the counter-carry", () => {
  const carrierStart = { x: (50 - 50) * 1.05, z: (32 - 32) * 1.0625 };
  const contactPoint = { x: (58 - 50) * 1.05, z: (32 - 32) * 1.0625 };
  const players = makePlayers().map((player) => player.id === "player-5"
    ? { ...player, baseX: carrierStart.x, baseZ: carrierStart.z }
    : player.id === "player-15"
      ? { ...player, baseX: contactPoint.x + 17, baseZ: contactPoint.z + 13 }
      : player);
  const challenge: BroadcastActionMotion = {
    id: "fixture-carry-challenge",
    clubId: "home",
    playerId: "player-5",
    targetPlayerId: "player-15",
    type: "carry",
    x: 50,
    y: 32,
    targetX: 58,
    targetY: 32,
  };
  let state = createLiveSimulationState(players, { x: challenge.x, y: challenge.y });
  const startingDistance = Math.hypot(state.players["player-15"].x - contactPoint.x, state.players["player-15"].z - contactPoint.z);
  for (let frame = 1; frame <= 288; frame += 1) {
    state = stepLiveSimulation(state, players, challenge, frame / 288, LIVE_SIMULATION_STEP_SECONDS);
  }
  const tackler = state.players["player-15"];
  assert.ok(Math.hypot(tackler.x - contactPoint.x, tackler.z - contactPoint.z) < startingDistance / 3,
    "the defender named by the carry reaches the challenge point instead of being held in the defensive line");
  assert.equal(state.possessionPlayerId, "player-15", "the clean challenge transfers control to the named defender");
  assert.equal(state.possessionClubId, "away", "the tackle transfers possession to the defending side");
  assert.equal(state.ball.y, 0.34, "the defender controls the ball on the turf at contact");
  assert.ok(Math.hypot(state.ball.x - (tackler.x - 0.28), state.ball.z - tackler.z) < 1.2,
    "the recovered ball stays at the tackler's feet");

  const counterCarry: BroadcastActionMotion = {
    id: "fixture-tackle-counter-carry",
    clubId: "away",
    playerId: "player-15",
    type: "carry",
    x: 58,
    y: 32,
    targetX: 49,
    targetY: 28,
  };
  for (let frame = 1; frame <= 80; frame += 1) {
    state = stepLiveSimulation(state, players, counterCarry, frame / 80, LIVE_SIMULATION_STEP_SECONDS);
  }
  assert.equal(state.possessionPlayerId, "player-15", "the following counter-carry keeps the ball with the recovering defender");
  assert.equal(state.possessionClubId, "away");
});

test("passes stay at the start point until contact, then release toward the receiver", () => {
  const players = makePlayers();
  let state = createLiveSimulationState(players, { x: passAction.x, y: passAction.y });
  state.ball.vx = 3.5;
  state.ball.vz = -1.2;
  const startingBall = { ...state.ball };
  state = stepLiveSimulation(state, players, passAction, 0.24, 0.05);
  assert.deepEqual(
    { x: state.ball.x, y: state.ball.y, z: state.ball.z },
    { x: startingBall.x, y: startingBall.y, z: startingBall.z },
    "the ball should not move before the wind-up reaches contact",
  );
  assert.equal(state.ball.vx, 0, "the taker settles any remaining ball momentum before striking");
  assert.equal(state.ball.vz, 0);
  assert.equal(state.possessionPlayerId, null, "a distant taker should not claim control before reaching the ball");
  state = stepLiveSimulation(state, players, passAction, 0.31, 0.05);
  assert.deepEqual(
    { x: state.ball.x, y: state.ball.y, z: state.ball.z },
    { x: startingBall.x, y: startingBall.y, z: startingBall.z },
    "the ball stays at the start point as the leg swings through",
  );
  state = stepLiveSimulation(state, players, passAction, 0.42, 0.05);
  assert.ok(state.ball.vx > 0, "the ball accelerates toward the receiver after contact");
});

test("the live press sends a first wave while a low-block counter team protects its shape", () => {
  const action: BroadcastActionMotion = {
    id: "fixture-tactical-press",
    clubId: "home",
    playerId: "player-5",
    targetPlayerId: "player-8",
    type: "pass",
    x: 45,
    y: 29,
    targetX: 51,
    targetY: 29,
  };
  const run = (offBall: "High press" | "Low block", transition: "Counter-press" | "Counter-attack") => {
    const players = makePlayers().map((player) => player.clubId !== "away" ? player : {
      ...player,
      style: "Counter attack" as const,
      defensiveLine: 42,
      pressingIntensity: 85,
      tacticalPhasePlan: { onBall: "Direct play" as const, offBall, transition },
    });
    let state = createLiveSimulationState(players, { x: action.x, y: action.y });
    for (let frame = 1; frame <= 50; frame += 1) {
      state = stepLiveSimulation(state, players, action, frame / 50, LIVE_SIMULATION_STEP_SECONDS);
    }
    const ball = state.ball;
    const nearestDefender = players.filter((player) => player.clubId === "away" && player.position !== "GK")
      .map((player) => state.players[player.id])
      .sort((first, second) => Math.hypot(first.x - ball.x, first.z - ball.z) - Math.hypot(second.x - ball.x, second.z - ball.z))[0];
    return { players, state, nearestDefenderDistance: Math.hypot(nearestDefender.x - ball.x, nearestDefender.z - ball.z) };
  };

  const pressing = run("High press", "Counter-press");
  const counter = run("Low block", "Counter-attack");
  assert.ok(pressing.nearestDefenderDistance < counter.nearestDefenderDistance,
    "a high press closes the live carrier sooner than a counter team sitting in its low block");
  const counterBackFour = counter.players.filter((player) => player.clubId === "away" && player.position === "DEF");
  const counterBackLineMean = counterBackFour.reduce((total, player) => total + counter.state.players[player.id].x, 0) / counterBackFour.length;
  const pressingBackFour = pressing.players.filter((player) => player.clubId === "away" && player.position === "DEF");
  const pressingBackLineMean = pressingBackFour.reduce((total, player) => total + pressing.state.players[player.id].x, 0) / pressingBackFour.length;
  assert.ok(counterBackLineMean > pressingBackLineMean,
    "the counter side holds a deeper back line while leaving its forwards available for the break");
});

test("the defending back four move together instead of splitting into uneven depths", () => {
  const players = makePlayers().map((player) => {
    if (player.clubId !== "away" || player.position !== "DEF") return player;
    const defenderIndex = Number(player.id.slice("player-".length)) - 12;
    return {
      ...player,
      baseX: 8,
      baseZ: [-19, -6, 6, 19][defenderIndex],
      defensiveLine: 36,
      tacticalPhasePlan: { onBall: "Patient build-up" as const, offBall: "High press" as const, transition: "Regroup" as const },
    };
  });
  const attack: BroadcastActionMotion = {
    ...passAction,
    id: "fixture-line-shape",
    x: 50,
    y: 30,
    targetX: 66,
    targetY: 28,
  };
  let state = createLiveSimulationState(players, { x: attack.x, y: attack.y });
  for (let frame = 1; frame <= 80; frame += 1) {
    state = stepLiveSimulation(state, players, attack, frame / 80, LIVE_SIMULATION_STEP_SECONDS);
  }

  const backFour = players.filter((player) => player.clubId === "away" && player.position === "DEF");
  const depths = backFour.map((player) => state.players[player.id].x);
  const depthSpread = Math.max(...depths) - Math.min(...depths);
  assert.ok(depthSpread <= 2.8, `the defensive line split by ${depthSpread.toFixed(2)} metres`);
});

test("live simulation carries formation roles into full-back and centre-back movement", () => {
  const run = (formationRole: "DL" | "DC") => {
    const players = makePlayers().map((player) => player.id === "player-2"
      ? {
        ...player,
        position: "DEF" as const,
        formationRole,
        baseX: -24,
        baseZ: -19,
        attackingWidth: 80,
        tacticalPhasePlan: { onBall: "Overload the flanks" as const, offBall: "Mid block" as const, transition: "Secure possession" as const },
      }
      : player);
    const action: BroadcastActionMotion = {
      id: `role-aware-${formationRole}`,
      clubId: "home",
      playerId: "player-5",
      targetPlayerId: "player-8",
      type: "pass",
      x: 43,
      y: 20,
      targetX: 57,
      targetY: 15,
    };
    let state = createLiveSimulationState(players);
    for (let frame = 1; frame <= 70; frame += 1) {
      state = stepLiveSimulation(state, players, action, frame / 70, LIVE_SIMULATION_STEP_SECONDS);
    }
    return state.players["player-2"];
  };

  const fullBack = run("DL");
  const centreBack = run("DC");
  assert.ok(fullBack.x > centreBack.x + 0.3, "the full-back advances beyond the covering centre-back in live simulation");
  assert.ok(Math.abs(fullBack.z) > Math.abs(centreBack.z) + 1, "the full-back holds the wide channel while the centre-back stays central");
});

test("high-press cover moves to screen the live passing route", () => {
  const action: BroadcastActionMotion = {
    id: "fixture-screened-pass",
    clubId: "home",
    playerId: "player-5",
    targetPlayerId: "player-8",
    type: "pass",
    x: 42,
    y: 32,
    targetX: 70,
    targetY: 42,
  };
  const run = (offBall: "High press" | "Low block") => {
    const players = makePlayers().map((player) => player.clubId !== "away" ? player : {
      ...player,
      style: "High press" as const,
      pressingIntensity: 88,
      tacticalPhasePlan: { onBall: "Patient build-up" as const, offBall, transition: "Counter-press" as const },
    });
    let state = createLiveSimulationState(players, { x: action.x, y: action.y });
    for (let frame = 0; frame < 80; frame += 1) {
      state = stepLiveSimulation(state, players, action, 0.55, 0.05);
    }
    const endpoint = { x: (action.targetX - 50) * 1.05, z: (action.targetY - 32) * 1.0625 };
    const screenPoint = { x: state.ball.x + (endpoint.x - state.ball.x) * 0.42, z: state.ball.z + (endpoint.z - state.ball.z) * 0.42 };
    const defenders = players.filter((player) => player.clubId === "away" && player.position !== "GK")
      .map((player) => state.players[player.id])
      .sort((first, second) => Math.hypot(first.x - state.ball.x, first.z - state.ball.z) - Math.hypot(second.x - state.ball.x, second.z - state.ball.z));
    const supportingPresser = defenders[1];
    return Math.hypot(supportingPresser.x - screenPoint.x, supportingPresser.z - screenPoint.z);
  };

  assert.ok(run("High press") < run("Low block"),
    "a high-press supporting defender should screen the pass route while a low block protects its shape");
});

test("a saved shot reaches the goalkeeper and ends in keeper control", () => {
  const players = makePlayers();
  const goalkeeper = players.find((player) => player.id === "player-11")!;
  const shot: BroadcastActionMotion = {
    id: "fixture-saved-shot",
    clubId: "home",
    playerId: "player-8",
    goalkeeperId: goalkeeper.id,
    shotOutcome: "saved",
    type: "shot",
    x: 70,
    y: 32,
    targetX: 96,
    targetY: 32,
  };
  let state = createLiveSimulationState(players, { x: shot.x, y: shot.y });
  for (let frame = 1; frame <= 100; frame += 1) {
    state = stepLiveSimulation(state, players, shot, frame / 100, LIVE_SIMULATION_STEP_SECONDS);
  }

  const keeperState = state.players[goalkeeper.id];
  assert.ok(keeperState.x > goalkeeper.baseX + 4, "the keeper attempts to get across toward the shot path");
  assert.equal(state.possessionPlayerId, goalkeeper.id);
  assert.equal(state.possessionClubId, goalkeeper.clubId);
  assert.equal(state.ball.y, 0.34, "the keeper gathers the saved shot at ground height");
  assert.ok(Math.hypot(state.ball.x - (keeperState.x - 0.34), state.ball.z - keeperState.z) < 1.3,
    "the ball finishes at the keeper's feet rather than continuing through the goal");
});

test("a goalkeeper deflection travels across the goal mouth before running out for a corner", () => {
  const players = makePlayers();
  const goalkeeper = players.find((player) => player.id === "player-11")!;
  const shot: BroadcastActionMotion = {
    id: "fixture-deflected-shot",
    clubId: "home",
    playerId: "player-5",
    goalkeeperId: goalkeeper.id,
    shotOutcome: "deflected",
    type: "shot",
    x: 80,
    y: 32,
    targetX: 99,
    targetY: 0,
  };
  let state = createLiveSimulationState(players, { x: shot.x, y: shot.y });
  for (let frame = 1; frame <= 72; frame += 1) {
    state = stepLiveSimulation(state, players, shot, frame / 100, LIVE_SIMULATION_STEP_SECONDS);
  }
  const goalMouth = broadcastPitchPoint(shot.targetX, 32);
  assert.ok(Math.hypot(state.ball.x - goalMouth.x, state.ball.z - goalMouth.z) < 8,
    "the effort first reaches the goal mouth where the keeper can get a touch");

  for (let frame = 73; frame <= 100; frame += 1) {
    state = stepLiveSimulation(state, players, shot, frame / 100, LIVE_SIMULATION_STEP_SECONDS);
  }
  const cornerFlag = broadcastPitchPoint(shot.targetX, shot.targetY);
  assert.ok(Math.hypot(state.ball.x - cornerFlag.x, state.ball.z - cornerFlag.z) < 5,
    "the deflection redirects out across the goal line to the corner flag");
});

test("a parried shot spills into the area and the named player controls the rebound", () => {
  const reboundPoint = { x: 94, y: 30 };
  const reboundWorld = { x: (reboundPoint.x - 50) * 1.05, z: (reboundPoint.y - 32) * 1.0625 };
  const players = makePlayers().map((player) => player.id === "player-8"
    ? { ...player, baseX: reboundWorld.x, baseZ: reboundWorld.z }
    : player);
  const goalkeeper = players.find((player) => player.id === "player-11")!;
  const shot: BroadcastActionMotion = {
    id: "fixture-parried-shot",
    clubId: "home",
    playerId: "player-5",
    goalkeeperId: goalkeeper.id,
    shotOutcome: "rebound",
    reboundPlayerId: "player-8",
    reboundX: reboundPoint.x,
    reboundY: reboundPoint.y,
    type: "shot",
    x: 86,
    y: 32,
    targetX: 97,
    targetY: 32,
  };
  let state = createLiveSimulationState(players, { x: shot.x, y: shot.y });
  for (let frame = 1; frame <= 100; frame += 1) {
    state = stepLiveSimulation(state, players, shot, frame / 100, LIVE_SIMULATION_STEP_SECONDS);
  }

  assert.ok(state.ball.x < (shot.targetX - 50) * 1.05,
    "the parry redirects the shot away from the goal line and back into the pitch");
  assert.equal(state.possessionPlayerId, "player-8", "the named first player to the rebound controls the loose ball");
  assert.equal(state.possessionClubId, "home");
  assert.equal(state.ball.y, 0.34, "the rebound is gathered back onto the turf");
  const rebounder = state.players["player-8"];
  assert.ok(Math.hypot(state.ball.x - (rebounder.x + 0.28), state.ball.z - rebounder.z) < 1.2,
    "the recovered second ball stays at the rebounder's feet");
});

test("match effort drains energy and fatigue reduces a player's running speed", () => {
  const players = makePlayers().map((player) => ({ ...player, stamina: 72, condition: 100 }));
  const runner = players.find((player) => player.id === "player-5")!;
  const carry: BroadcastActionMotion = {
    id: "fixture-fatigue-carry",
    clubId: runner.clubId,
    playerId: runner.id,
    type: "carry",
    x: 44,
    y: 30,
    targetX: 83,
    targetY: 19,
  };
  let workingState = createLiveSimulationState(players);
  let restingState = createLiveSimulationState(players);
  const start = workingState.players[runner.id];
  for (let frame = 1; frame <= 300; frame += 1) {
    workingState = stepLiveSimulation(workingState, players, carry, frame / 300, LIVE_SIMULATION_STEP_SECONDS);
    restingState = stepLiveSimulation(restingState, players, undefined, 0, LIVE_SIMULATION_STEP_SECONDS);
  }

  const workedRunner = workingState.players[runner.id];
  const restedRunner = restingState.players[runner.id];
  assert.ok(Math.hypot(workedRunner.x - start.x, workedRunner.z - start.z) > 8,
    "the player covers ground during the sustained carry");
  assert.ok(workedRunner.energy < restedRunner.energy - 1,
    "high running effort costs more energy than spending the same match time at rest");

  for (let segment = 1; segment < 6; segment += 1) {
    const segmentCarry: BroadcastActionMotion = {
      ...carry,
      id: `fixture-fatigue-carry-${segment}`,
      targetX: segment % 2 === 0 ? 82 : 18,
      targetY: segment % 2 === 0 ? 18 : 46,
    };
    for (let frame = 1; frame <= 300; frame += 1) {
      workingState = stepLiveSimulation(workingState, players, segmentCarry, frame / 300, LIVE_SIMULATION_STEP_SECONDS);
      restingState = stepLiveSimulation(restingState, players, undefined, 0, LIVE_SIMULATION_STEP_SECONDS);
    }
  }
  const fullMatchEnergy = workingState.players[runner.id].energy;
  const fullMatchRestEnergy = restingState.players[runner.id].energy;
  assert.ok(fullMatchEnergy > 40 && fullMatchEnergy < 100,
    "a fit player can complete a full match without either keeping perfect energy or collapsing completely");
  assert.ok(fullMatchEnergy < fullMatchRestEnergy - 3,
    "repeated match running accumulates a meaningful fatigue cost over 90 minutes");

  const fatiguedStart = createLiveSimulationState(players);
  fatiguedStart.players[runner.id] = { ...fatiguedStart.players[runner.id], energy: 40 };
  let freshState = createLiveSimulationState(players);
  let fatiguedState = fatiguedStart;
  const repeatedCarry = { ...carry, id: "fixture-fatigue-speed", targetX: 88, targetY: 27 };
  for (let frame = 1; frame <= 100; frame += 1) {
    const progress = frame / 100;
    freshState = stepLiveSimulation(freshState, players, repeatedCarry, progress, LIVE_SIMULATION_STEP_SECONDS);
    fatiguedState = stepLiveSimulation(fatiguedState, players, repeatedCarry, progress, LIVE_SIMULATION_STEP_SECONDS);
  }
  const freshSpeed = Math.hypot(freshState.players[runner.id].vx, freshState.players[runner.id].vz);
  const fatiguedSpeed = Math.hypot(fatiguedState.players[runner.id].vx, fatiguedState.players[runner.id].vz);
  assert.ok(freshSpeed > fatiguedSpeed + 0.5,
    "the same player reaches a lower speed when they start the passage fatigued");
});

test("crowded marker positions separate without leaving the pitch", () => {
  const players = makePlayers().map((player, index) => index < 3 ? { ...player, baseX: 0, baseZ: 0 } : player);
  let state = createLiveSimulationState(players);
  let largestSingleTickMove = 0;
  for (let tick = 0; tick < 80; tick += 1) {
    const previous = state;
    state = stepLiveSimulation(state, players, passAction, tick / 80);
    for (const player of players) {
      const before = previous.players[player.id];
      const after = state.players[player.id];
      largestSingleTickMove = Math.max(largestSingleTickMove, Math.hypot(after.x - before.x, after.z - before.z));
      assert.ok(after.x >= -51.7 && after.x <= 51.7, "every player stays between the goal lines");
      assert.ok(after.z >= -33.2 && after.z <= 33.2, "every player stays between the touchlines");
    }
  }
  const crowded = players.slice(0, 3).map((player) => state.players[player.id]);
  assert.ok(largestSingleTickMove < 0.5, "collision avoidance changes velocity gradually instead of snapping player positions");
  for (let first = 0; first < crowded.length; first += 1) {
    for (let second = first + 1; second < crowded.length; second += 1) {
      assert.ok(Math.hypot(crowded[first].x - crowded[second].x, crowded[first].z - crowded[second].z) > 0.55,
        "same-team players separate enough to keep their broadcast markers legible");
    }
  }
});
