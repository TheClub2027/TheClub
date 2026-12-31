import test from "node:test";
import assert from "node:assert/strict";
import { addressesListingConcern, listingConcernOpen, playerDialogueImpact, playerDialogueReply } from "./player-dialogue";
import { generatePersonalityTraits } from "./player-personality";

test("a listing concern remains open until the manager addresses the player's future", () => {
  const listing = { detail: "Alex wants to discuss the decision to place them on the transfer list.", outcome: "Disappointed" };
  assert.equal(listingConcernOpen([listing]), true);
  assert.equal(listingConcernOpen([{ detail: "I trust you and appreciate your work.", outcome: "Supported" }, listing]), true);
  assert.equal(listingConcernOpen([{ detail: "I want to discuss your future at the club.", outcome: "Supported" }, listing]), false);
  assert.equal(addressesListingConcern("I don't care about your future, idiot."), false);
  assert.equal(listingConcernOpen([listing, { detail: "I will discuss your future.", outcome: "Supported" }]), true);
});

test("player conversations respond to selection, injury and personality", () => {
  const player = { position: "CB", selected: false, injured: false, contractYears: 2, morale: 60, ambition: 85 };
  assert.match(playerDialogueReply("Let's talk about playing time", player), /want more starts/);
  assert.match(playerDialogueReply("Let's discuss your injury", { ...player, injured: true }), /recovery/);
  assert.match(playerDialogueReply("Let's discuss your role", { ...player, selected: true }), /current eleven/);
  const traits = generatePersonalityTraits("test", "Professional", 70, 60);
  assert.ok(playerDialogueImpact("I trust you and appreciate your work.", traits).delta > 0);
  assert.ok(playerDialogueImpact("You're useless, idiot.", traits).delta < 0);
});
