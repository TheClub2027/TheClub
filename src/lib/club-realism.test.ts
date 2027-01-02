import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getMatchFormationPoints, recruitmentPlan, recruitmentScore, tacticalDebrief,
  advanceCareerDays, getManagerInbox, getCalendarDate, type Player, type Club, type MatchEvent, type Fixture } from "./game";
import { buildMatchRadarReplay } from "./match-radar-playback";
import { reviewIncident } from "./video-review";

test("4-3-3 recruits into the missing left wing and respects recruitment policy", () => {
  const club = { id: "A", transferBudget: 2e6, balance: 1e6, dna: { recruitmentPolicy: "Value market" } } as Club;
  const roster = getMatchFormationPoints("4-3-3", true).map((point, index) => ({
    id: String(index), age: 24, position: point.role, editorPositionOrder: [point.slotRole], overall: 70, wage: 1000,
  } as Player)).filter(p => p.editorPositionOrder![0] !== "LW");
  const plan = recruitmentPlan(club, roster);
  assert.equal(plan.role, "LW");
  assert.equal(plan.ceiling, 350000);
  const young = { ...roster[0], id: "a", age: 20, potential: 89, position: "FWD", editorPositionOrder: ["LW"] } as Player;
  const veteran = { ...young, age: 27, overall: 77, potential: 78 };
  assert.ok(recruitmentScore(plan, young, 100000) > recruitmentScore(plan, veteran, 200000));
  club.dna!.recruitmentPolicy = "Proven talent";
  const other = recruitmentPlan(club, roster);
  assert.ok(recruitmentScore(other, veteran, 200000) > recruitmentScore(other, young, 100000));
  club.balance = 50000;
  assert.equal(recruitmentPlan(club, roster).ceiling, 0);
});

test("the same 2D passage shows width in attack and deeper recovery in defence", () => {
  const replay = (wide: boolean) => {
    const players = [true, false].flatMap(right => {
      const shape = (phase: "In possession" | "Out of possession" | "In transition") =>
        getMatchFormationPoints("4-3-3", right, { phase, attackingWidth: wide ? 95 : 25,
          tacticalPhasePlan: { onBall: wide ? "Overload the flanks" : "Quick combinations", offBall: wide ? "Low block" : "High press", transition: "Regroup" } });
      const base = (p: ReturnType<typeof shape>[number]) => ({ baseX: (p.x-50)*1.05, baseZ: (p.y-32)*1.0625 });
      return getMatchFormationPoints("4-3-3", right).map((point, i) => ({
        id: (right ? "H" : "A") + i, clubId: right ? "H" : "A", position: point.role as Player["position"], attacksRight: right, phase: i,
        ...base(point), formationRole: point.slotRole, phaseBases: { attack: base(shape("In possession")[i]), defence: base(shape("Out of possession")[i]), transition: base(shape("In transition")[i]) }
      }));
    });
    return buildMatchRadarReplay(players, [{id:"pass", type:"pass", playerId:"H5", targetPlayerId:"H6", clubId:"H", x:42,y:32,targetX:55,targetY:30}]).at(-1)!.players;
  };
  const a = replay(true), b = replay(false);
  assert.ok(Math.abs(a.H8.z-a.H10.z) > Math.abs(b.H8.z-b.H10.z));
  assert.ok(a.A2.x > b.A2.x);
});

test("reviews exclude second yellows and uncontested routine goals", () => {
  assert.equal(reviewIncident({type:"red-card", dismissalType:"second-yellow"} as MatchEvent), null);
  assert.equal(reviewIncident({type:"red-card", dismissalType:"straight-red"} as MatchEvent), "Straight red");
  assert.equal(reviewIncident({type:"goal",expectedGoals:.7} as MatchEvent), null);
  assert.equal(reviewIncident({type:"shot",isPenalty:true} as MatchEvent), "Penalty");
});

test("opening accounts reconcile and the assistant follows up once with the managed team's evidence", () => {
  const career = createCareer("Finance QA", "WPR");
  for (const c of career.clubs) {
    const year = c.cashYear!;
    const total = Object.values(year.movements ?? {}).reduce((a,b) => a+b, 0);
    assert.ok(Math.abs(c.balance - year.opening - total) < .01, c.name);
  }
  const f = career.fixtures.find(f => f.awayClubId === career.clubId)!;
  f.played = true;
  f.date = getCalendarDate(career);
  const stats = {shots: 8, shotsOnTarget: 2, possession: 60, corners: 2, expectedGoals: .51};
  f.stats = {home: {...stats, possession:40, expectedGoals: .8}, away:stats};
  career.lastReport = {fixtureId:f.id, result:"0–0", headline:"Draw", notes:[]};
  const advice = tacticalDebrief(f as Fixture, career.clubId);
  assert.match(advice, /60% possession/);
  const next = advanceCareerDays(career, 1);
  const inbox = getManagerInbox(next);
  assert.equal(inbox.filter(m => m.body === advice).length, 1);
  assert.ok(inbox.some(m => m.subject.startsWith("Today's training plan")));
  assert.ok(inbox.some(m => m.subject.startsWith("Coaching report")));
  assert.ok(inbox.some(m => m.subject.startsWith("Individual training")));
});
