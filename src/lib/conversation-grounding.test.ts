import test from "node:test";
import assert from "node:assert/strict";
import { groundedFollowUp, sanitizeConversationFacts } from "./conversation-grounding";
import { contextualMediaQuestions } from "./contextual-media";

test("conversation facts are bounded and contextual follow-ups use recorded evidence", () => {
  const facts = sanitizeConversationFacts({club:"Town",style:"Possession",formation:"4-3-3",recent:["2–1 vs City"],transfers:[],subject:"",objective:"Top 4",extra:"ignored"})!;
  assert.match(groundedFollowUp("We will adjust our tactics", "What happened in the match?", facts), /2–1 vs City/);
  assert.equal(sanitizeConversationFacts(null), undefined);
  assert.equal(sanitizeConversationFacts({recent:Array(20).fill("x".repeat(300))})!.recent.length, 5);
  assert.equal(sanitizeConversationFacts({recent:["x".repeat(300)]})!.recent[0].length, 180);
});

test("sale interviews distinguish a gap from reinvestment and avoid repeating questions", () => {
  const facts = sanitizeConversationFacts({ club: "Town", style: "Possession", subject: "Player transfer", recent: [], transfers: [],
    sale: { player: "Alex Vale", destination: "City", fee: 25000000, arrivals: [], verdict: "pending" } })!;
  const first = groundedFollowUp("We had a plan", "Why sell the player?", facts);
  assert.match(first, /Alex Vale.*City.*25,000,000/);
  assert.notEqual(groundedFollowUp("We had a plan", "Why sell the player?", facts, [{ question: first, answer: "We had a plan" }]), first);
  const reinvested = { ...facts, sale: { ...facts.sale!, arrivals: ["Jamie Reed", "Sam Cole"], verdict: "partial" } };
  assert.match(groundedFollowUp("They fit our system", "How did recruitment go?", reinvested), /Jamie Reed, Sam Cole/);
  assert.equal(sanitizeConversationFacts({ sale: { player: "X", fee: Infinity } })?.sale, undefined);
});

test("player and board interviews use role-specific follow-ups", () => {
  const facts = sanitizeConversationFacts({ player: { name: "Pat", position: "GK", morale: 58, selected: false, injured: true, contractYears: 2 } })!;
  assert.match(groundedFollowUp("We will monitor your injury", "", facts, [], "player"), /recovery/);
  assert.match(groundedFollowUp("You will start on Saturday", "", facts, [], "player"), /starting eleven/);
  assert.match(groundedFollowUp("We will discuss your contract", "", facts, [], "player"), /2 years/);
  assert.match(groundedFollowUp("I will develop the academy", "", facts, [], "job"), /first-team minutes/);
  assert.match(groundedFollowUp("I will adapt the formation", "", facts, [], "job"), /tactical plan/);
});

test("journalist follow-ups use bounded relationship history and avoid repeated questions", () => {
  const facts = sanitizeConversationFacts({ club: "Town", recent: ["2–1 vs City"], media: {
    name: "Alex Reed", outlet: "The Ledger", personality: "Investigative", trust: 30,
    previousStatement: "We will press high.", commitments: ["pressing", "invented"],
  } })!;
  assert.deepEqual(facts.media?.commitments, ["pressing"]);
  const first = groundedFollowUp("We worked hard", "How did it go?", facts, [], "media");
  assert.match(first, /previous answers/);
  const second = groundedFollowUp("We worked hard", "How did it go?", facts, [{ question: first, answer: "We worked hard" }], "media");
  assert.match(second, /pressing/);
  assert.equal(sanitizeConversationFacts({ media: { name: "Alex", personality: "Unknown" } })?.media, undefined);
});

test("match and recruitment follow-ups advance beyond the first question", () => {
  const facts = sanitizeConversationFacts({ club: "Town", style: "Possession", recent: ["2–1 vs City"], transfers: ["Pat from City"] })!;
  for (const question of ["How was the match?", "What about the transfer?"]) {
    const first = groundedFollowUp("We will review it", question, facts);
    const second = groundedFollowUp("We will review it", question, facts, [{ question: first, answer: "We will review it" }]);
    assert.notEqual(second, first);
  }
});

test("interview follow-ups do not repeat abusive language or private refusals", () => {
  const hostile = contextualMediaQuestions("Post-match", "Town", ["You are an idiot"])[1].prompt;
  const privateReply = contextualMediaQuestions("Post-match", "Town", ["No comment"])[1].prompt;
  assert.doesNotMatch(hostile, /idiot/i);
  assert.match(hostile, /clarify/i);
  assert.match(privateReply, /publicly/i);
});
