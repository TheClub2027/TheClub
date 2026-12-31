import type { MatchEvent, Position } from "./game";
import { specialistTotals } from "./match-specialist-evidence";

/** Count only observable match actions. Missing evidence remains unavailable. */
export function positionMatchEvidence(events: readonly MatchEvent[], playerId: string, position: Position, context?: { isHome: boolean; minutes?: number; cleanSheet?: boolean }) {
  const actions = events.filter(e => e.playerId === playerId);
  const shots = actions.filter(e => e.type === "shot");
  const passes = actions.filter(e => e.type === "pass");
  const contests = events.flatMap(e => e.defensiveContest?.playerId === playerId ? [e.defensiveContest] : []);
  const goals = actions.filter(e => e.type === "goal").length;
  const assists = events.filter(e => e.type === "goal" && e.assistPlayerId === playerId).length;
  const rows: [string, number | string][] = [];
  const add = (label: string, value: number | string) => rows.push([label,value]);
  const special = specialistTotals(events, playerId);
  if (special.count("goalError")) add("Errors leading to goals", special.count("goalError"));
  for (const [key, label] of [["longPass", "Long passing accuracy"], ["cross", "Crossing accuracy"], ["throughBall", "Through balls"]] as const) {
    const ratio = special.passRatio(key);
    if (ratio) add(label, ratio);
  }
  const dribbles = actions.filter(e => e.specialist?.dribbleWon !== undefined);
  if (dribbles.length) {
    const wins = dribbles.filter(e => e.specialist?.dribbleWon).length;
    add("Successful dribbles", wins); add("Dribble success rate", Math.round(wins / dribbles.length * 100) + "%");
  }
  if (special.contests.length) {
    add("Aerial duels won", special.contests.filter(c => c.won).length);
    add("Aerial success", Math.round(special.contests.filter(c => c.won).length / special.contests.length * 100) + "%");
  }
  if (special.blocks) add("Blocks", special.blocks);
  for (const [key, label] of [["clearance", "Clearances"], ["recovery", "Ball recoveries"], ["sweep", "Sweeper-keeper actions"], ["claim", "Crosses claimed"], ["overlap", "Overlaps"], ["holdUp", "Hold-up actions"], ["error", "Errors leading to chances"]] as const) {
    const count = special.count(key);
    if (count) add(label, count);
  }
  if (position === "GK") {
    const shots = special.onTarget.filter(e => e.specialist?.postShotXg !== undefined);
    if (shots.length) {
      const xg = shots.reduce((n,e) => n + e.specialist!.postShotXg!, 0);
      add("Estimated post-shot xG faced", xg.toFixed(2));
      add("Estimated goals prevented", (xg - shots.filter(e => e.shotOutcome === "goal").length).toFixed(2));
    }
    const oneOnOnes = special.keeperShots.filter(e => e.specialist?.oneOnOne);
    if (oneOnOnes.length) add("One-on-one saves", oneOnOnes.filter(e => e.shotOutcome === "saved" || e.shotOutcome === "rebound").length + " / " + oneOnOnes.length);
  }
  const classified = passes.filter(e => e.passOutcome !== undefined);
  const completed = classified.filter(e => e.passOutcome === "completed").length;
  if (classified.length) { add("Completed passes", completed + " / " + classified.length); add("Pass accuracy", Math.round(completed / classified.length * 100) + "%"); }
  const progressive = classified.filter(e => e.passOutcome === "completed" && Number.isFinite(e.passStartX) && Number.isFinite(e.x) && context && (e.x! - e.passStartX!) * (context.isHome !== (e.minute > 45) ? 1 : -1) >= 10);
  if (context && classified.length) add("Progressive passes", progressive.length);
  const passIds = new Set(passes.map(p => p.id));
  const keyPasses = events.filter(e => e.type === "shot" && e.keyPassId && passIds.has(e.keyPassId));
  if (keyPasses.length) add("Shot assists", keyPasses.length);
  if (keyPasses.length && keyPasses.every(e => e.expectedGoals !== undefined)) {
    add("Expected assists", keyPasses.reduce((n,e) => n + (e.expectedGoals ?? 0), 0).toFixed(2));
  }
  if (context && classified.length) {
    const crosses = classified.filter(e => Number.isFinite(e.passStartY) && Number.isFinite(e.x)
      && Number.isFinite(e.y) && (e.passStartY! <= 15 || e.passStartY! >= 85)
      && (context.isHome !== (e.minute > 45) ? e.x! >= 83 : e.x! <= 17) && e.y! >= 20 && e.y! <= 80);
    if (crosses.length) add("Wide deliveries completed", crosses.filter(e => e.passOutcome === "completed").length + " / " + crosses.length);
    const carries = actions.filter(e => e.type === "carry" && Number.isFinite(e.actionStartX) && Number.isFinite(e.x));
    if (carries.length) add("Progressive carries", carries.filter(e => (e.x! - e.actionStartX!) * (context.isHome !== (e.minute > 45) ? 1 : -1) >= 10).length);
    const touches = actions.filter(e => ["carry","shot","pass"].includes(e.type) && Number.isFinite(e.x) && Number.isFinite(e.y)
      && (context.isHome !== (e.minute > 45) ? e.x! >= 84 : e.x! <= 16) && e.y! >= 20 && e.y! <= 80);
    add("Actions in opposition box", touches.length);
  }
  const fouls = actions.filter(e => e.type === "foul");
  if (fouls.length) add("Fouls", fouls.length);
  if (context?.minutes && context.minutes > 0) {
    const offsides = actions.filter(e => e.type === "offside").length;
    if (offsides) add("Offsides per 90", (offsides * 90 / context.minutes).toFixed(2));
  }
  if (contests.length) {
    if (position === "DEF" && context) {
      const locations = events.filter(e => e.defensiveContest?.playerId === playerId && Number.isFinite(e.defensiveContest.x));
      if (locations.length) {
        const average = locations.reduce((sum, e) => {
          const x = e.defensiveContest!.x;
          const attacksRight = context.isHome !== (e.minute > 45);
          return sum + (attacksRight ? x : 100 - x) * 1.05;
        }, 0) / locations.length;
        add("Average defensive contest distance from own goal", average.toFixed(1) + " m");
      }
    }
    add("Defensive contests won", contests.filter(c => c.won).length + " / " + contests.length);
    for (const kind of ["tackle","interception","press"] as const) {
      const relevant = contests.filter(c => c.kind === kind);
      if (relevant.length) add(kind[0].toUpperCase() + kind.slice(1) + " wins", relevant.filter(c => c.won).length);
      if (kind === "tackle" && relevant.length) add("Tackle success", Math.round(relevant.filter(c => c.won).length / relevant.length * 100) + "%");
      if (kind === "press" && relevant.length) add("Pressing actions", relevant.length);
      if (kind === "interception" && relevant.length) add("Interceptions", relevant.filter(c => c.won).length);
    }
  }
  if (classified.length && position !== "GK") {
    const lost = classified.filter(e => e.passOutcome !== "completed").length;
    add("Passes lost", lost);
    if (position === "MID") add("Pass retention", Math.round(completed / classified.length * 100) + "%");
  }
  if (position === "GK") {
    if (context?.cleanSheet !== undefined) add("Clean sheet", context.cleanSheet ? "Yes" : "No");
    const faced = events.filter(e => e.type === "shot" && e.goalkeeperId === playerId && e.shotOutcome !== "blocked");
    if (faced.length) {
      const onTarget = faced.filter(e => ["goal", "saved", "rebound"].includes(e.shotOutcome ?? ""));
      add("Shots faced", onTarget.length);
      add("Saves", onTarget.filter(e => e.shotOutcome === "saved" || e.shotOutcome === "rebound").length);
      add("Goals conceded", faced.filter(e => e.shotOutcome === "goal").length);
      if (context?.minutes && context.minutes > 0) add("Goals conceded per 90", (faced.filter(e => e.shotOutcome === "goal").length * 90 / context.minutes).toFixed(2));
      if (onTarget.length) add("Save percentage", Math.round(onTarget.filter(e => e.shotOutcome === "saved" || e.shotOutcome === "rebound").length / onTarget.length * 100) + "%");
      const penalties = faced.filter(e => e.isPenalty);
      if (penalties.length) { add("Penalties faced", penalties.length); add("Penalties saved", penalties.filter(e => e.shotOutcome === "saved" || e.shotOutcome === "rebound").length); }
      const xg = faced.filter(e => e.expectedGoals !== undefined);
      if (xg.length === faced.length) add("Expected goals faced", xg.reduce((n,e) => n + (e.expectedGoals ?? 0),0).toFixed(2));
      const targetShots = faced.filter(e => ["goal", "saved", "rebound"].includes(e.shotOutcome ?? ""));
      if (targetShots.length && targetShots.every(e => e.expectedGoals !== undefined)) add("On-target xG minus goals", (targetShots.reduce((n,e) => n + (e.expectedGoals ?? 0),0) - targetShots.filter(e => e.shotOutcome === "goal").length).toFixed(2));
    }
  } else {
    if (shots.length) {
      add("Shots", shots.length);
      add("On target", shots.filter(e => e.shotOutcome === "goal" || e.shotOutcome === "saved" || e.shotOutcome === "rebound").length);
      add("Shot conversion", Math.round(shots.filter(e => e.shotOutcome === "goal").length / shots.length * 100) + "%");
      const penalties = shots.filter(e => e.isPenalty);
      if (penalties.length) { add("Penalty goals", penalties.filter(e => e.shotOutcome === "goal").length); add("Non-penalty goals", shots.filter(e => !e.isPenalty && e.shotOutcome === "goal").length); }
      if (shots.every(e => e.expectedGoals !== undefined)) add("Expected goals", shots.reduce((n,e) => n + (e.expectedGoals ?? 0),0).toFixed(2));
      if (shots.every(e => e.expectedGoals !== undefined)) {
        add("Goals minus expected goals", (goals - shots.reduce((n,e) => n + (e.expectedGoals ?? 0),0)).toFixed(2));
        add("Big chances missed", shots.filter(e => (e.expectedGoals ?? 0) >= .3 && e.shotOutcome !== "goal").length);
      }
    }
    add("Goals", goals); add("Assists", assists);
    if (context?.minutes && position === "FWD") { add("Goals per 90", (goals * 90 / context.minutes).toFixed(2)); if (goals) add("Minutes per goal", (context.minutes / goals).toFixed(1)); }
    if (actions.some(e => e.type === "carry")) add("Carries", actions.filter(e => e.type === "carry").length);
  }
  return rows;
}
