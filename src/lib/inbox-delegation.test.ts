import test from "node:test";
import assert from "node:assert/strict";
import { advanceCareerDays, createCareer, getClub, getEffectiveInboxDelegations, getManagerInbox, getRequiredManagerInboxActions, setClubResponsibility, setManagerInboxDelegation, setManagerInboxCadence, normalizeCareer } from "./game";
import { showRoutineBriefing } from "./inbox-cadence";

test("routine inbox delegation returns to the manager when the staff lead is removed", () => {
  const career = createCareer("Inbox continuity", "WPR");
  career.news.unshift(
    { id: "routine-training-continuity", date: "02 Jul", headline: "Training report", body: "Routine", type: "club", inboxCategory: "Training", inboxPriority: "Update" },
    { id: "decision-training-continuity", date: "02 Jul", headline: "Training decision", body: "Review", type: "club", inboxCategory: "Training", inboxPriority: "Action needed" },
  );
  const delegated = setManagerInboxDelegation(career, "Training", true);
  assert.ok(getEffectiveInboxDelegations(delegated).includes("Training"));
  assert.ok(!getManagerInbox(delegated).some(message => message.id === "news:routine-training-continuity"));
  assert.ok(getManagerInbox(delegated).some(message => message.id === "news:decision-training-continuity"));
  const unassigned = setClubResponsibility(delegated, "firstTeamTraining", null);
  assert.ok(!getEffectiveInboxDelegations(unassigned).includes("Training"));
  assert.ok(getManagerInbox(unassigned).some(message => message.id === "news:routine-training-continuity"));
  assert.equal(setManagerInboxDelegation(unassigned, "Training", true), unassigned);
  assert.ok(getClub(unassigned).responsibilities?.firstTeamTraining === null);
});

test("daily bulletins avoid repeating medical and welfare updates for the same player", () => {
  const career = createCareer("Bulletin cadence", "WPR");
  const squad = career.players.filter(player => player.clubId === career.clubId && player.age >= 18);
  for (const player of squad) { player.morale = 70; player.managerRapport = 70; player.injuryWeeksRemaining = 0; }
  squad[0].injuryWeeksRemaining = 8;
  squad[1].morale = 30;
  squad[1].managerRapport = 25;
  const advanced = advanceCareerDays(career, 14);
  const reports = advanced.managerDailyBriefings ?? [];
  const medical = reports.filter(item => item.relatedPlayerIds?.includes(squad[0].id) && item.headline.includes("medical team's care"));
  const welfare = reports.filter(item => item.relatedPlayerIds?.includes(squad[1].id) && item.headline.includes("asks to discuss their role"));
  assert.ok(medical.length <= 2);
  assert.ok(welfare.length <= 1);
  assert.ok(reports.length > medical.length + welfare.length);
});

test("briefing frequency preserves urgent decisions and survives a save", () => {
  assert.equal(showRoutineBriefing("2026-07-02", "Weekly", "Update"), false);
  assert.equal(showRoutineBriefing("2026-07-06", "Weekly", "Update"), true);
  assert.equal(showRoutineBriefing("2026-07-02", "Decisions only", "Action needed"), true);
  assert.equal(showRoutineBriefing("2026-07-02", "Decisions only", "Update", true), true);
  const career = createCareer("Briefing frequency", "WPR");
  const advanced = advanceCareerDays(career, 4);
  const routine = advanced.managerDailyBriefings?.[0];
  assert.ok(routine);
  advanced.news.unshift({ ...routine, id: "important-decision", urgent: true, inboxPriority: "Action needed" });
  const quiet = normalizeCareer(JSON.parse(JSON.stringify(setManagerInboxCadence(advanced, "Decisions only"))));
  assert.equal(quiet.inboxCadence, "Decisions only");
  assert.ok(!getManagerInbox(quiet).some(message => message.id === `news:${routine.id}`));
  assert.ok(getManagerInbox(quiet).some(message => message.id === "news:important-decision"));
  assert.ok(getRequiredManagerInboxActions(quiet).some(message => message.id.startsWith("contract:")));
});
