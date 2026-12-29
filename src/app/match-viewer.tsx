import { useEffect, useState } from "react";
import type { Chance } from "@/lib/game";

const colours = ["#daf586", "#ff957d"];
const shape = [
  [40, 260],
  [205, 75],
  [180, 200],
  [180, 320],
  [205, 445],
  [355, 120],
  [315, 260],
  [355, 400],
  [480, 88],
  [500, 260],
  [480, 432],
];
function Pitch({ chance, progress }: { chance: Chance; progress: number }) {
  const { side, wing, result } = chance;
  const mirror = (x: number) => (side ? 840 - x : x);
  const push = Math.min(1, progress / 0.78);
  const players = [0, 1].map((team) =>
    shape.map(([x, y], i) => {
      const attack = side === team;
      const run = i === 0 ? 0 : push * (attack ? (i === 9 ? 225 : 165) : 105);
      const shift = i === 0 ? 12 : 35;
      return [
        mirror(attack ? x + run : 840 - x + run),
        y + wing * shift * Math.sin(push * Math.PI),
      ];
    }),
  );
  const route = [6, wing < 0 ? 5 : 7, wing < 0 ? 8 : 10, 9];
  const path = route.map((i) => players[side][i]);
  path.push([
    mirror(result === "Saved" ? 785 : 826),
    260 + wing * (result === "Wide" ? 76 : 24),
  ]);
  const t = Math.min(4, progress / 0.23);
  const segment = Math.min(3, Math.floor(t));
  const ball = path[segment].map(
    (v, i) => v + (path[segment + 1][i] - v) * (t - segment),
  );
  return (
    <svg
      viewBox="0 0 840 520"
      role="img"
      aria-label="2D match highlights"
      style={{
        width: "100%",
        display: "block",
        background: "#226346",
        borderRadius: 10,
      }}
    >
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          x={20 + i * 66.67}
          width="66.67"
          height="520"
          fill={i % 2 ? "#287451" : "#246c4b"}
        />
      ))}
      <g fill="none" stroke="#daf8d595" strokeWidth="2">
        <path d="M20 15H820V505H20Z M420 15V505" />
        <circle cx="420" cy="260" r="68" />
        {[0, 1].map((n) => (
          <g key={n} transform={n ? "translate(840) scale(-1 1)" : ""}>
            <path d="M20 110H145V410H20 M20 192H62V328H20 M145 207Q198 260 145 313 M20 229H5V291H20" />
            <circle cx="104" cy="260" r="2" />
          </g>
        ))}
      </g>
      {players.map((team, n) =>
        team.map(([x, y], i) => (
          <g key={n * 11 + i} transform={`translate(${x} ${y})`}>
            <circle cy="4" r="16" fill="#102a23aa" />
            <circle r="15" fill={colours[n]} stroke="#172820" strokeWidth="2" />
            <text
              textAnchor="middle"
              y="5"
              fontSize="14"
              fontWeight="800"
              fill="#132119"
            >
              {i + 1}
            </text>
          </g>
        )),
      )}
      <circle
        cx={ball[0]}
        cy={ball[1] - 9}
        r="8"
        stroke="#111"
        strokeWidth="2"
        fill="white"
      />
    </svg>
  );
}

