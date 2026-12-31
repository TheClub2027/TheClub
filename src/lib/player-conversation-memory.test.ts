import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, normalizeCareer, recordPlayerConversation, getPlayerRelationshipMemory } from "./game";
import { conversationFacts } from "./conversation-grounding";

test("player dialogue and the player's situation survive a save and reload", () => {
  const career = createCareer("Dialogue audit", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId && !p.retired)!;
  const exchange = { question: "What is my role?", reply: "What do I need to show to earn a place?" };
  const next = recordPlayerConversation(career, player.id, "I trust you and want to discuss your role.", exchange);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(next)));
  const memory = getPlayerRelationshipMemory(restored, player.id).events[0];
  assert.deepEqual(memory.conversation, exchange);
  assert.equal(memory.detail, "I trust you and want to discuss your role.");
  assert.equal(conversationFacts(restored, player.name, player.id).player?.name, player.name);
  assert.equal(conversationFacts(restored, player.name, "not-a-player").player, undefined);
  assert.ok(getPlayerRelationshipMemory(restored, player.id).trust > 50);
});
