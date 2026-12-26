import { performance } from "node:perf_hooks";
import { createCareer, playMatchday } from "../src/lib/game";
const rounds = Number(process.argv[2] ?? 3);
if (!Number.isInteger(rounds) || rounds < 1 || rounds > 46) throw Error("Choose 1–46 rounds");
const start = performance.now();
let career = createCareer("Matchday profiling", "WPR");
const creationMs = Math.round(performance.now() - start);
const timings = [];
for (let i = 0; i < rounds; i++) {
  const tick = performance.now();
  const next = playMatchday(career, 123456 + i);
  if (next.round <= career.round) throw Error("Matchday did not advance");
  career = next;
  timings.push({ round: i + 1, ms: Math.round(performance.now() - tick), pairs: career.playerPairChemistry?.length ?? 0,
    heapMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) });
  console.error(JSON.stringify(timings.at(-1)));
}
console.log(JSON.stringify({ creationMs, players: career.players.length, clubs: career.clubs.length, timings }, null, 2));