export default function MatchViewer({
  chances,
  teams,
  close,
  incident,
  bench = [],
  substitute,
}: {
  chances: Chance[];
  teams: string[];
  close: () => void;
  incident?: ReturnType<typeof import("@/lib/game").planInjury>;
  bench?: import("@/lib/game").Player[];
  substitute?: (id?: string) => void;
}) {
  const [time, setTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [pitch, setPitch] = useState(true);
  const stop = incident?.minute ?? 90;
  const done = time >= 90;
  useEffect(() => {
    if (paused || done || time >= stop) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const delta = Math.min(100, now - last);
      last = now;
      setTime((t) => Math.min(stop, t + (delta * speed) / 1000));
    }, 33);
    return () => clearInterval(timer);
  }, [paused, speed, done, stop, time >= stop]);
  const index = done
    ? chances.length - 1
    : chances.findIndex((c) => c.end > time);
  const current = chances[index];
  const start = chances[index - 1]?.end ?? 0;
  const progress = (time - start) / (current.end - start);
  const completed = chances.slice(0, index + Number(progress >= 0.92));
  const score = teams.map(
    (_, i) =>
      completed.filter((c) => c.side === i && c.result === "Goal").length,
  );
  if (incident && time >= stop) {
    const resume = (id?: string) => {
      substitute?.(id);
      setPaused(false);
    };
    return (
      <main style={{ margin: "4vh auto", padding: 24, maxWidth: 720 }}>
        <p className="eyebrow">TACTICS · PLAY STOPPED · {stop}′</p>
        <h2>
          {teams[0]} {score.join(" – ")} {teams[1]}
        </h2>
        <h1 style={{ color: "#ff756e" }}>
          ✚ {incident.player.name} · {incident.player.position}
        </h1>
        <p>
          Injured and unable to continue. Choose a replacement to resume play. A
          medical report will follow tomorrow.
        </p>
        <div style={{ display: "grid", gap: 8 }}>
          {bench.map((p) => (
            <button
              key={p.id}
              className="button button-secondary"
              onClick={() => resume(p.id)}
            >
              {p.position} · {p.name} · {p.overall}{" "}
              {p.position === incident.player.position
                ? "· Position match"
                : ""}
            </button>
          ))}
        </div>
        {!bench.length && (
          <button className="button button-primary" onClick={() => resume()}>
            No substitutes · Continue short-handed
          </button>
        )}
      </main>
    );
  }
  const report = (c: Chance) =>
    c.result === "Goal"
      ? `Goal! ${c.scorer ?? teams[c.side]} finds the corner.`
      : c.result === "Saved"
        ? c.wing > 0
          ? "The keeper dives low to the left and holds on."
          : "A quick stop keeps the cross from turning into a goal."
        : c.wing > 0
          ? "The strike drifts past the upright."
          : "The cross is met first time and steered wide.";
  const line =
    progress >= 0.92
      ? report(current)
      : progress < 0.23
        ? "Building from midfield."
        : progress < 0.46
          ? `A pass down the ${current.wing < 0 ? "near" : "far"} flank.`
          : progress < 0.69
            ? "A low cross into the middle…"
            : "A first-time strike!";
  return (
    <main className="match-screen">
      <style>{`
    .match-screen{max-width:900px;margin:auto;padding:20px;color:#f1efdf;font-family:var(--sans)}
    .match-screen header,.match-screen nav,.match-screen footer,.match-screen article{display:flex;align-items:center;gap:10px}
    .match-screen header,.match-screen footer{justify-content:space-between}.match-screen footer{position:sticky;bottom:0;background:var(--bg);padding:8px 0}
    .match-screen button{background:#27352d;color:inherit;padding:10px 16px;border-radius:8px;border:0;font:600 14px var(--sans);cursor:pointer}
    .match-screen button[aria-pressed=true],.match-screen footer button:last-child{background:#c7df78;color:#16251b}
    .match-screen small{font:600 13px var(--mono);letter-spacing:1px;color:#c7df78}
    .match-score{display:grid;grid-template-columns:1fr auto 1fr;gap:4%;align-items:center;font:bold clamp(16px,3vw,30px) var(--display);margin:20px 0}
    .match-score b{font:700 1.35em var(--mono);white-space:nowrap}
    .match-screen nav{margin:0 0 14px}
    .match-screen article{background:#1d2a22;padding:16px;border-bottom:1px solid #35463a}
    .match-screen footer{margin-top:16px}
    .match-screen article strong{min-width:24%}
    @media(max-width:550px){.match-screen{padding:12px}.match-screen article{font-size:13px;padding:10px;flex-wrap:wrap}.match-screen button{padding:9px}}
    `}</style>
      <header>
        <small>THE CLUB　 /　 MATCH CENTRE</small>
        <small>
          {done ? "FT" : paused ? "PAUSED" : "● LIVE"}　{Math.floor(time)}′
        </small>
      </header>
      <div className="match-score">
        <span style={{ textAlign: "right", color: colours[0] }}>
          {teams[0]}
        </span>
        <b>{score.join(" – ")}</b>
        <span style={{ color: colours[1] }}>{teams[1]}</span>
      </div>
      <nav>
        {["2D Match", "Commentary"].map((label, i) => (
          <button
            key={label}
            aria-pressed={pitch === (i === 0)}
            onClick={() => setPitch(i === 0)}
          >
            {label}
          </button>
        ))}
      </nav>
      {pitch && <Pitch chance={current} progress={progress} />}
      <article>
        <small>{Math.floor(time)}′</small>
        <strong style={{ color: colours[current.side] }}>
          {teams[current.side]}
        </strong>
        {done ? "Full time" : line}
      </article>
      {!pitch &&
        completed
          .slice(0, done ? completed.length : index)
          .reverse()
          .map((c, i) => (
            <article key={i}>
              <small>{c.end - 1}′</small>
              <strong style={{ color: colours[c.side] }}>
                {teams[c.side]}
              </strong>
              {report(c)}
            </article>
          ))}
      <footer>
        {!done && (
          <>
            <button onClick={() => setPaused(!paused)}>
              {paused ? "Resume" : "Pause"}
            </button>
            <button onClick={() => setSpeed(speed === 4 ? 1 : speed * 2)}>
              {speed}×
            </button>
          </>
        )}
        <button onClick={() => (incident ? setTime(stop) : close())}>
          {done ? "Continue" : "Skip highlights"}
        </button>
      </footer>
    </main>
  );
}
