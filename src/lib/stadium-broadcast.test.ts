import assert from "node:assert/strict";
import test from "node:test";
import { getBroadcastActionContact, getBroadcastCrowdReaction, getBroadcastFacingAngle, getBroadcastPlayerMotion, getBroadcastPlayerPose, getBroadcastRefereeTarget, getStadiumBroadcastFrame, stepBroadcastOfficial } from "./stadium-broadcast";

test("match crowd response follows goals, shots and set-piece highlights", () => {
  assert.equal(getBroadcastCrowdReaction("pass", undefined, 0.9), 0, "routine passes do not trigger a crowd surge");
  assert.equal(getBroadcastCrowdReaction("shot", "goal", 0.5), 0, "the crowd reacts after the shot reaches the goal moment");
  assert.ok(getBroadcastCrowdReaction("shot", "goal", 0.98) > getBroadcastCrowdReaction("shot", "saved", 0.98), "goals produce the strongest response");
  assert.ok(getBroadcastCrowdReaction("shot", "saved", 0.98) > getBroadcastCrowdReaction("pass", undefined, 0.98), "shots prompt a smaller response than goals");
  assert.ok(getBroadcastCrowdReaction("corner", undefined, 0.4) > getBroadcastCrowdReaction("throw-in", undefined, 0.4), "corners draw more crowd energy than throw-ins");
  assert.ok(getBroadcastCrowdReaction("throw-in", undefined, 0.4) > 0, "a restart registers a small crowd response");
});

test("broadcast player contact peaks as the ball is struck", () => {
  assert.equal(getBroadcastActionContact(0.1), 0, "the player is not in contact before the wind-up");
  assert.ok(getBroadcastActionContact(0.33) > 0.99, "the kicking motion peaks at the moment of contact");
  assert.equal(getBroadcastActionContact(0.6), 0, "the kicking motion returns to neutral after the follow-through");
});

test("broadcast body poses coordinate the running stride and opposing arm swing", () => {
  const still = getBroadcastPlayerPose({ elapsed: 1, phase: 0.5, speed: 0 });
  const running = getBroadcastPlayerPose({ elapsed: 1, phase: 0.5, speed: 5 });

  assert.ok(Math.abs(still.leftLegSwing) < 0.0001, "a stationary player does not cycle through an artificial run");
  assert.ok(running.leftLegSwing * running.leftArmSwing < 0,
    "each arm counter-swings against the leg on the same side");
  assert.ok(running.rightLegSwing * running.rightArmSwing < 0);
  assert.ok(Math.abs(running.torsoLean) <= 0.14, "the running lean stays subtle and never lifts the player's feet");
  assert.ok(running.leftKneeFlex >= 0 && running.rightKneeFlex >= 0);
});

test("broadcast player poses distinguish a strike, a throw-in and receiving a pass", () => {
  const kick = getBroadcastPlayerPose({ elapsed: 1, phase: 0.5, speed: 0, isTaker: true, actionType: "shot", actionProgress: 0.34 });
  const throwIn = getBroadcastPlayerPose({ elapsed: 1, phase: 0.5, speed: 0, isTaker: true, actionType: "throw-in", actionProgress: 0.34 });
  const receive = getBroadcastPlayerPose({ elapsed: 1, phase: 0.5, speed: 0, isReceiver: true, actionType: "pass", actionProgress: 0.85 });

  assert.ok(kick.kickFollowThrough > 1, "a shot has a visible follow-through at contact");
  assert.equal(kick.throwInReach, 0, "a kick does not raise the arms overhead");
  assert.ok(throwIn.throwInReach > 0.97, "the thrower raises both arms at the release beat");
  assert.equal(throwIn.kickFollowThrough, 0, "a throw-in does not trigger a kicking animation");
  assert.ok(receive.receivingBrace > 0, "the receiver bends to cushion the arriving pass");
});

test("broadcast players face the ball when defending and scale their run facing with movement", () => {
  const current = { x: 0, z: 0 };
  assert.equal(getBroadcastFacingAngle(current, { x: 3, z: 0 }, { x: 0, z: -8 }, true), Math.PI,
    "a defender keeps their body oriented toward the ball while retreating");
  assert.equal(getBroadcastFacingAngle(current, { x: 3, z: 0 }, { x: 0, z: -8 }, false), Math.PI / 2,
    "an attacking runner looks in the direction they are moving");
  assert.equal(getBroadcastFacingAngle(current, { x: 0, z: 0 }, { x: 8, z: 0 }, false), Math.PI / 2,
    "a player at walking pace looks toward the play");
});

