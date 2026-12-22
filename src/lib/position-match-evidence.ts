import type { MatchEvent, Position } from "./game";

/** Count only observable match actions. Missing evidence remains unavailable. */
export function positionMatchEvidence(events: readonly MatchEvent[], playerId: string, position: Position) {
  const actions = events.filter(e => e.playerId === playerId);
  const shots = actions.filter(e => e.type === "shot");
  const passes = actions.filter(e => e.type === "pass");
  const contests = events.flatMap(e => e.defensiveContest?.playerId === playerId ? [e.defensiveContest] : []);
  const goals = actions.filter(e => e.type === "goal").length;
  const assists = events.filter(e => e.type === "goal" && e.assistPlayerId === playerId).length;
  const rows: [string, number | string][] = [];
  const add = (label: string, value: number | string) => rows.push([label,value]);
  const completed = passes.filter(e => e.passOutcome === "completed").length;
  if (passes.length) { add("Completed passes", completed + " / " + passes.length); add("Pass accuracy", Math.round(completed / passes.length * 100) + "%"); }
  if (contests.length) {
    add("Defensive contests won", contests.filter(c => c.won).length + " / " + contests.length);
    for (const kind of ["tackle","interception","press"] as const) {
      const relevant = contests.filter(c => c.kind === kind);
      if (relevant.length) add(kind[0].toUpperCase() + kind.slice(1) + " wins", relevant.filter(c => c.won).length);
    }
  }
  if (position === "GK") {
    const faced = events.filter(e => e.type === "shot" && e.goalkeeperId === playerId);
    if (faced.length) {
      add("Shots faced", faced.length); add("Saves", faced.filter(e => e.shotOutcome === "saved").length);
      add("Goals conceded", faced.filter(e => e.shotOutcome === "goal").length);
      const xg = faced.filter(e => e.expectedGoals !== undefined);
      if (xg.length === faced.length) add("Expected goals faced", xg.reduce((n,e) => n + (e.expectedGoals ?? 0),0).toFixed(2));
    }
  } else {
    if (shots.length) {
      add("Shots", shots.length);
      add("On target", shots.filter(e => e.shotOutcome === "goal" || e.shotOutcome === "saved").length);
      if (shots.every(e => e.expectedGoals !== undefined)) add("Expected goals", shots.reduce((n,e) => n + (e.expectedGoals ?? 0),0).toFixed(2));
    }
    if (position === "FWD" || position === "MID") { add("Goals", goals); add("Assists", assists); }
    if (actions.some(e => e.type === "carry")) add("Carries", actions.filter(e => e.type === "carry").length);
  }
  return rows;
}
