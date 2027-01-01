"use client";
import { useState } from "react";
import { answerContextualInterview, openContextualInterview, getContextualInterviewJournalist, getContextualInterviewQuestion, getClub, getCalendarDate, getNextTransferDeadline, type Career } from "@/lib/game";
import { contextualMediaQuestions, type MediaEventContext } from "@/lib/contextual-media";
import { MediaIdentity } from "./media-identity";
import JournalistScene from "./journalist-scene";
import WrittenConversation from "./written-conversation";
import { conversationFacts } from "@/lib/conversation-grounding";

export default function ContextualInterviews({ career, setCareer }: { career: Career; setCareer: (c: Career) => void }) {
  const [kind, setKind] = useState<MediaEventContext>("Exclusive interview");
  const club = getClub(career);
  const available: { kind: MediaEventContext; subject: string; id: string }[] = [{ kind: "Exclusive interview", subject: club.name, id: career.id }];
  const sale = (career.transferStories ?? []).filter(s => s.clubId === club.id && s.season === career.season).at(-1);
  if (sale) available.push({ kind: "Exclusive interview", subject: sale.playerName + " transfer", id: sale.id });
  if (career.lastReport) available.push({ kind: "Post-match", subject: career.lastReport.headline, id: career.lastReport.fixtureId });
  for (const t of (career.transferHistory ?? []).filter(t => t.toClubId === club.id).slice(-3))
    available.push({ kind: "New signing", subject: t.playerName, id: t.id });
  const next = career.fixtures.filter(f => !f.played && [f.homeClubId,f.awayClubId].includes(club.id)).sort((a,b)=>a.date.localeCompare(b.date))[0];
  if (next?.competition === "national-cup" && (next.competitionRound ?? 0) >= 5) available.push({ kind: "Cup final", subject: next.competitionName ?? "Cup final", id: next.id });
  if ((career.pressPressure ?? 0) >= 55) available.push({ kind: "Managerial crisis", subject: club.name, id: "pressure-" + career.season + "-" + career.round });
  if (next) {
    available.push({ kind: "Pre-match", subject: "Stadium tunnel · " + next.id, id: "tunnel-" + next.id });
    available.push({ kind: "Television", subject: "Match preview", id: next.id });
    available.push({ kind: "Local radio", subject: "Club preparations", id: next.id });
  }
  const deadline = getNextTransferDeadline(career);
  if (deadline.date === getCalendarDate(career)) available.push({ kind: "Deadline day", subject: "Transfer planning", id: deadline.date });
  if (club.balance < 0) available.push({ kind: "Financial review", subject: club.name, id: "finance-" + career.season });
  if (!career.fixtures.some(f => f.played && [f.homeClubId,f.awayClubId].includes(club.id))) available.push({ kind: "New appointment", subject: club.name, id: career.id + "-" + club.id });

  const previousSeason = (career.leagueHistory ?? []).filter(a => a.season === career.season - 1).flatMap(a => a.table).find(r => r.clubId === club.id);
  if (previousSeason?.promoted) available.push({ kind: "Promotion", subject: club.name, id: "promotion-" + career.season });
  if (previousSeason?.relegated) available.push({ kind: "Relegation", subject: club.name, id: "relegation-" + career.season });
  const disciplinary = (career.matchArchive ?? []).filter(f => [f.homeClubId,f.awayClubId].includes(club.id)).flatMap(f => (f.events ?? []).filter(e => e.clubId === club.id && e.type === "red-card")).at(-1);
  if (disciplinary) available.push({ kind: "Disciplinary", subject: disciplinary.playerName ?? "Red card", id: disciplinary.id });
  const retired = career.players.filter(p => p.retired && p.retiredFromClubId === club.id).at(-1);
  if (retired) available.push({ kind: "Retirement", subject: retired.name, id: retired.id });
  const emergency = (career.matchArchive ?? []).filter(f => [f.homeClubId, f.awayClubId].includes(club.id))
    .flatMap(f => (f.events ?? []).filter(e => e.clubId === club.id && e.type === "injury" && e.injuryKind === "head")).at(-1);
  if (emergency) available.push({ kind: "Emergency", subject: emergency.playerName ?? "Player welfare", id: emergency.id });
  const acquisition = career.ownershipCareer?.history.find(e => e.clubId === club.id && e.kind === "Acquisition");
  if (acquisition) available.push({ kind: "Ownership", subject: club.name, id: acquisition.id });
  const ownershipAnnouncement = career.news.find(n => n.relatedClubIds?.includes(club.id)
    && n.source === "Ownership statement" && /ownership|takeover|acquir/i.test(n.headline));
  if (ownershipAnnouncement && !acquisition) available.push({ kind: "Ownership", subject: club.name, id: ownershipAnnouncement.id });
  const choices = available.filter(a => a.kind === kind);
  const current = (career.contextualInterviews ?? []).find(i => i.clubId === club.id && !i.completed);
  const question = current ? getContextualInterviewQuestion(career, current) : null;
  const journalist = current ? getContextualInterviewJournalist(career, current) : null;
  return <section className="media-office-drivers"><h3>Interview Desk</h3>
    {current && question ? <>{journalist && (current.kind === "Post-match" || current.kind === "Pre-match" || (current.kind === "Television" && current.subject === "Match preview")
      ? <JournalistScene person={journalist} question={question.prompt} tunnel caption={current.kind + " · Question " + (current.answers.length + 1)} />
      : <><MediaIdentity person={journalist} outlet={journalist.outlet}/><p>{current.kind} · Question {current.answers.length + 1} of {contextualMediaQuestions(current.kind, current.subject, current.answers).length}</p><h4>{question.prompt}</h4></>)}
      {question.options.map(a => <button className="button button-secondary" key={a} onClick={() => setCareer(answerContextualInterview(career, current.id, a))}>{a}</button>)}
      <WrittenConversation key={current.id + current.answers.length} context="media" question={question.prompt} facts={conversationFacts(career, current.subject, undefined, journalist?.id)} history={current.answers.map((answer, i) => ({ question: current.questions?.[i] ?? "Question " + (i + 1), answer }))}
        onSubmit={(text, followUp) => setCareer(answerContextualInterview(career, current.id, text, followUp))} /></>
      : <><label>Interview Type <select value={kind} onChange={e => setKind(e.target.value as MediaEventContext)}>
        {[...new Set(available.map(a => a.kind))].map(k => <option key={k}>{k}</option>)}</select></label>
        {choices.map(a => <button className="button button-secondary" key={a.id} disabled={Boolean(career.contextualInterviews?.some(i => i.id === club.id + ":" + a.kind + ":" + a.id))}
          onClick={() => setCareer(openContextualInterview(career, a.kind, a.subject, a.id))}>Interview · {a.subject}</button>)}</>}
    {(career.contextualInterviews ?? []).filter(i => i.clubId === club.id && i.completed).slice(-5).reverse().map(i => <details key={i.id}><summary>{i.kind} · {i.subject}</summary><p>{getContextualInterviewJournalist(career, i).name} · {i.date}</p><ol>{i.answers.map((a,n) => <li key={n}>{i.questions?.[n] && <strong>{i.questions[n]} </strong>}{a}</li>)}</ol></details>)}
  </section>;
}
