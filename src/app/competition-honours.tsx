"use client";
import { useMemo, useState } from "react";
import { retryWorldCrownReview } from "./use-world-crown-review";
import { backgroundMonthlyAwards, backgroundSeasonManagerAward } from "@/lib/background-monthly-awards";
import { backgroundManagersForSeason } from "@/lib/background-manager-identities";
import type { LeagueSeasonArchive } from "@/lib/game";
import { type Career, getClub, setSeasonIncentive, formatMoney, getLeagueSeasonArchive, getLeagueSeasonHistory } from "@/lib/game";
import { leaguePrizeSchedule, cupPrize, cupRewardTier } from "@/lib/competition-rewards";
import { leagueDefinition } from "@/lib/league-pyramid";
import { BackgroundCupLedger } from "./background-cup-ledger";
import { awardDisplayName, competitionDisplayName, competitionTrophyVariant } from "@/lib/competition-names";
import { CompetitionTrophy } from "./competition-trophy";
import { ClubHeraldry } from "./club-heraldry";
import { ClubBadgeEmblemArt } from "./club-crest";
import { ClubEmblemEngraving } from "./club-emblem-engraving";
import { CLUB_BADGE_SHAPES, CLUB_BADGE_FIELDS, CLUB_BADGE_EMBLEMS, type ClubBadge } from "@/lib/game";

export function CompetitionBadge({ name }: { name: string }) {
  const { hash } = competitionTrophyVariant(name);
  const palette: [string, string][] = [["#195348", "#d5b866"], ["#234a73", "#d9cda6"], ["#702f44", "#d0aa76"],
    ["#554077", "#c1a7db"], ["#805027", "#e2c99a"], ["#216368", "#a5d9c9"], ["#374458", "#b8c5d8"]];
  const colors = palette[(hash >>> 8) % palette.length];
  const badge: ClubBadge = {
    shape: CLUB_BADGE_SHAPES[hash % CLUB_BADGE_SHAPES.length],
    field: CLUB_BADGE_FIELDS[(hash >>> 12) % CLUB_BADGE_FIELDS.length],
    emblem: CLUB_BADGE_EMBLEMS[(hash >>> 17) % CLUB_BADGE_EMBLEMS.length],
    colors, accent: colors[1], foundingYear: 1880 + (hash >>> 23) % 125,
  };
  const emblem = <><ClubBadgeEmblemArt emblem={badge.emblem} metal="#f1dfac" ink="#17201a" accent={colors[1]}/>
    <ClubEmblemEngraving emblem={badge.emblem} color="#423b29"/></>;
  return <span style={{ display: "inline-flex", width: 46, height: 49 }} role="img" aria-label={name + " competition badge"}>
    <ClubHeraldry name={competitionDisplayName(name)} identity={"competition:" + competitionDisplayName(name)} badge={badge} emblem={emblem} showYear={false}/>
  </span>;
}

