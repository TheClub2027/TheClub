"use client";

import { useMemo } from "react";
import { Activity, ArrowRight, ExternalLink, CalendarDays, ClipboardList, Dumbbell, Mail, Search, Wallet, Trophy } from "lucide-react";
import { getClub, getClubProfessionalStandards, getManagerInbox, getMatchPreparation, getNextFixture, getTable, getScoutingBudget, estimateMatchdayGate, getCalendarDate, getTrainingSessionForDate, getSystemFamiliarity, addCalendarDays, type Career } from "@/lib/game";
import { competitionDisplayName } from "@/lib/competition-names";
import ManagerPressure from "./manager-pressure";
import ClubCrest from "./club-crest";
import { getTrainingTrend } from "@/lib/analytics-centre";

function navigate(view: string) {
  document.dispatchEvent(new CustomEvent("the-club-view", { detail: view }));
}
const money = (value: number) => new Intl.NumberFormat("en-GB", {style:"currency", currency:"GBP", notation:"compact", maximumFractionDigits:1}).format(value);

export default function ClubOverviewHub({ career, onAdvance, seasonEnd, onOpenMessage }: { career: Career; onAdvance: () => void; seasonEnd: boolean; onOpenMessage: (id: string) => void }) {
  const club = getClub(career);
  const fixture = getNextFixture(career);
  const home = fixture ? getClub(career, fixture.homeClubId) : null;
  const away = fixture ? getClub(career, fixture.awayClubId) : null;
  const opponent = fixture ? (fixture.homeClubId === club.id ? away : home) : null;
  const prep = getMatchPreparation(career);
  const standards = useMemo(() => getClubProfessionalStandards(career), [career]);
  const messages = useMemo(() => getManagerInbox(career).filter(m => !m.read).slice(0, 3), [career]);
  const table = useMemo(() => getTable(career), [career]);
  const form = useMemo(() => {
    if (!opponent) return [];
    return [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
      .filter(f => f.played && f.homeGoals != null && f.awayGoals != null && (f.homeClubId === opponent.id || f.awayClubId === opponent.id))
      .sort((a,b) => b.date.localeCompare(a.date) || b.round - a.round).slice(0,5)
      .reverse().map(f => {
        const difference = (f.homeGoals ?? 0) - (f.awayGoals ?? 0);
        const score = f.homeClubId === opponent.id ? difference : -difference;
        return score > 0 ? "W" : score < 0 ? "L" : "D";
      });
  }, [career, opponent]);
  const training = useMemo(() => getTrainingTrend(career).slice(-28), [career]);
  const trainingToday = getCalendarDate(career);
  const trainingPlan = getTrainingSessionForDate(career, trainingToday);
  const trainingTomorrow = getTrainingSessionForDate(career, addCalendarDays(trainingToday, 1));
  const system = getSystemFamiliarity(career);
  const trainingChange = training.length ? training.reduce((n, r) => n + r.endOverall - r.startOverall, 0) : null;
  const gate = home && away ? estimateMatchdayGate(home, away, fixture?.date, getCalendarDate(career)) : null;
  const seniors = career.players.filter(p => p.clubId === club.id && !p.retired && (!p.squadLevel || p.squadLevel === "First team"));
  const injured = seniors.filter(p => (p.injuryWeeksRemaining ?? 0) > 0 || (p.suspensionMatchesRemaining ?? 0) > 0).length;
  const fitness = seniors.filter(p => p.condition != null);
  const average = fitness.length ? Math.round(fitness.reduce((n,p) => n + p.condition!, 0) / fitness.length) + "%" : "Unavailable";
  const link = (view: string, label: string) => <button type="button" onClick={() => navigate(view)}>{label} <ArrowRight size={13} /></button>;
  const rank = table.findIndex(row => row.clubId === club.id);
  const rows = table.slice(0, 5);
  if (rank >= 5) rows.push(table[rank]);
  const buildCommit = process.env.NEXT_PUBLIC_BUILD_COMMIT ?? "local";
  const buildHost = process.env.NEXT_PUBLIC_BUILD_URL ?? "";
  const buildUrl = /^[a-z0-9.-]+\.vercel\.app$/i.test(buildHost) ? "https://" + buildHost : null;
  return <section className="club-hub" aria-label="Club overview dashboard">
    <div className="hub-build-status"><span><i aria-hidden="true" /> {buildUrl ? "Deployment" : "Local build"} · {buildCommit === "local" ? "Development" : buildCommit.slice(0, 8)}{buildUrl ? " · " + (process.env.NEXT_PUBLIC_BUILD_ENV ?? "preview") : ""}</span>{buildUrl && <a href={buildUrl} target="_blank" rel="noreferrer">Open this deployment <ExternalLink size={12}/></a>}</div>
    <div className="club-hub-match">
      <div className="club-hub-match-copy">
        <span className="club-hub-kicker"><CalendarDays size={14} /> Next fixture</span>
        <div className="hub-opponent-identity">{opponent && <ClubCrest club={opponent} size="large" />}<h2>{opponent ? opponent.name : "Season planning"}</h2></div>
        <p>{fixture ? new Date(fixture.date + "T12:00:00Z").toLocaleDateString("en-GB", {weekday:"short", day:"numeric", month:"short", timeZone:"UTC"}) + " · " + (fixture.kickoffTime ?? "15:00") + " · " + (fixture.homeClubId === club.id ? "Home" : "Away") + " · " + (fixture.competitionName ? competitionDisplayName(fixture.competitionName) : fixture.competition === "friendly" ? "Friendly" : "League") : "No upcoming fixture scheduled"}</p>
        {fixture && home && gate && <div className="hub-fixture-facts">
          <div><small>Stadium</small><b>{home.stadium.name}</b></div>
          <div><small>Capacity</small><b>{home.stadium.capacity.toLocaleString("en-GB")}</b></div>
          <div><small>Expected attendance</small><b>{gate.attendance.toLocaleString("en-GB")}</b></div>
          <div><small>Opponent form</small><b className="hub-form">{form.length ? form.map((r,i) => <i key={i} className={"form-" + r.toLowerCase()}>{r}</i>) : "No results yet"}</b></div>
        </div>}
        <div className="club-hub-actions"><button type="button" className="club-hub-primary" onClick={onAdvance}>{seasonEnd ? "Start next season" : "Advance career"}</button>{link("tactics", "Open tactics")}</div>
      </div>
      <ManagerPressure career={career} compact />
    </div>
    <div className="hub-dashboard-grid">
      <section className="hub-league"><header><span><Trophy size={16}/> League table</span>{link("table", "Full table")}</header>
        <div className="hub-league-row hub-league-head"><span>#</span><span>Club</span><span>P</span><span>GD</span><span>Pts</span></div>
        {rows.map(row => <div key={row.clubId} className={"hub-league-row" + (row.clubId === club.id ? " hub-current" : "")}><span>{table.indexOf(row)+1}</span><b>{getClub(career,row.clubId).name}</b><span>{row.played}</span><span>{row.goalsFor-row.goalsAgainst}</span><b>{row.points}</b></div>)}
      </section>
      <section className="hub-finance"><header><span><Wallet size={16}/> Club finances</span>{link("finance", "Finances")}</header>
        {[["Club balance",club.balance],["Transfer funds",club.transferBudget],["Scouting funds",getScoutingBudget(career)]].map(([label,value]) => <div className="hub-finance-row" key={label}><span>{label}</span><strong>{money(Number(value))}</strong></div>)}
      </section>
      <section className="hub-team"><header><span><Activity size={16}/> Team status</span></header>
        <div><b>{injured} unavailable</b><small>{seniors.length} first-team · {average} condition</small>{link("medical", "Medical")}</div>
        <div><b><Dumbbell size={13}/> {trainingPlan.focus}</b><small>Tomorrow: {trainingTomorrow.focus} · System {system.team}% · Coaching {standards.coachingQuality}/100 · {trainingChange == null ? "No recent training samples" : (trainingChange >= 0 ? "+" : "") + trainingChange + " ability points across " + training.length + " recent player sessions"}</small>{link("training", "Training")}</div>
        <div><b><Search size={13}/> {prep?.report ? "Report ready" : prep?.assignment ? "Assignment active" : "Scouting pending"}</b><small>{prep?.report ? "Confidence " + prep.opponentConfidence + "/100" : "Commission next opponent analysis"}</small>{link("scouting", "Scouting")}</div>
      </section>
    </div>
    <section className="club-hub-messages"><header><span><Mail size={16}/> Key messages</span>{link("inbox", "Open inbox")}</header>
      {messages.length ? messages.map(m => <button type="button" key={m.id} onClick={() => onOpenMessage(m.id)}><span>{m.category}</span><strong>{m.subject}</strong><ArrowRight size={14}/></button>) : <p><ClipboardList size={15}/> No unread messages requiring review.</p>}
    </section>
  </section>;
}
