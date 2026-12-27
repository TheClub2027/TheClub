"use client";
import { useState } from "react";
import WrittenConversation from "./written-conversation";
import { MediaIdentity } from "./media-identity";
import { activePressJournalist, endPressConference, answerPressConferenceQuestion, delegatePressConference, getPressConferenceQuestion, pressConferenceLength, type Career, type ManagerInboxMessage } from "@/lib/game";

export default function PressInterview({ career, setCareer, message, onClose }: { career: Career; setCareer: (c: Career) => void; message: ManagerInboxMessage; onClose: () => void }) {
  const [toneOpen, setToneOpen] = useState(false);
  const [finished, setFinished] = useState(false);
  const fixtureId = message.id.replace("press-conference:", "");
  const question = getPressConferenceQuestion(career, fixtureId);
  const session = career.pressConferenceSessions?.[fixtureId];
  const journalist = activePressJournalist(career, fixtureId);
  const respond = (id: string) => {
    const next = answerPressConferenceQuestion(career, fixtureId, id);
    if (next === career) return;
    setCareer(next); setToneOpen(false);
    if (next.pressConferenceSessions?.[fixtureId]?.completed) setFinished(true);
  };
  if (finished) return <div className="press-interview-screen" role="dialog" aria-modal="true" aria-label="Interview summary">
    <header><div><p className="eyebrow">Press Room</p><h2>Interview Summary</h2></div></header>
    <main><MediaIdentity person={journalist} outlet={journalist.outlet}/><p>Your statements have been recorded in the media archive.</p>
      <ol>{session?.answers.map(a => <li key={a.questionId}>{a.label}</li>)}</ol>
      <button className="button button-primary" onClick={onClose}>Return to Club</button></main>
  </div>;
  return <div className="press-interview-screen" role="dialog" aria-modal="true" aria-label="Press interview">
    <header><div><p className="eyebrow">Press Room</p><h2>{message.subject || journalist.name}</h2><MediaIdentity person={journalist} outlet={journalist.outlet}/><p>{message.body}</p></div><button className="button button-secondary" onClick={onClose}>Close</button></header>
    <div className="press-interview-layout"><main>{question ? <><p className="eyebrow">Question {(session?.questionIndex ?? 0) + 1} of {pressConferenceLength(career, fixtureId)} · {question.topic}</p>
      <h3>{question.prompt}</h3><div className="press-interview-answers">{question.options.filter(o => toneOpen || !o.id.startsWith("tone-")).map(o => <button key={o.id} className="button button-secondary" onClick={() => respond(o.id)}>{o.label}</button>)}</div>
      <WrittenConversation key={question.id} context="media" question={question.prompt} history={(session?.answers ?? []).map(a => ({ question: a.questionId, answer: a.label }))} onSubmit={(text, followUp) => {
        const next = answerPressConferenceQuestion(career, fixtureId, question.options[0].id, text, followUp);
        if (next !== career) { setCareer(next); setToneOpen(false); if (next.pressConferenceSessions?.[fixtureId]?.completed) setFinished(true); }
      }} />
      <button className="button button-secondary" onClick={() => setToneOpen(!toneOpen)}>{toneOpen ? "Show fewer responses" : "More response styles"}</button></> : <p>This interview has ended.</p>}</main>
      <aside><h3>Conversation</h3>{session?.answers.length ? <ol>{session.answers.map(a => <li key={a.questionId}>{a.label}</li>)}</ol> : <p>Answers will appear here as the interview progresses.</p>}</aside></div>
    {question && <footer>{session && <button className="button button-secondary" onClick={() => { setCareer(endPressConference(career, fixtureId)); onClose(); }}>End Interview</button>}<button className="button button-secondary" onClick={() => { setCareer(delegatePressConference(career, fixtureId)); onClose(); }}>Delegate to Assistant</button></footer>}
  </div>;
}
