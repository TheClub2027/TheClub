"use client";
import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ClipboardList, Dumbbell, Activity, Users } from "lucide-react";
import { normalizeTacticalPhasePlan, tacticalPhasePlanForStyle, addCalendarDays, getCalendarDate, getClub, getClubProfessionalStandards, getPlayerTrainingOptions, getPlayerTrainingSummary, getTrainingFocusAttributes, setIndividualTrainingPlan, getSystemFamiliarity, getTrainingSessionForDate, getTrainingSessionDetails, setClubTrainingCulture, setPlayerTraining, setTrainingDay, type Career, type Player } from "@/lib/game";
import { TRAINING_FOCI, trainingWeekDates, indexTrainingFixtures, type TrainingDayPlan } from "@/lib/training-planner";
import { recommendIndividualTraining } from "@/lib/training-advice";
import { getPhaseTrainingFocus, rehearsalExposure } from "@/lib/training-rehearsal";
import { summarizeTrainingDay, summarizeTrainingEvidence, yesterdayTrainingSummary } from "@/lib/training-briefing";
import FormationPreview from "./training-formation-preview";
import { individualSystemScore, systemKey } from "@/lib/training-planner";
import { getTrainingTrend } from "@/lib/analytics-centre";
import { StaffPortrait, PlayerPortrait } from "./player-portrait";
import { resetTrainingDay } from "@/lib/game";