test("broadcast camera frames the match from an elevated main-stand position", () => {
  const frame = getStadiumBroadcastFrame({ innerWidth: 82, innerDepth: 62, maxStandHeight: 20, viewportAspect: 1.7, verticalFovDegrees: 52 });

  assert.equal(frame.viewAngleDegrees, 36);
  assert.ok(frame.distance >= 54, "the camera sits far enough back to read as a stand-side broadcast position");
  assert.ok(frame.position[2] > 34, "the camera remains beside the near touchline, not inside the playing area");
  assert.ok(frame.position[1] > 20, "the camera clears the saved near-side canopy for an unobstructed view of play");
  assert.ok(frame.viewAngleDegrees > 33 && frame.viewAngleDegrees < 40, "the raised broadcast angle keeps the grass and player positions readable without becoming top-down");
  assert.ok(frame.targetY >= 4 && frame.targetY <= 9);
  assert.ok(frame.distance < 85, "the frame prioritizes the pitch and near seating bowl over the campus footprint");
  assert.ok(frame.position[0] / frame.position[2] > 0.08 && frame.position[0] / frame.position[2] < 0.1, "the camera looks across the pitch from near the centre of the main stand");
  assert.ok(frame.minDistance < frame.distance && frame.maxDistance > frame.distance);
});

test("broadcast framing adapts to the saved ground footprint without abandoning the pitch", () => {
  const compactGround = getStadiumBroadcastFrame({ innerWidth: 76, innerDepth: 57, maxStandHeight: 16, viewportAspect: 1.7, verticalFovDegrees: 52 });
  const largerGround = getStadiumBroadcastFrame({ innerWidth: 108, innerDepth: 86, maxStandHeight: 30, viewportAspect: 1.7, verticalFovDegrees: 52 });

  assert.ok(largerGround.distance > compactGround.distance, "a larger saved bowl receives enough room to stay in frame");
  assert.ok(largerGround.distance < 110, "the larger-bowl view remains close enough to follow play");
  assert.ok(largerGround.position[1] < 30 + 35, "the camera remains integrated with the main stand");
});

test("stand viewpoint lowers the sightline while keeping the camera beside the pitch", () => {
  const input = { innerWidth: 82, innerDepth: 62, maxStandHeight: 20, viewportAspect: 1.7, verticalFovDegrees: 48 };
  const stand = getStadiumBroadcastFrame({ ...input, viewpoint: "stand" });
  const broadcast = getStadiumBroadcastFrame(input);
  assert.equal(stand.viewAngleDegrees, 25);
  assert.ok(stand.position[1] < broadcast.position[1]);
  assert.ok(stand.position[2] > 34);
  assert.ok(stand.distance > 0);
});

test("broadcast camera follows multi-tier grounds while keeping a pitch-focused frame", () => {
  const small = getStadiumBroadcastFrame({ innerWidth: 82, innerDepth: 62, maxStandHeight: 20, viewportAspect: 1.7, verticalFovDegrees: 52 });
  const large = getStadiumBroadcastFrame({ innerWidth: 158, innerDepth: 124, maxStandHeight: 68, viewportAspect: 1.7, verticalFovDegrees: 52 });

  assert.ok(large.distance > small.distance, "larger stands receive enough space to remain in the broadcast frame");
  assert.ok(large.distance < 125, "the broadcast camera remains close enough to read the match");
  assert.ok(large.position[1] < 68 + 8, "the camera sits under the large ground's roofline");
  assert.ok(large.position[2] < 124, "the camera remains within the saved stadium bowl");
  assert.ok(large.maxDistance > large.distance);
  assert.ok(large.minDistance < large.distance);
});

test("broadcast camera pulls back for a narrow match canvas without falling back to an exterior-wide shot", () => {
  const frame = getStadiumBroadcastFrame({ innerWidth: 145, innerDepth: 116, maxStandHeight: 48, viewportAspect: 1.05, verticalFovDegrees: 52 });

  assert.ok(frame.distance > 80, "narrower match views pull back enough to retain the pitch");
  assert.ok(frame.distance < 180, "narrow screens still prioritize the match instead of the surrounding site");
  assert.ok(frame.maxDistance > frame.distance, "manual zoom retains room to pull back further");
});