export function CompetitionHonours({ career, setCareer, leagueId, leagueName, tier, clubCount, archive, onPlayerProfile }: {
  career: Career; setCareer: (c: Career) => void; leagueId: string; leagueName: string; tier: number; clubCount: number; archive?: LeagueSeasonArchive; onPlayerProfile?: (id: string) => void;
}) {
  const club = getClub(career);
  const [competition, setCompetition] = useState(leagueId);
  const [target, setTarget] = useState(4);
  const [pool, setPool] = useState(10000);
  const [playerId, setPlayerId] = useState("");
  const [message, setMessage] = useState("");
  const [showMonthly, setShowMonthly] = useState(false);
  const [showTeam, setShowTeam] = useState(false);
  const cupOptions = [
    ...(career.domesticCup ? [{ name: career.domesticCup.name }] : []),
    ...(career.continentalCompetitions ?? []).filter(c => c.entrants.some(e => e.clubId === club.id)).map(c => ({ name: c.name }))
  ];
  const isLeague = competition === leagueId;
  const saved = (career.seasonIncentives ?? []).find(i => i.season === career.season && i.clubId === club.id && i.competition === competition && (i.playerId ?? "") === playerId);
  const recipients = career.players.filter(p => p.clubId === club.id && p.age >= 16).sort((a,b) => a.name.localeCompare(b.name));
  const prizes = leaguePrizeSchedule(tier, clubCount, leagueDefinition(leagueId).country);
  const awards = (career.monthlyAwards ?? []).filter(a => a.leagueId === leagueId).slice(-12).reverse();
  const managedLeague = club.leagueId === leagueId;
  const teamArchive = useMemo(() => {
    if (!showTeam) return undefined;
    if (archive?.teamOfSeason) return archive;
    const season = archive?.season ?? getLeagueSeasonHistory(career, leagueId, false)[0]?.season;
    return season === undefined ? undefined : getLeagueSeasonArchive(career, leagueId, season);
  }, [showTeam, archive, career, leagueId]);
  const background = archive && !archive.preCareer ? career.worldLeagueHistory?.find(s => s.season === archive.season && s.tables?.some(t => t.leagueId === leagueId)) : undefined;
  const identities = useMemo(() => archive ? backgroundManagersForSeason(career.managerHistory ?? [], archive.season) : undefined, [career.managerHistory, archive]);
  const archivedMonthly = useMemo(() => showMonthly && archive && background ? backgroundMonthlyAwards(archive, background.rosterMarketVersion ?? 1, identities) : [], [showMonthly, archive, background, identities]);
  const archivedManager = useMemo(() => archive && background ? backgroundSeasonManagerAward(archive, identities) : undefined, [archive, background, identities]);
  const submit = () => {
    const next = setSeasonIncentive(career, isLeague ? "League" : "Cup", competition, target, pool, playerId || undefined);
    if (next === career) setMessage("Offer unavailable. Check the target, available balance and season start deadline.");
    else { setCareer(next); setMessage(playerId ? "Player incentive agreed." : "Squad incentive agreed."); }
  };
  return <section className="panel competition-honours" style={{marginTop: 12, padding: 14}}>
    <div style={{display:"flex", gap:12, alignItems:"center", flexWrap:"wrap"}}>
      <CompetitionBadge name={leagueName}/><CompetitionTrophy name={leagueName}/>
      <div><p className="eyebrow">COMPETITION OFFICE</p><h3>Honours & financial rewards</h3><small>{competitionDisplayName(leagueName)}</small></div>
    </div>
    <details><summary>League prize distribution</summary>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:6,marginTop:8}}>
        {prizes.map((p,i) => <div className="panel" key={i} style={{padding:8}}><small>Position {i+1}</small><br/><strong>{formatMoney(p)}</strong></div>)}
      </div>
    </details>
    <details><summary>Season honours</summary>
      {managedLeague && (career.pendingWorldCrownSeasons ?? []).map(season => <p key={season} role="status">
        {career.worldCrownReviewErrors?.[season] ? <>World Crown review for season {season} could not finish.{" "}
          <button type="button" className="button button-secondary" onClick={() => setCareer(retryWorldCrownReview(career, season))}>Retry review</button></>
          : <>World Crown review for season {season} is in progress.</>}
      </p>)}
      {(career.awardHistory ?? []).filter(a => (a.leagueId === leagueId && a.leagueName === leagueName) || (a.leagueId === "career-world" && managedLeague && !career.pendingWorldCrownSeasons?.includes(a.season))).slice(-20).reverse().map(a => <p key={a.id}><strong>{awardDisplayName(a.award)}</strong> · {a.playerName} · Season {a.season}</p>)}
      {(career.managerAwardHistory ?? []).filter(a => a.leagueId === leagueId).slice(-8).reverse().map(a => <p key={a.id}><strong>{awardDisplayName(a.award)}</strong> · {a.managerName} · Season {a.season}</p>)}
      {background && archive?.playerAwards?.map(a => <p key={a.id}><strong>{awardDisplayName(a.award)}</strong> · {a.playerName} · Season {archive.season}</p>)}
      {archivedManager && <p><strong>{awardDisplayName(archivedManager.award)}</strong> · {archivedManager.managerName} · Season {archivedManager.season}</p>}
      {!background && !(career.awardHistory ?? []).some(a => a.leagueId === leagueId && a.leagueName === leagueName) && <p>No completed league honours recorded yet.</p>}
    </details>
    <details onToggle={e => setShowTeam(e.currentTarget.open)}><summary>Team of the Season</summary>
      {teamArchive?.teamOfSeason?.length === 11 ? <>
        <p>Season {teamArchive.season} · 4–3–3 · selected from recorded league performances</p>
        <div className="league-history-team-of-season">
          {(["GK", "DEF", "MID", "FWD"] as const).map(position => <div className="league-history-team-line" key={position}>
            {teamArchive.teamOfSeason!.filter(p => p.position === position).map(p => <article key={p.playerId}>
              <small>{p.position} · {p.performanceScore}/100</small>{onPlayerProfile ? <button type="button" className="text-button" onClick={() => onPlayerProfile(p.playerId)}>{p.playerName}</button> : <strong>{p.playerName}</strong>}
              <span>{p.clubName} · {p.appearances} apps · {p.goals}G · {p.assists}A</span>
            </article>)}
          </div>)}
        </div>
      </> : <p>No complete Team of the Season has been recorded for this league and season.</p>}
    </details>
    <details onToggle={e => setShowMonthly(e.currentTarget.open)}><summary>Monthly awards</summary>
      {(background ? archivedMonthly : awards).length ? (background ? archivedMonthly : awards).map(a => <p key={a.id}><strong>{awardDisplayName(a.kind)}</strong> · {a.winnerName} · {a.month}</p>) : <p>{background && (background.rosterMarketVersion ?? 1) < 10 ? "This older archive lacks the match evidence needed for monthly awards." : "No completed monthly awards recorded yet."}</p>}
    </details>
    {managedLeague && <details><summary>Competition payments</summary>
      {(career.competitionPayments ?? []).filter(p => p.clubId === club.id).slice(-20).reverse().map(p => <p key={p.id}>{p.competition} · {p.reason} · <strong>{formatMoney(p.amount)}</strong></p>)}
      {!(career.competitionPayments ?? []).some(p => p.clubId === club.id) && <p>No payments recorded yet.</p>}
    </details>}
    {managedLeague && <details><summary>Set season squad incentives</summary>
      <p>Offer a squad pool or an individual bonus before the first competitive match. Larger offers can lift morale. Payment depends on reaching the target.</p>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"end"}}>
        <label>Competition<br/><select className="compact-select" value={competition} onChange={e => {setCompetition(e.target.value);setTarget(e.target.value === leagueId ? 4 : 1);setMessage("");}}>
          <option value={leagueId}>{competitionDisplayName(leagueName)}</option>
          {cupOptions.map(c => <option key={c.name} value={c.name}>{competitionDisplayName(c.name)}</option>)}
        </select></label>
        <label>Target<br/><select className="compact-select" value={target} onChange={e => setTarget(Number(e.target.value))}>
          {isLeague ? Array.from({length:clubCount},(_,i) => <option key={i} value={i+1}>Finish {i+1} or higher</option>) :
            <><option value={1}>Win the cup</option><option value={2}>Reach the final</option></>}
        </select></label>
        <label>Recipient<br/><select className="compact-select" value={playerId} onChange={e => {setPlayerId(e.target.value);setMessage("");}}>
          <option value="">Whole squad</option>{recipients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select></label>
        <label>{playerId ? "Player bonus (£)" : "Bonus pool (£)"}<br/><input className="field-input" type="number" min="1" step="1" value={pool} onChange={e => setPool(Number(e.target.value))}/></label>
        <button type="button" className="button button-secondary" disabled={!!saved} onClick={submit}>Offer incentive</button>
      </div>
      {saved && <p>Agreed · {formatMoney(saved.pool)} · {saved.kind === "League" ? "Top " + saved.target : saved.target === 1 ? "Win cup" : "Reach final"}</p>}
      {message && <p role="status">{message}</p>}
    </details>}
  </section>;
}

