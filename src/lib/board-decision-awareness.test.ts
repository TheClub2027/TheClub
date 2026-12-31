import test from "node:test";
import assert from "node:assert/strict";
import { getBoardAgendaChoiceRestriction, getCurrentBoardAgenda, proposeClubProject, resolveBoardAgenda, type Career, type Club } from "./game";

function sample() {
  const board = [
    { id: "chair", name: "Chair", role: "Chairperson", ability: 65, wage: 1000 },
    { id: "finance", name: "Finance", role: "Finance Director", ability: 65, wage: 1000 },
    { id: "sport", name: "Sport", role: "Sporting Director", ability: 65, wage: 1000 },
  ];
  const club = {
    id: "WPR", name: "Test Club", board, boardTrust: 65, balance: 2_000_000, debt: 0,
    transferBudget: 100_000, wageBudget: 50_000, reputation: 60, academyLevel: 2, trainingLevel: 2,
    stadium: { capacity: 3000 }, targetPosition: 8, supporterConfidence: 40,
    boardAgenda: [{ id: "a", clubId: "WPR", season: 1, status: "Open", kind: "supporters",
      choices: [{ id: "community-day", label: "Community day", cost: 1, detail: "Old", votes: [] }] }],
  } as unknown as Club;
  const career = { clubId: club.id, clubs: [club], players: [], season: 1, round: 2, news: [], finance: [] } as unknown as Career;
  return { career, club };
}

test("open agenda quotes and votes use current conditions and preserve resolved evidence", () => {
  const { career, club } = sample();
  const initial = getCurrentBoardAgenda(career)[0].choices[0];
  club.boardTrust = 0;
  club.reputation = 90;
  club.boardMemberSentiment = Object.fromEntries(club.board!.map(m => [m.id, { confidence: 0, reason: "Concern", date: "Today", fixtureId: "x" }]));
  const updated = getCurrentBoardAgenda(career)[0].choices[0];
  assert.notEqual(updated.cost, initial.cost);
  assert.ok(updated.votes.every(v => v.vote === "Against"));
  club.balance = updated.cost - 1;
  assert.equal(resolveBoardAgenda(career, "a", "community-day"), career);
  club.balance = updated.cost;
  const resolved = resolveBoardAgenda(career, "a", "community-day");
  const recorded = getCurrentBoardAgenda(resolved)[0];
  assert.equal(recorded.status, "Resolved");
  assert.deepEqual(recorded.choices[0].votes, updated.votes);
  assert.equal(resolved.clubs[0].balance, 0);
  resolved.clubs[0].boardTrust = 100;
  assert.deepEqual(getCurrentBoardAgenda(resolved)[0].choices[0].votes, updated.votes);
});

test("project votes reflect individual confidence as well as board trust", () => {
  const { career, club } = sample();
  const supported = proposeClubProject(career, "stadium", 3);
  club.boardMemberSentiment = Object.fromEntries(club.board!.map(m => [m.id, { confidence: 0, reason: "Concern", date: "Today", fixtureId: "x" }]));
  const opposed = proposeClubProject(career, "stadium", 3);
  const before = supported.clubs[0].project!.votes;
  const after = opposed.clubs[0].project!.votes;
  assert.ok(after.every((vote, index) => vote.score < before[index].score));
  assert.equal(club.project, undefined, "proposals leave the input career unchanged");
});

test("facility decisions explain level caps and cannot spend beyond them", () => {
  const { career, club } = sample();
  const agenda = club.boardAgenda![0];
  agenda.choices[0].id = "academy-expansion";
  club.academyLevel = 20;
  const choice = getCurrentBoardAgenda(career)[0].choices[0];
  assert.equal(getBoardAgendaChoiceRestriction(career, choice), "Academy at maximum level");
  assert.equal(resolveBoardAgenda(career, agenda.id, choice.id), career);
  club.academyLevel = 19;
  club.balance = 0;
  assert.equal(getBoardAgendaChoiceRestriction(career, getCurrentBoardAgenda(career)[0].choices[0]), "Insufficient funds");
});