test("broadcast player motion gives the ball carrier, support runners and defensive line distinct jobs", () => {
  const action = { clubId: "home", playerId: "carrier", targetPlayerId: "runner", type: "pass" as const, x: 56, y: 28, targetX: 73, targetY: 17 };
  const carrier = getBroadcastPlayerMotion({ id: "carrier", clubId: "home", position: "MID", attacksRight: true, baseX: 3, baseZ: -4, phase: 0.2 }, action, 0.55);
  const runner = getBroadcastPlayerMotion({ id: "runner", clubId: "home", position: "FWD", attacksRight: true, baseX: 23, baseZ: -10, phase: 1.4 }, action, 0.55);
  const supportingDefender = getBroadcastPlayerMotion({ id: "left-back", clubId: "home", position: "DEF", attacksRight: true, baseX: -24, baseZ: -20, phase: 2.7 }, action, 0.55);
  const opposingCentreBack = getBroadcastPlayerMotion({ id: "opponent-cb", clubId: "away", position: "DEF", attacksRight: false, baseX: 23, baseZ: -3, phase: 3.1 }, action, 0.55);
  const opposingKeeper = getBroadcastPlayerMotion({ id: "opponent-gk", clubId: "away", position: "GK", attacksRight: false, baseX: 44, baseZ: 0, phase: 4.6 }, action, 0.55);

  assert.ok(carrier.x > 3 && carrier.x < 23, "the carrier moves with the pass action while retaining control until release");
  assert.ok(runner.x > 23, "a forward moves beyond the ball to meet a progressive pass");
  assert.ok(supportingDefender.x > -24, "the back line steps up behind a progressing attack");
  assert.ok(opposingCentreBack.x < 23, "the nearest defending line closes toward the ball rather than copying attacking movement");
  assert.ok(opposingKeeper.x < 48.5 && opposingKeeper.x > 38, "the opposing keeper tracks the attack while staying in their box");
  assert.notDeepEqual(runner, supportingDefender, "different positions retain distinct movement responsibilities");
  for (const point of [carrier, runner, supportingDefender, opposingCentreBack, opposingKeeper]) {
    assert.ok(point.x >= -52 && point.x <= 52 && point.z >= -34 && point.z <= 34, "movement remains within the playable ground bounds");
  }

  const settled = getBroadcastPlayerMotion({ id: "runner", clubId: "home", position: "FWD", attacksRight: true, baseX: 23, baseZ: -10, phase: 1.4 }, action, 0.55, 1);
  assert.deepEqual(settled, { x: 23, z: -10 }, "players recover their formation anchors when a passage ends");
});

test("broadcast movement gives full-backs and centre-backs different jobs in possession", () => {
  const action = { clubId: "home", playerId: "carrier", targetPlayerId: "runner", type: "pass" as const, x: 40, y: 20, targetX: 50, targetY: 20 };
  const base = {
    clubId: "home",
    position: "DEF" as const,
    attacksRight: true,
    baseX: -12,
    baseZ: -15,
    phase: 0.8,
    style: "Possession" as const,
    attackingWidth: 80,
    tacticalPhasePlan: { onBall: "Overload the flanks" as const, offBall: "Mid block" as const, transition: "Secure possession" as const },
  };
  const fullBack = getBroadcastPlayerMotion({ ...base, id: "left-back", formationRole: "DL" }, action, 0.7, 0, "attacking");
  const centreBack = getBroadcastPlayerMotion({ ...base, id: "centre-back", formationRole: "DC" }, action, 0.7, 0, "attacking");

  assert.ok(fullBack.x > centreBack.x + 0.3, "the full-back offers an overlap while the centre-back provides safer cover");
  assert.ok(Math.abs(fullBack.z) > Math.abs(centreBack.z) + 1, "the full-back holds the wide lane instead of joining the central crowd");
});