export function CupDrawLedger({ career }: { career: Career }) {
  const [selected, setSelected] = useState("");
  const names = [...new Set([career.domesticCup?.name, ...(career.continentalCompetitions ?? []).map(c => c.name)].filter((n): n is string => Boolean(n)))];
  const name = names.includes(selected) ? selected : career.domesticCup?.name ?? names[0];
  const fixtures = [...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
    .filter(f => f.season === career.season && f.competitionName === name)
    .sort((a,b) => (a.competitionRound ?? 0) - (b.competitionRound ?? 0) || a.id.localeCompare(b.id));
  const selectedCompetition = career.continentalCompetitions?.find(c => c.name === name);
  const byes = name === career.domesticCup?.name
    ? career.domesticCup?.firstRoundByeClubIds ?? career.domesticCup?.byeClubIds
    : selectedCompetition?.firstRoundByeClubIds ?? selectedCompetition?.byeClubIds;
  const isDomestic = name === career.domesticCup?.name;
  const totalRounds = (isDomestic ? career.domesticCup?.totalRounds : selectedCompetition?.totalRounds) ?? 1;
  const country = selectedCompetition?.country ?? career.domesticCup?.country;
  const countryTier = Math.min(...career.clubs.filter(c => c.country === country).map(c => leagueDefinition(c.leagueId).tier));
  const tier = isDomestic ? (Number.isFinite(countryTier) ? countryTier : 1) : cupRewardTier(selectedCompetition?.scope, Number.isFinite(countryTier) ? countryTier : 1);
  const honours = (career.awardHistory ?? []).filter(a => a.leagueName === name).slice(-12).reverse();
  if (!name && !(career.worldLeagueHistory ?? []).some(s => s.nationalCupTies?.length || s.leagueCupTies?.length)) return null;
  return <>
  {name && <section className="panel cup-draw-ledger"><details>
    <summary>Official cup draw ledger</summary>
    <label>Competition <select className="compact-select" value={name} onChange={e => setSelected(e.target.value)}>
      {names.map(n => <option key={n} value={n}>{competitionDisplayName(n)}</option>)}
    </select></label>
    <p>Published ties are retained here. The next draw follows the previous round.</p>
    {fixtures.map(f => <div key={f.id} className="cup-draw-tie"><small>Round {f.competitionRound} · {f.date}</small>
      <span>{getClub(career, f.homeClubId).name} v {getClub(career, f.awayClubId).name}</span>
      <strong>{f.played ? `${f.homeGoals}–${f.awayGoals}` : "Drawn"}</strong></div>)}
    {byes?.map(id => <p key={id}>{getClub(career, id).name} · first-round bye</p>)}
    <div className="cup-prize-grid">
      <div><CompetitionBadge name={name}/><CompetitionTrophy name={name}/><strong>Competition rewards</strong></div>
      {Array.from({length: totalRounds}, (_,i) => <div key={i}><small>Round {i+1}{i+1 === totalRounds ? " · Final" : ""}</small>
        <strong>{formatMoney(cupPrize(tier,i+1,totalRounds,true,i+1 === totalRounds,name,country))}</strong><small>Win payment</small>
        <small>{formatMoney(cupPrize(tier,i+1,totalRounds,false,i+1 === totalRounds,name,country))} participation</small></div>)}
    </div>
    {honours.length > 0 && <div><strong>Competition awards</strong>{honours.map(a => <p key={a.id}>{awardDisplayName(a.award)} · {a.playerName} · Season {a.season}</p>)}</div>}
  </details></section>}
  <BackgroundCupLedger career={career}/>
  </>;
}