type Tab = "overview" | "team" | "individual" | "calendar";
const labelDate = (date: string, options: Intl.DateTimeFormatOptions) => new Date(date + "T12:00:00Z").toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
const signed = (n: number) => n > 0 ? "+" + n : String(n);
function Delta({ value }: { value: number | null }) {
  return <span className={"training-delta " + (value === null || value === 0 ? "neutral" : value > 0 ? "positive" : "negative")}>{value === null ? "—" : signed(value)}</span>;
}
export default function TrainingDesk({ career, setCareer, onPlayerProfile }: { career: Career; setCareer: (c: Career) => void; onPlayerProfile: (id: string) => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const today = getCalendarDate(career);
  const [week, setWeek] = useState(today);
  const [day, setDay] = useState(today);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [position, setPosition] = useState("All");
  const [period, setPeriod] = useState("28");
  const [playerPage, setPlayerPage] = useState(0);
  const club = getClub(career);
  const fixtureDates = useMemo(() => indexTrainingFixtures([...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]).get(career.clubId) ?? [], [career.fixtures, career.domesticCupFixtures, career.continentalFixtures, career.clubId]);
  const sessionFor = (date: string) => getTrainingSessionForDate(career, date, fixtureDates);
  const players = useMemo(() => career.players.filter(p => p.clubId === career.clubId && p.age >= 16 && !p.retired && (p.squadLevel === "First team" || career.lineup.includes(p.id))).sort((a,b) => a.name.localeCompare(b.name)), [career.players, career.clubId, career.lineup]);
  const standards = useMemo(() => getClubProfessionalStandards(career), [career]);
  const familiarity = useMemo(() => getSystemFamiliarity(career), [career]);
  const reports = useMemo(() => getTrainingTrend(career), [career]);
  const cutoff = addCalendarDays(today, -Number(period));
  const recent = reports.filter(r => r.date >= cutoff && r.date <= today);
  const selected = players.find(p => p.id === selectedId && (position === "All" || p.position === position)) ?? players.find(p => position === "All" || p.position === position);
  const change = (p: Player) => {
    const rows = recent.filter(r => r.playerId === p.id);
    return rows.length ? rows.reduce((n,r) => n + r.endOverall - r.startOverall, 0) : null;
  };
  const explanation = (p: Player) => {
    const rows = recent.filter(r => r.playerId === p.id);
    if (!rows.length) return "No training assessment recorded in this period.";
    const delta = change(p) ?? 0;
    const gains = new Map<string,number>();
    for (const row of rows) for (const [key,value] of Object.entries(row.changes)) gains.set(key,(gains.get(key) ?? 0) + (value ?? 0));
    const targets = [...gains].filter(([,value]) => value > 0).sort((a,b) => b[1] - a[1]).slice(0,2).map(([key]) => key.toUpperCase() === key ? key : key[0].toUpperCase() + key.slice(1)).join(" and ");
    return delta > 0 ? "Overall ability has improved in this period." + (targets ? " Gains recorded in " + targets + "." : "") : delta < 0 ? "Ability has declined. Review workload, fitness and match exposure." : p.trainingFocus === "Rest" ? "Recovery work is the current priority." : "Overall ability is steady. Continue monitoring the " + p.trainingFocus.toLowerCase() + " programme.";
  };
  const advice = selected ? recommendIndividualTraining(career, selected) : null;
  const selectedPlan = selected?.individualTrainingPlan?.focus === selected?.trainingFocus ? selected?.individualTrainingPlan : undefined;
  const applyAdvice = () => {
    if (!selected || !advice) return;
    const next = setPlayerTraining(career, selected.id, advice.focus);
    setCareer(advice.focus === "Rest" ? next : setIndividualTrainingPlan(next, selected.id, advice.priority, "Focused"));
  };
  const selectedPlayers = players.filter(p => position === "All" || p.position === position);
  const pageCount = Math.max(1, Math.ceil(selectedPlayers.length / 8));
  const safePage = Math.min(playerPage, pageCount - 1);
  const visiblePlayers = selectedPlayers.slice(safePage * 8, (safePage + 1) * 8);
  const playerSystem = (p: Player) => individualSystemScore(p.systemFamiliarity, systemKey(career.formation, career.style), p.roleFamiliarity ?? 55);
  const coaches = (club.staff ?? []).filter(p => /Coach|Assistant Manager|Fitness|Sports Scientist/.test(p.role));
  const lead = (club.staff ?? []).find(p => p.role === "Assistant Manager") ?? coaches[0];
  const plan = sessionFor(day);
  const updatePlan = (patch: Partial<TrainingDayPlan>) => setCareer(setTrainingDay(career, day, { ...plan, ...patch }));
  const days = trainingWeekDates(week);
  const phasePlan = normalizeTacticalPhasePlan(career.tacticalPhasePlan ?? tacticalPhasePlanForStyle(career.style));
  const exposure = rehearsalExposure(trainingWeekDates(today).map(sessionFor), career.style, phasePlan);
  const moveWeek = (n: number) => { const next = addCalendarDays(week, n * 7); setWeek(next); setDay(next); };
  const yesterday = addCalendarDays(today, -1);
  const latestAssessment = useMemo(() => summarizeTrainingEvidence(reports, career.clubId, today), [reports, career.clubId, today]);
  const yesterdayAssessment = useMemo(() => summarizeTrainingDay(reports, career.clubId, yesterday), [reports, career.clubId, yesterday]);
  const todaysPlan = sessionFor(today);
  const tomorrowPlan = sessionFor(addCalendarDays(today,1));
  const avg = players.length ? Math.round(players.reduce((n,p) => n + (p.condition ?? 100), 0) / players.length) : 0;
  const calendar = <section className="td-panel td-calendar">
    <header><div><small>WEEKLY TIMETABLE</small><h2>Training calendar</h2></div><div className="td-controls"><button onClick={() => moveWeek(-1)} aria-label="Previous week"><ChevronLeft size={16}/></button><b>{labelDate(days[0], {day:"numeric", month:"short"})} – {labelDate(days[6], {day:"numeric", month:"short"})}</b><button onClick={() => moveWeek(1)} aria-label="Next week"><ChevronRight size={16}/></button></div></header>
    <div className="td-week">{days.map(d => {
      const p = sessionFor(d);
      return <button key={d} className={"td-day " + (day === d ? "selected" : "")} onClick={() => setDay(d)}><small>{labelDate(d,{weekday:"short"})} {d === today ? "· Today" : ""}</small><strong>{labelDate(d,{day:"numeric",month:"short"})}</strong><span className="td-session"><i>AM</i>{p.focus}</span><span className="td-session"><i>PM</i>{p.afternoon}</span><em>{p.load} load</em></button>;
    })}</div>
    <div className="td-edit"><div><small>{getTrainingSessionDetails(career, day, fixtureDates).reason}</small><strong>{labelDate(day,{weekday:"long",day:"numeric",month:"short"})}</strong></div>
      <label>Morning<select disabled={day < today || plan.focus === "Matchday"} value={plan.focus} onChange={e => updatePlan({focus:e.target.value as TrainingDayPlan["focus"]})}>{TRAINING_FOCI.filter(f => f !== "Matchday").map(f => <option key={f}>{f}</option>)}</select></label>
      <label>Afternoon<select disabled={day < today || plan.focus === "Matchday"} value={plan.afternoon} onChange={e => updatePlan({afternoon:e.target.value as TrainingDayPlan["afternoon"]})}>{TRAINING_FOCI.filter(f => f !== "Matchday").map(f => <option key={f}>{f}</option>)}</select></label>
      <label>Workload<select disabled={day < today || plan.focus === "Matchday"} value={plan.load} onChange={e => updatePlan({load:e.target.value as TrainingDayPlan["load"]})}>{["Light","Normal","Intense"].map(f => <option key={f}>{f}</option>)}</select></label>
      {career.trainingSchedule?.[day] && <button className="td-action" disabled={day < today || plan.focus === "Matchday"} onClick={() => setCareer(resetTrainingDay(career, day))}>Restore automatic plan</button>}
    </div>
  </section>;
  return <div className="training-desk">
    <header className="td-heading"><div><small>FOOTBALL DEVELOPMENT</small><h1>Training</h1></div><span>{labelDate(today,{weekday:"short",day:"numeric",month:"long"})}</span></header>
    <nav className="td-tabs" aria-label="Training sections">{([["overview","Training overview",ClipboardList],["team","Team training",Dumbbell],["individual","Individual training",Activity],["calendar","Training calendar",CalendarDays]] as const).map(([id,title,Icon]) => <button key={id} aria-pressed={tab === id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}><Icon size={15}/>{title}</button>)}</nav>
    {tab === "overview" && <div className="td-overview">
      <section className="td-panel td-overview-week"><header><div><small>SESSION PLANNER</small><h2>This week</h2></div><button className="td-action" onClick={() => setTab("calendar")}>Edit calendar <ChevronRight size={14}/></button></header><div className="td-week">{trainingWeekDates(today).map(d => { const p = sessionFor(d); return <button key={d} className={"td-day " + (d === today ? "selected" : "")} onClick={() => { setDay(d); setWeek(d); setTab("calendar"); }}><small>{labelDate(d,{weekday:"short"})}{d === today ? " · Today" : ""}</small><strong>{p.focus}</strong><span className="td-session">{p.afternoon}</span><em>{p.load} load</em></button>; })}</div></section>
      <section className="td-panel td-overview-hero"><header><div><small>DAILY TRAINING BRIEF</small><h2>Training overview</h2></div><b>{career.formation} · {career.style}</b></header><div className="td-metrics"><span><small>TEAM FAMILIARITY</small><b>{familiarity.team}%</b></span><span><small>SQUAD CONDITION</small><b>{avg}%</b></span><span><small>COACHING QUALITY</small><b>{standards.coachingQuality}</b></span></div><div className="td-bar"><i style={{width:familiarity.team + "%"}}/></div><p>Team understanding combines the established system with the selected players’ familiarity. Tactical sessions and match minutes build it over time.</p></section>
      <section className="td-panel"><header><div><small>COACHING REPORT</small><h2>Daily briefing</h2></div><CalendarDays size={18}/></header><div className="td-brief-lines"><div><small>YESTERDAY</small><b>{sessionFor(yesterday).focus}</b></div><div><small>TODAY</small><b>{todaysPlan.focus} / {todaysPlan.afternoon}</b></div><div><small>TOMORROW</small><b>{tomorrowPlan.focus} · {tomorrowPlan.load}</b></div></div><p>{yesterdayTrainingSummary(yesterdayAssessment)}</p>{!yesterdayAssessment && latestAssessment && <small>Last recorded assessment · {latestAssessment.date}</small>}<p>Training is delivered automatically{lead ? " by " + lead.name : " by the coaching group"}. Review the inbox for daily reports.</p><button className="td-action" onClick={() => setTab("calendar")}>Open training calendar <ChevronRight size={14}/></button></section>
      <section className="td-panel"><header><div><small>CURRENT SYSTEM</small><h2>{career.formation} · {career.style}</h2></div></header><FormationPreview career={career}/></section>
      <section className="td-panel"><header><div><small>TEAM PROGRAMME</small><h2>Team training</h2></div><Dumbbell size={18}/></header><p>{standards.trainingCulture} · {career.style} · {career.formation}</p><button className="td-action" onClick={() => setTab("team")}>Review team training <ChevronRight size={14}/></button></section>
      <section className="td-panel"><header><div><small>PLAYER DEVELOPMENT</small><h2>Individual training</h2></div><Activity size={18}/></header><p>{players.length} players in the first-team programme · {recent.filter(r => r.endOverall > r.startOverall).length} recent positive development records.</p><button className="td-action" onClick={() => setTab("individual")}>Review player plans <ChevronRight size={14}/></button>{players.filter(p => change(p) !== null && change(p) !== 0).slice(0,4).map(p => <div className="td-brief-lines" key={p.id}><div><b>{p.name}</b><Delta value={change(p)}/></div></div>)}</section>
    </div>}
    {tab === "team" && <><div className="td-team-grid">
      <section className="td-panel"><header><div><small>TEAM PROGRAMME</small><h2>Training approach</h2></div><b>{standards.coachingQuality} / 100</b></header>
        <p>Coaches run the programme as the calendar advances. Set the balance for the squad.</p>
        <div className="td-approaches">{(["Recovery-first","Balanced week","High-performance"] as const).map(c => <button key={c} aria-pressed={standards.trainingCulture === c} className={standards.trainingCulture === c ? "selected" : ""} onClick={() => setCareer(setClubTrainingCulture(career,c))}><strong>{c}</strong><small>{c === "Recovery-first" ? "Lower load · more recovery" : c === "Balanced week" ? "Steady development and recovery" : "Higher development · greater load"}</small></button>)}</div>
        <div className="td-metrics"><span><small>SQUAD</small><b>{players.length}</b></span><span><small>CONDITION</small><b>{avg}%</b></span><span><small>COACHING</small><b>{standards.coachingQuality}</b></span></div>
      </section>
      <section className="td-panel"><FormationPreview career={career}/><header><div><small>TACTICAL LEARNING</small><h2>Formation familiarity</h2></div><b>{career.formation}</b></header>
        <div className="td-score">{familiarity.team}% <small>TEAM UNDERSTANDING</small></div><div className="td-bar"><i style={{width:familiarity.team + "%"}}/></div>
        <p>Understanding grows with relevant sessions and match minutes. New arrivals bring their own experience.</p>
        <div className="td-mini-list">{([["In possession", exposure.phases["In possession"]], ["In transition", exposure.phases["In transition"]], ["Out of possession", exposure.phases["Out of possession"]]] as const).map(([phase, value]) => <div key={phase}><span>{phase} · weekly rehearsal</span><b>{value.toFixed(1)} weighted sessions</b></div>)}</div>
        <details className="td-more"><summary>Recommended drills for current instructions</summary><div className="td-mini-list">{(["In possession", "In transition", "Out of possession"] as const).map(phase => <div key={phase}><span>{phase}</span><b>{getPhaseTrainingFocus(phasePlan, phase).slice(0, 2).join(" · ")}</b></div>)}</div></details>
        <div className="td-mini-list">{[...familiarity.individuals].sort((a,b)=>a.score-b.score).slice(0,4).map(p => <div key={p.id}><span>{p.name}</span><b>{p.score}%</b></div>)}</div><details className="td-more"><summary>All individual familiarity · {familiarity.individuals.length}</summary><div className="td-mini-list">{familiarity.individuals.map(p => <div key={p.id}><span>{p.name}</span><b>{p.score}%</b></div>)}</div></details>
      </section>
    </div><button className="td-action" onClick={() => setTab("calendar")}>Edit weekly sessions <ChevronRight size={14}/></button><section className="td-panel"><header><div><small>COACHING STAFF</small><h2>Training delivery</h2></div><Users size={18}/></header><div className="td-coach-strip">{coaches.slice(0,6).map(p => <article key={p.id}><StaffPortrait id={p.id} name={p.name} age={p.age} sourcePlayerId={p.formerPlayerId} className="people-person-avatar"/><strong>{p.name}</strong><small>{p.role} · {p.ability}</small></article>)}</div>{coaches.length > 6 && <details className="td-more"><summary>More coaches · {coaches.length-6}</summary><div className="td-mini-list">{coaches.slice(6).map(p=><div key={p.id}><span>{p.name} · {p.role}</span><b>{p.ability}</b></div>)}</div></details>}</section></>}
    {tab === "calendar" && calendar}
    {tab === "individual" && <section className="td-panel"><header><div><small>PLAYER DEVELOPMENT</small><h2>Individual plans</h2></div><div className="td-controls"><select aria-label="Position filter" value={position} onChange={e => {setPosition(e.target.value); setPlayerPage(0);}}>{["All","GK","DEF","MID","FWD"].map(p => <option key={p}>{p}</option>)}</select><select aria-label="Development period" value={period} onChange={e => setPeriod(e.target.value)}><option value="7">7 days</option><option value="28">28 days</option><option value="90">90 days</option></select></div></header>
      <div className="td-individual"><div className="td-table-wrap"><table><thead><tr><th>Player</th><th>OVR</th><th>Change</th><th>Focus</th><th>System</th><th>Assistant advice</th></tr></thead><tbody>{visiblePlayers.map(p => <tr key={p.id} className={selected?.id === p.id ? "selected" : ""}><td><button onClick={() => setSelectedId(p.id)}>{p.name}<small>{p.position} · {p.age}</small></button></td><td><b>{p.overall}</b></td><td><Delta value={change(p)}/></td><td><select aria-label={"Training focus for " + p.name} value={p.trainingFocus} onChange={e => setCareer(setPlayerTraining(career,p.id,e.target.value))}>{getPlayerTrainingOptions(p).map(f => <option key={f}>{f}</option>)}</select></td><td>{playerSystem(p)}%</td><td><button className="td-advice-link" onClick={() => setSelectedId(p.id)}>{recommendIndividualTraining(career,p).focus} <ChevronRight size={12}/></button></td></tr>)}</tbody></table><div className="td-page-controls"><span>{selectedPlayers.length} players · Page {safePage + 1} of {pageCount}</span><button disabled={safePage === 0} onClick={() => setPlayerPage(safePage - 1)}>Previous</button><button disabled={safePage + 1 >= pageCount} onClick={() => setPlayerPage(safePage + 1)}>Next</button></div></div>
      {selected && <aside className="td-detail"><PlayerPortrait id={selected.id} name={selected.name} age={selected.age} size="tiny"/><h3>{selected.name}</h3><div className="td-score">{selected.overall} <Delta value={change(selected)}/></div><small>OVERALL ABILITY</small><p>{explanation(selected)}</p><h4>Assistant’s recommendation</h4>{advice && <><p>{advice.reason}</p><button className="td-action" disabled={selected.trainingFocus === advice.focus && (advice.focus === "Rest" || (selectedPlan?.priority === advice.priority && selectedPlan?.intensity === "Focused"))} onClick={applyAdvice}>{selected.trainingFocus === advice.focus ? "Apply recommended priority" : "Apply " + advice.focus}</button></>}<h4>Development focus</h4><p>{selected.trainingFocus} · {getPlayerTrainingSummary(selected).focusAttributes.join(", ") || "Recovery and general work"}</p>{selected.trainingFocus !== "Rest" && getTrainingFocusAttributes(selected.trainingFocus).length > 0 && <div className="td-plan-controls">  <label>Priority attribute<select value={selectedPlan?.priority ?? ""} onChange={e => setCareer(setIndividualTrainingPlan(career,selected.id,(e.target.value || null) as import("@/lib/game").PlayerAttributeKey | null,selectedPlan?.intensity ?? "Focused"))}>    <option value="">Even distribution</option>{getTrainingFocusAttributes(selected.trainingFocus).map(key => <option key={key} value={key}>{key[0].toUpperCase() + key.slice(1)}</option>)}  </select></label>  <label>Individual workload<select value={selectedPlan?.intensity ?? "Focused"} onChange={e => setCareer(setIndividualTrainingPlan(career,selected.id,selectedPlan?.priority ?? null,e.target.value as "Steady" | "Focused" | "Intensive"))}>    {["Steady","Focused","Intensive"].map(value => <option key={value}>{value}</option>)}  </select></label>  <p>Intensive work increases development speed and reduces recovery. Steady work eases the load.</p></div>}<button onClick={() => onPlayerProfile(selected.id)}>Open player profile <ChevronRight size={14}/></button></aside>}</div>
    </section>}

  </div>;
}