test("broadcast movement reflects the selected defensive style and tactical line", () => {
  const action = { clubId: "home", playerId: "carrier", targetPlayerId: "runner", type: "pass" as const, x: 56, y: 28, targetX: 73, targetY: 17 };
  const base = { id: "opponent-cb", clubId: "away", position: "DEF" as const, attacksRight: false, baseX: 23, baseZ: -14, phase: 0.8, defensiveLine: 50, pressingIntensity: 70, defensiveCompactness: 55 };
  const counter = getBroadcastPlayerMotion({ ...base, style: "Counter attack" as const }, action, 0.55);
  const possession = getBroadcastPlayerMotion({ ...base, style: "Possession" as const }, action, 0.55);
  const highPress = getBroadcastPlayerMotion({ ...base, style: "High press" as const }, action, 0.55);

  assert.ok(counter.x > possession.x && possession.x > highPress.x, "counter teams drop, while high pressing teams step toward the ball");
  assert.ok(Math.abs(counter.z) < Math.abs(highPress.z), "counter teams protect central space with a narrower block");

  const deepLine = getBroadcastPlayerMotion({ ...base, style: "Possession" as const, defensiveLine: 15 }, action, 0.55);
  const highLine = getBroadcastPlayerMotion({ ...base, style: "Possession" as const, defensiveLine: 85 }, action, 0.55);
  assert.ok(deepLine.x > highLine.x, "the manager's line setting changes where the defending team holds its shape");
});

test("each off-ball instruction changes the defending team's live shape", () => {
  const action = { clubId: "home", playerId: "keeper", type: "pass" as const, x: 8, y: 32, targetX: 20, targetY: 26 };
  const base = { id: "opponent-cb", clubId: "away", position: "DEF" as const, attacksRight: false, baseX: 22, baseZ: -14, phase: 0.8, style: "Possession" as const, defensiveLine: 50, pressingIntensity: 70, defensiveCompactness: 55 };
  const instructions = ["High press", "Mid block", "Low block", "Press on goal kicks", "Force play wide", "Protect the centre"] as const;
  const motions = instructions.map((offBall) => getBroadcastPlayerMotion({
    ...base,
    tacticalPhasePlan: { onBall: "Patient build-up" as const, transition: "Regroup" as const, offBall },
  }, action, 0.55));

  assert.equal(new Set(motions.map(({ x, z }) => `${x.toFixed(4)},${z.toFixed(4)}`)).size, instructions.length,
    "high and low blocks, goal-kick pressing, wide traps and central protection each move the defence differently");
});

test("a deep low block drops the back line while keeping forwards available to counter", () => {
  const action = { clubId: "home", playerId: "keeper", type: "pass" as const, x: 8, y: 32, targetX: 20, targetY: 26 };
  const plan = { onBall: "Patient build-up" as const, transition: "Counter-attack" as const };
  const back = { id: "opponent-cb", clubId: "away", position: "DEF" as const, attacksRight: false, baseX: 23, baseZ: -14, phase: 0.8, style: "Counter attack" as const, pressingIntensity: 35, defensiveCompactness: 55, tacticalPhasePlan: { ...plan, offBall: "Low block" as const } };
  const midfield = { ...back, id: "opponent-mid", position: "MID" as const, baseX: 7 };
  const forward = { ...back, id: "opponent-forward", position: "FWD" as const, baseX: -12 };
  const deepBack = getBroadcastPlayerMotion({ ...back, defensiveLine: 20 }, action, 0.55);
  const mediumBack = getBroadcastPlayerMotion({ ...back, defensiveLine: 50, tacticalPhasePlan: { ...plan, offBall: "Mid block" as const } }, action, 0.55);
  const deepMidfield = getBroadcastPlayerMotion({ ...midfield, defensiveLine: 20 }, action, 0.55);
  const deepForward = getBroadcastPlayerMotion({ ...forward, defensiveLine: 20 }, action, 0.55);

  assert.ok(deepBack.x > mediumBack.x + 7, "the back line should visibly retreat behind a mid block when defending left-to-right attacks");
  assert.ok(deepForward.x < deepMidfield.x, "forwards should stay higher than the midfield as outlets for a counter");
});

test("a high press sends the front line further toward the ball than a low block", () => {
  const action = { clubId: "home", playerId: "keeper", type: "pass" as const, x: 8, y: 32, targetX: 20, targetY: 26 };
  const base = { id: "pressing-forward", clubId: "away", position: "FWD" as const, attacksRight: false, baseX: 5, baseZ: 1, phase: 0.8, style: "Possession" as const, defensiveLine: 50, pressingIntensity: 80, defensiveCompactness: 55, tacticalPhasePlan: { onBall: "Patient build-up" as const, transition: "Regroup" as const, offBall: "Mid block" as const } };
  const highPress = getBroadcastPlayerMotion({ ...base, tacticalPhasePlan: { ...base.tacticalPhasePlan, offBall: "High press" as const } }, action, 0.55);
  const lowBlock = getBroadcastPlayerMotion({ ...base, tacticalPhasePlan: { ...base.tacticalPhasePlan, offBall: "Low block" as const } }, action, 0.55);

  assert.ok(highPress.x < lowBlock.x - 4, "the pressing forward should close the ball while the low-block forward holds its outlet position");
});

