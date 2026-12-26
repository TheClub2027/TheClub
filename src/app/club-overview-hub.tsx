"use client";

import { useMemo } from "react";
import { Activity, ArrowRight, CalendarDays, ClipboardList, Dumbbell, Mail, Search, Shield } from "lucide-react";
import { getClub, getClubProfessionalStandards, getManagerInbox, getMatchPreparation, getNextFixture, type Career } from "@/lib/game";
import { competitionDisplayName } from "@/lib/competition-names";
import ManagerPressure from "./manager-pressure";

function navigate(view: string) {
  document.dispatchEvent(new CustomEvent("the-club-view", { detail: view }));
}

export default function ClubOverviewHub({ career, onAdvance, seasonEnd }: { career: Career; onAdvance: () => void; seasonEnd: boolean }) {
  const club = getClub(career);
  const fixture = getNextFixture(career);
  const opponent = fixture ? getClub(career, fixture.homeClubId === club.id ? fixture.awayClubId : fixture.homeClubId) : null;
  const prep = getMatchPreparation(career);
  const standards = useMemo(() => getClubProfessionalStandards(career), [career]);
  const messages = useMemo(() => getManagerInbox(career).filter(m => !m.read).slice(0, 3), [career]);
  const seniors = career.players.filter(p => p.clubId === club.id && !p.retired && (!p.squadLevel || p.squadLevel === "First team"));
  const injured = seniors.filter(p => (p.injuryWeeksRemaining ?? 0) > 0 || (p.suspensionMatchesRemaining ?? 0) > 0).length;
  const fitness = seniors.filter(p => p.condition != null);
  const average = fitness.length ? Math.round(fitness.reduce((n,p) => n + p.condition!, 0) / fitness.length) + "%" : "Unavailable";
  const link = (view: string, text: string) => <button type="button" onClick={() => navigate(view)}>{text} <ArrowRight size={13} /></button>;
  return <section className="club-hub" aria-label="Club overview dashboard">
    <div className="club-hub-match">
      <div className="club-hub-match-copy">
        <span className="club-hub-kicker"><CalendarDays size={14} /> Next Match</span>
        <h2>{opponent ? opponent.name : "Season Planning"}</h2>
        <p>{fixture ? new Date(fixture.date + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) + " · " + (fixture.homeClubId === club.id ? "Home" : "Away") + " · " + (fixture.competitionName ? competitionDisplayName(fixture.competitionName) : fixture.competition === "friendly" ? "Friendly" : "League match") : "No upcoming fixture scheduled"}</p>
        <div className="club-hub-actions"><button type="button" className="club-hub-primary" onClick={onAdvance}>{seasonEnd ? "Start Next Season" : "Advance Career"}</button>{link("tactics", "Open Tactics")}</div>
      </div>
      <ManagerPressure career={career} compact />
    </div>
    <div className="club-hub-grid">
      <article><header><Activity size={16} /> Team Availability</header><strong>{injured} <small>unavailable</small></strong><p>{seniors.length} first-team players · {average} average condition</p>{link("medical", "Open Medical")}</article>
      <article><header><Dumbbell size={16} /> Training</header><strong>{standards.trainingCulture}</strong><p>Coaching quality {standards.coachingQuality}/100 · Development ×{standards.trainingMultiplier.toFixed(2)}</p>{link("training", "Review Training")}</article>
      <article><header><Search size={16} /> Opposition Scouting</header><strong>{prep?.report ? "Report Ready" : prep?.assignment ? "Assignment Active" : "No Report Yet"}</strong><p>{prep?.report ? "Confidence " + prep.opponentConfidence + "/100 · " + (prep.opponentFormation ?? "Formation unknown") : "Commission a report for the next opponent."}</p>{link("scouting", "Open Scouting")}</article>
      <article><header><Shield size={16} /> Board Confidence</header><strong>{club.boardTrust}<small>/100</small></strong><p>{club.ambition ?? "No objective recorded"}</p>{link("board", "Review Board")}</article>
    </div>
    <section className="club-hub-messages"><header><span><Mail size={16} /> Key Messages</span>{link("inbox", "Open Inbox")}</header>
      {messages.length ? messages.map(m => <button type="button" key={m.id} onClick={() => navigate("inbox")}><span>{m.category}</span><strong>{m.subject}</strong><ArrowRight size={14} /></button>) : <p><ClipboardList size={15} /> No unread messages requiring review.</p>}
    </section>
  </section>;
}
