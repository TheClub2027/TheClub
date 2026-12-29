import { useState } from "react";
import {
  getUserPlayers,
  getClub,
  medicalInvestment,
  recoveryRate,
  formatMoney,
  movePlayer,
  settleLoan,
  type Career,
  type Player,
} from "@/lib/game";
type Props = { career: Career; setCareer: (c: Career) => void };
export function Medical({ career, setCareer }: Props) {
  const club = getClub(career),
    level = club.medicalLevel ?? 1;
  const patients = getUserPlayers(career).filter((p) => p.injury);
  return (
    <section className="panel" style={{ padding: 24 }}>
      <p className="eyebrow">TEAM HEALTH · LEVEL {level}/5</p>
      <h1>Medical centre</h1>
      <p>
        {patients.length} unavailable · {(level - 1) * 4}% recovery bonus. Each
        upgrade improves recovery by four percentage points.
      </p>
      {level < 5 && (
        <button
          className="button button-primary"
          disabled={club.balance < level * 200000}
          onClick={() => setCareer(medicalInvestment(career))}
        >
          Upgrade · {formatMoney(level * 200000)}
        </button>
      )}
      {patients.map((p) => {
        const i = p.injury!;
        return (
          <article
            key={p.id}
            style={{ paddingBlock: 18, borderBottom: "1px solid var(--line)" }}
          >
            <h3>
              <span style={{ color: "#ff7269" }}>✚</span> {p.name} ·{" "}
              {i.diagnosis}
            </h3>
            <p>
              {i.severity} · {i.rehab} programme · about{" "}
              {Math.ceil(i.days / recoveryRate(club, i))} days remaining
            </p>
            <progress max={i.initial} value={i.initial - i.days} />{" "}
            {i.rehab === "Standard" && (
              <button
                className="button button-secondary"
                disabled={club.balance < 5000}
                onClick={() => setCareer(medicalInvestment(career, p.id))}
              >
                Specialist rehab · +12% recovery · {formatMoney(5000)}
              </button>
            )}
          </article>
        );
      })}
    </section>
  );
}
export function OptionDecision({
  career,
  setCareer,
  player,
}: Props & { player: Player }) {
  const club = getClub(career),
    fee = player.loan!.option!;
  const available = Math.min(club.balance, club.transferBudget);
  return (
    <main style={{ maxWidth: 640, margin: "10vh auto", padding: 24 }}>
      <p className="eyebrow">END OF LOAN</p>
      <h1>{player.name}</h1>
      <p>
        Buy from {player.loan!.name} for {formatMoney(fee)} on a three-year deal
        or return the player. Available funds {formatMoney(available)}.
      </p>
      <button
        className="button button-primary"
        disabled={fee > available}
        onClick={() => setCareer(settleLoan(career, player.id, true))}
      >
        {fee > available ? "Insufficient funds" : "Buy player"}
      </button>{" "}
      <button
        className="button button-secondary"
        onClick={() => setCareer(settleLoan(career, player.id, false))}
      >
        Return player
      </button>
    </main>
  );
}
export function Departures({ career, setCareer }: Props) {
  const players = getUserPlayers(career).filter((p) => p.age >= 18 && !p.loan);
  const [id, select] = useState("");
  const p = players.find((x) => x.id === id) ?? players[0];
  const clubs = career.clubs
    .filter(
      (c) => c.id !== career.clubId && !c.leagueId.startsWith("regional-"),
    )
    .sort(
      (a, b) =>
        Math.min(b.balance, b.transferBudget) -
        Math.min(a.balance, a.transferBudget),
    );
  const [target, choose] = useState("");
  const dest = clubs.find((c) => c.id === target) ?? clubs[0];
  const [message, notice] = useState("");
  const loans = career.players.filter(
    (x) => x.loan && [x.clubId, x.loan.parentId].includes(career.clubId),
  );
  if (!p || !dest) return null;
  const fee = Math.max(1, p.value);
  function send(kind: "sale" | "loan" | "option") {
    const next = movePlayer(career, p.id, dest.id, kind, fee);
    if (next === career) {
      notice(
        "Deal declined. Check the window, receiving club’s funds and squad depth.",
      );
      return;
    }
    setCareer(next);
    notice(
      p.name +
        " joined " +
        dest.name +
        (kind === "sale" ? " permanently." : " until season end."),
    );
  }
  return (
    <details className="panel" style={{ padding: 18, marginBlock: 14 }}>
      <summary style={{ cursor: "pointer" }}>
        Sell or loan out · {loans.length} active loans
      </summary>
      <p>
        The borrowing club pays wages and decides whether to exercise an option
        at season end.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <select
          className="compact-select"
          aria-label="Player to move"
          value={p.id}
          onChange={(e) => select(e.target.value)}
        >
          {players.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} · {x.position}
            </option>
          ))}
        </select>
        <select
          className="compact-select"
          aria-label="Destination club"
          value={dest.id}
          onChange={(e) => choose(e.target.value)}
        >
          {clubs.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <button
          className="button button-secondary"
          onClick={() => send("sale")}
        >
          Sell · {formatMoney(fee)}
        </button>
        <button
          className="button button-secondary"
          onClick={() => send("loan")}
        >
          Loan out
        </button>
        <button
          className="button button-secondary"
          onClick={() => send("option")}
        >
          Loan with option · {formatMoney(fee)}
        </button>
      </div>
      <p role="status">{message}</p>
      {loans.map((x) => (
        <p key={x.id}>
          {x.name} · {x.loan!.name} → {getClub(career, x.clubId!).name} ·{" "}
          {x.loan!.option
            ? formatMoney(x.loan!.option) + " option"
            : "Standard loan"}
        </p>
      ))}
    </details>
  );
}
export function Press({ career, setCareer }: Props) {
  const q = career.news.find((n) => n.id.startsWith("question-"));
  if (!q) return null;
  const answer = (support: boolean) =>
    setCareer({
      ...career,
      pressPressure: Math.max(
        0,
        (career.pressPressure ?? 0) - (support ? 2 : 5),
      ),
      players: career.players.map((p) =>
        support && p.clubId === career.clubId
          ? { ...p, morale: Math.min(100, p.morale + 1) }
          : p,
      ),
      news: career.news.map((n) =>
        n === q
          ? {
              ...q,
              id: "answered-" + q.id,
              body: support
                ? "The manager backed the squad to step up."
                : "The manager promised a careful recovery and no rushed return.",
            }
          : n,
      ),
    });
  return (
    <section className="panel" style={{ padding: 20 }}>
      <p className="eyebrow">PRESS CONFERENCE</p>
      <h2>{q.headline}</h2>
      <button className="button button-secondary" onClick={() => answer(true)}>
        I trust our depth
      </button>{" "}
      <button className="button button-secondary" onClick={() => answer(false)}>
        We won’t rush recovery
      </button>
    </section>
  );
}