test("pressing responsibility separates the ball hunter from teammates holding the block", () => {
  const action = { clubId: "home", playerId: "carrier", type: "pass" as const, x: 42, y: 32, targetX: 46, targetY: 32 };
  const base = {
    id: "pressing-midfielder",
    clubId: "away",
    position: "MID" as const,
    attacksRight: false,
    baseX: 15,
    baseZ: 0,
    phase: 0.8,
    style: "High press" as const,
    pressingIntensity: 90,
    defensiveLine: 58,
    defensiveCompactness: 60,
    tacticalPhasePlan: { onBall: "Patient build-up" as const, offBall: "High press" as const, transition: "Counter-press" as const },
  };
  const primary = getBroadcastPlayerMotion({ ...base, pressingRole: "primary" as const }, action, 0.55);
  const cover = getBroadcastPlayerMotion({ ...base, pressingRole: "cover" as const }, action, 0.55);
  const holding = getBroadcastPlayerMotion({ ...base, pressingRole: "hold" as const }, action, 0.55);
  const ballX = ((42 + (46 - 42) * (0.55 - 0.18) / (1 - 0.18)) - 50) * 1.05;
  const distance = (point: typeof primary) => Math.hypot(point.x - ballX, point.z);

  assert.ok(distance(primary) < distance(cover), "the first presser closes the carrier first");
  assert.ok(distance(cover) < distance(holding), "cover players screen nearby while the rest keep their shape");
});

test("cover players move toward the active pass lane instead of only chasing the ball", () => {
  const action = { clubId: "home", playerId: "carrier", targetPlayerId: "runner", type: "pass" as const, x: 42, y: 32, targetX: 72, targetY: 44 };
  const base = {
    id: "covering-midfielder",
    clubId: "away",
    position: "MID" as const,
    attacksRight: false,
    baseX: 15,
    baseZ: 0,
    phase: 0.8,
    style: "High press" as const,
    pressingIntensity: 90,
    defensiveLine: 58,
    defensiveCompactness: 60,
    tacticalPhasePlan: { onBall: "Patient build-up" as const, offBall: "High press" as const, transition: "Counter-press" as const },
    pressingRole: "cover" as const,
  };
  const coveredPass = getBroadcastPlayerMotion(base, action, 0.55);
  const ordinaryChase = getBroadcastPlayerMotion(base, { ...action, type: "carry" }, 0.55);
  const toWorld = (x: number, y: number) => ({ x: (x - 50) * 1.05, z: (y - 32) * 1.0625 });
  const start = toWorld(action.x, action.y);
  const end = toWorld(action.targetX, action.targetY);
  const normalized = (0.55 - 0.18) / (1 - 0.18);
  const smooth = normalized * normalized * (3 - 2 * normalized);
  const ball = { x: start.x + (end.x - start.x) * smooth, z: start.z + (end.z - start.z) * smooth };
  const screenPoint = { x: ball.x + (end.x - ball.x) * 0.42, z: ball.z + (end.z - ball.z) * 0.42 };
  const distance = (point: typeof coveredPass) => Math.hypot(point.x - screenPoint.x, point.z - screenPoint.z);

  assert.ok(distance(coveredPass) < distance(ordinaryChase), "the supporting presser should shade the passing lane beyond the ball's current position");
});

