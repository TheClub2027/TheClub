import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getPlayerDetailedPositions, setPlayerPrimaryPosition } from "./game";

test("completed position conversion updates the preferred detailed role without losing the old role", () => {
  const career = createCareer("Position QA", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId && p.position === "DEF")!;
  const previous = getPlayerDetailedPositions(player)[0].position;
  player.positionProficiency = { DEF: 100, MID: 75 };
  player.detailedPositionProficiency = { [previous]: 100 };
  const next = setPlayerPrimaryPosition(career, player.id, "MID");
  const converted = next.players.find(p => p.id === player.id)!;
  const positions = getPlayerDetailedPositions(converted);
  assert.equal(converted.position, "MID");
  assert.ok(["CDM", "CM", "CAM", "LW", "RW"].includes(positions[0].position));
  assert.ok(positions.some(p => p.position === previous));
  assert.equal(player.position, "DEF");
});
