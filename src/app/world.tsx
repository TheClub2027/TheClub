import { useMemo, useState } from "react";
import { Career, generateFixtures, getTable } from "@/lib/game";
import { WORLD_LEAGUES, WORLD_CLUB_SEEDS } from "@/lib/world-leagues";
import { ENGLISH_LEAGUES } from "@/lib/league-pyramid";
import { worldRoster } from "@/lib/world-database";

const leagues = [
  ...ENGLISH_LEAGUES.map((l) => ({ ...l, continent: "Europe" })),
  ...WORLD_LEAGUES,
];
const tabs = {
  table: "League centres",
  goals: "Goals",
  assists: "Assists",
  cleanSheets: "Clean sheets",
};
export function standings(c: Career, id: string) {
  const active = c.clubs.filter((t) => t.leagueId === id);
  if (active.length) {
    const names = new Map(active.map((t) => [t.id, t.name]));
    return {
      source: "Career",
      rows: getTable(c, id),
      players: c.players
        .filter((p) => p.clubId && names.has(p.clubId))
        .map((p) => ({
          ...p.seasonStats,
          id: p.id,
          name: p.name,
          club: names.get(p.clubId!),
          position: p.position,
          age: p.age,
        })),
    };
  }
  const teams = WORLD_CLUB_SEEDS.filter((t) => t.leagueId === id);
  const rows = teams.map((t) => ({
    club: t.name,
    clubId: t.short,
    played: 0,
    points: 0,
    goalsFor: 0,
    goalsAgainst: 0,
  }));
  const squads = teams.map((t) =>
    worldRoster(t.short).map((p) => ({
      ...p,
      club: t.name,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
    })),
  );
  // Replay a fixed season up to the current week so earlier results stay stable.
  let seed = [...id].reduce(
    (n, ch) => Math.imul(n, 31) + ch.charCodeAt(0),
    c.season,
  );
  function roll(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  if (rows.length)
    for (const f of generateFixtures(
      c.season,
      teams.map((t) => t.short),
      id,
    )) {
      if (f.round >= c.round) break;
      const home = roll(3) + roll(2),
        away = roll(3) + Number(roll(5) === 0);
      function record(key: string, g: number, a: number) {
        const i = rows.findIndex((r) => r.clubId === key),
          r = rows[i],
          s = squads[i];
        r.played++;
        r.points += g > a ? 3 : g === a ? 1 : 0;
        r.goalsFor += g;
        r.goalsAgainst += a;
        const keeper = s.find((p) => p.position === "GK");
        if (!a && keeper) keeper.cleanSheets++;
        const out = s.filter((p) => p.position !== "GK");
        const pool = out.flatMap((p) =>
          Array(p.position === "FWD" ? 5 : p.position === "MID" ? 3 : 1).fill(
            p,
          ),
        );
        for (let j = 0; j < g && pool.length; j++) {
          const scorer = pool[roll(pool.length)],
            helper = out[roll(out.length)];
          scorer.goals++;
          if (helper !== scorer && roll(5)) helper.assists++;
        }
      }
      record(f.homeClubId, home, away);
      record(f.awayClubId, away, home);
    }
  rows.sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor,
  );
  return { source: "Simulated", rows, players: squads.flat() };
}
export function World({
  career,
  open,
}: {
  career: Career;
  open: (id: string) => void;
}) {
  const [region, setRegion] = useState("Europe");
  const [tab, setTab] = useState<keyof typeof tabs>("table");
  const data = useMemo(
    () =>
      leagues
        .filter((l) => region === "All" || l.continent === region)
        .map((l) => ({ ...l, ...standings(career, l.id) })),
    [career, region],
  );
  return (
    <section className="atlas">
      <h2>Around the World</h2>
      <p>
        Career leagues use your save. Simulated leagues use separate model
        results and starting squads. Select a player to view their profile.
      </p>
      <nav>
        {["All", ...new Set(leagues.map((l) => l.continent))].map((r) => (
          <button
            key={r}
            aria-pressed={region === r}
            onClick={() => setRegion(r)}
          >
            {r}
          </button>
        ))}
      </nav>
      <nav>
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map((k) => (
          <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>
            {tabs[k]}
          </button>
        ))}
      </nav>
      <div>
        {data.map((l, i) => {
          const list =
            tab === "table"
              ? l.rows.map((r, j) => (
                  <li key={r.clubId}>
                    <span>
                      {j + 1}. {r.club}
                    </span>
                    <small>
                      {r.played} P · {r.goalsFor - r.goalsAgainst} GD
                    </small>
                    <b>{r.points} pts</b>
                  </li>
                ))
              : l.players
                  .filter((p) => tab !== "cleanSheets" || p.position === "GK")
                  .sort((a, b) => (b[tab] ?? 0) - (a[tab] ?? 0))
                  .map((p) => (
                    <li key={p.id}>
                      <button onClick={() => open(p.id)}>
                        {p.name}
                        <small>
                          {p.club} · {p.position} · {p.age}
                        </small>
                      </button>
                      <b>{p[tab] ?? 0}</b>
                    </li>
                  ));
          return (
            <article
              key={l.id}
              style={{ borderTopColor: "hsl(" + i * 137.5 + " 65% 60%)" }}
            >
              <small>
                {l.country} · {l.source}
              </small>
              <h3>{l.name}</h3>
              <ol tabIndex={0} aria-label={l.name}>
                {list.length ? list : "No entries yet"}
              </ol>
            </article>
          );
        })}
      </div>
    </section>
  );
}
