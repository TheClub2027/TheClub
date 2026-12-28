import type { Fixture } from "@/lib/game";

export function ShootoutReport({ fixture, homeName, awayName }: { fixture: Fixture; homeName: string; awayName: string }) {
  if (!fixture.shootoutKicks?.length) return null;
  const rounds = [...new Set(fixture.shootoutKicks.map(kick => kick.round))];
  return <section className="match-report-statistics" aria-label="Penalty shootout"><div className="match-report-section-head"><div><p className="eyebrow">KICKS FROM THE SPOT</p><h3>Penalty shootout</h3></div><span>{fixture.homePenalties}–{fixture.awayPenalties}</span></div>
    <div className="shootout-report"><div><b>Round</b><b>{homeName}</b><b>{awayName}</b></div>{rounds.map(round => <div key={round}><b>{round}</b>{[fixture.homeClubId, fixture.awayClubId].map(clubId => {
      const kick = fixture.shootoutKicks!.find(item => item.round === round && item.clubId === clubId);
      return <span key={clubId}>{kick ? <><strong style={{ color: kick.scored ? "#80ddb2" : "#f49a8e" }}>{kick.scored ? "Scored" : "Missed"}</strong> · {kick.playerName}</> : "—"}</span>;
    })}</div>)}</div></section>;
}