test("each transition instruction changes the live movement when possession changes", () => {
  const action = { clubId: "home", playerId: "carrier", targetPlayerId: "runner", type: "pass" as const, x: 56, y: 28, targetX: 73, targetY: 17 };
  const transitions = ["Counter-press", "Counter-attack", "Regroup", "Hold shape", "Release quickly", "Secure possession"] as const;
  const defendingPlayer = { id: "opponent-cb", clubId: "away", position: "DEF" as const, attacksRight: false, baseX: 23, baseZ: -14, phase: 0.8, style: "Possession" as const, tacticalPhasePlan: { onBall: "Patient build-up" as const, offBall: "Mid block" as const, transition: "Regroup" as const }, defensiveLine: 50, pressingIntensity: 70, defensiveCompactness: 55 };
  const attackingPlayer = { id: "support", clubId: "home", position: "MID" as const, attacksRight: true, baseX: 9, baseZ: -4, phase: 1.2, style: "Possession" as const, tacticalPhasePlan: { onBall: "Patient build-up" as const, offBall: "Mid block" as const, transition: "Regroup" as const }, defensiveLine: 50, pressingIntensity: 70, defensiveCompactness: 55 };

  const defendingMotion = transitions.map((transition) => getBroadcastPlayerMotion({
    ...defendingPlayer,
    tacticalPhasePlan: { ...defendingPlayer.tacticalPhasePlan, transition },
  }, action, 0.55, 0, "defending"));
  const attackingMotion = transitions.map((transition) => getBroadcastPlayerMotion({
    ...attackingPlayer,
    tacticalPhasePlan: { ...attackingPlayer.tacticalPhasePlan, transition },
  }, action, 0.55, 0, "attacking"));

  assert.equal(new Set(defendingMotion.map(({ x, z }) => `${x.toFixed(4)},${z.toFixed(4)}`)).size, transitions.length,
    "defending players respond differently to counter-press, counter, regroup, hold shape, release quickly and secure possession");
  assert.equal(new Set(attackingMotion.map(({ x, z }) => `${x.toFixed(4)},${z.toFixed(4)}`)).size, transitions.length,
    "attacking players respond differently to each manager transition instruction");
});

test("possession style brings nearby teammates closer as passing options", () => {
  const action = { clubId: "home", playerId: "carrier", targetPlayerId: "runner", type: "pass" as const, x: 48, y: 28, targetX: 58, targetY: 30 };
  const supportingPlayer = { id: "support", clubId: "home", position: "MID" as const, attacksRight: true, baseX: 9, baseZ: -4, phase: 1.2 };
  const possession = getBroadcastPlayerMotion({ ...supportingPlayer, style: "Possession" as const }, action, 0.6);
  const counter = getBroadcastPlayerMotion({ ...supportingPlayer, style: "Counter attack" as const }, action, 0.6);
  const ballX = ((48 + (58 - 48) * (0.6 - 0.18) / (1 - 0.18)) - 50) * 1.05;

  assert.ok(Math.abs(possession.x - ballX) < Math.abs(counter.x - ballX), "possession players move to offer shorter nearby options");
});

test("each on-ball instruction changes support movement in the live view", () => {
  const action = { clubId: "home", playerId: "carrier", targetPlayerId: "receiver", type: "pass" as const, x: 44, y: 26, targetX: 59, targetY: 18 };
  const support = { id: "wide-forward", clubId: "home", position: "FWD" as const, attacksRight: true, baseX: 10, baseZ: 16, phase: 1.1, role: "Wide winger" };
  const instructions = ["Patient build-up", "Quick combinations", "Direct play", "Play through the press", "Overload the flanks", "Switch play early"] as const;
  const motions = instructions.map((onBall) => getBroadcastPlayerMotion({
    ...support,
    tacticalPhasePlan: { onBall, transition: "Regroup" as const, offBall: "Mid block" as const },
  }, action, 0.62, 0, "attacking"));

  assert.equal(new Set(motions.map(({ x, z }) => `${x.toFixed(4)},${z.toFixed(4)}`)).size, instructions.length,
    "patient support, combinations, direct runs, press-breaking, flank overloads and early switches each produce distinct movement");
});

test("the defending goalkeeper reads the shot path and moves across the goalmouth", () => {
  const keeper = { id: "away-keeper", clubId: "away", position: "GK" as const, attacksRight: false, baseX: 43, baseZ: 0, phase: 0.5 };
  const shot = { clubId: "home", playerId: "striker", goalkeeperId: keeper.id, type: "shot" as const, x: 83, y: 32, targetX: 97, targetY: 28 };
  const pass = { ...shot, type: "pass" as const, targetPlayerId: "receiver" };
  const shotResponse = getBroadcastPlayerMotion(keeper, shot, 0.72);
  const openPlayResponse = getBroadcastPlayerMotion(keeper, pass, 0.72);
  const distantKeeper = getBroadcastPlayerMotion({ ...keeper, id: "home-keeper", clubId: "home", attacksRight: true, baseX: -43 }, shot, 0.72);

  assert.ok(shotResponse.x > 47, "the keeper closes the angle instead of staying eight metres off the goal line");
  assert.ok(shotResponse.z < -3, "the keeper anticipates the ball crossing toward the near side of the goal");
  assert.ok(Math.abs(shotResponse.z) > Math.abs(openPlayResponse.z) + 2, "a shot prompts a goalmouth reaction distinct from ordinary ball tracking");
  assert.ok(shotResponse.x <= 48.5 && Math.abs(shotResponse.z) <= 5.4, "the response stays inside the goal area");
  assert.ok(distantKeeper.x < 0, "the goalkeeper at the opposite end does not teleport to the shot");
});

test("penalty broadcast sets the taker at the spot and both outfield lines outside the area", () => {
  const action = {
    clubId: "home",
    playerId: "penalty-taker",
    goalkeeperId: "away-keeper",
    type: "shot" as const,
    isPenalty: true,
    shotOutcome: "saved" as const,
    x: 90,
    y: 32,
    targetX: 100,
    targetY: 29,
  };
  const taker = getBroadcastPlayerMotion({ id: "penalty-taker", clubId: "home", position: "FWD", attacksRight: true, baseX: 29, baseZ: 0, phase: 0.4 }, action, 0.7);
  const attacker = getBroadcastPlayerMotion({ id: "home-forward", clubId: "home", position: "FWD", attacksRight: true, baseX: 35, baseZ: 8, phase: 1.2 }, action, 0.7);
  const defender = getBroadcastPlayerMotion({ id: "away-defender", clubId: "away", position: "DEF", attacksRight: false, baseX: 30, baseZ: -8, phase: 2.1 }, action, 0.7);
  const goalkeeper = getBroadcastPlayerMotion({ id: "away-keeper", clubId: "away", position: "GK", attacksRight: false, baseX: 44, baseZ: 0, phase: 2.7 }, action, 0.7);
  const penaltySpot = (90 - 50) * 1.05;

  assert.ok(Math.abs(taker.x - penaltySpot) < 1, "the taker moves to the marked spot before striking");
  assert.ok(attacker.x < penaltySpot - 4, "attacking teammates wait outside the penalty area");
  assert.ok(defender.x < penaltySpot - 4, "defending outfield players hold outside the area until the kick");
  assert.ok(goalkeeper.x > 47 && Math.abs(goalkeeper.z) <= 5.4, "the goalkeeper tracks the saved penalty within the goalmouth");
});



test("the referee holds a stable diagonal support lane away from the ball", () => {
  const target = getBroadcastRefereeTarget({
    ball: { x: 16, z: 4 },
    movement: { x: 1, z: 0 },
    fallbackAttackDirection: 1,
    current: { x: -14, z: -4 },
  });
  const restartTarget = getBroadcastRefereeTarget({
    ball: { x: 16, z: 4 },
    movement: { x: 0, z: 0 },
    fallbackAttackDirection: 1,
    current: target,
    restart: true,
  });
  const distance = (point: { x: number; z: number }, ball: { x: number; z: number }) => Math.hypot(point.x - ball.x, point.z - ball.z);

  assert.ok(distance(target, { x: 16, z: 4 }) >= 14, "open play keeps the referee several metres outside the immediate duel");
  assert.ok(distance(restartTarget, { x: 16, z: 4 }) >= 8, "the referee can approach a restart without standing over the ball");
  assert.ok(Math.abs(target.x) <= 43 && Math.abs(target.z) <= 23.5, "the support lane remains inside the touchlines and goal-line envelope");

  const byTheCorner = getBroadcastRefereeTarget({
    ball: { x: 50, z: 30 },
    movement: { x: 0.8, z: 0.6 },
    fallbackAttackDirection: 1,
    current: target,
  });
  assert.ok(distance(byTheCorner, { x: 50, z: 30 }) > 8, "the official stays clear of the ball at a pitch corner");
});

test("referee movement is capped at a steady running speed", () => {
  const current = { x: -14, z: -4 };
  const target = { x: 10, z: 8 };
  const next = stepBroadcastOfficial(current, target, 1 / 60);
  const travelled = Math.hypot(next.x - current.x, next.z - current.z);

  assert.ok(Math.abs(travelled - 4.8 / 60) < 0.00001, "a frame advances at no more than 4.8 metres per second");
  assert.notDeepEqual(next, target, "a distant ball-side target cannot pull the referee across the pitch in one frame");
});
