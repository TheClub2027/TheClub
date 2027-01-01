"use client";
import { answerContextualInterview, getContextualInterviewJournalist, getContextualInterviewQuestion, openContextualInterview, type Career } from "@/lib/game";
import type { MediaEventContext } from "@/lib/contextual-media";
import JournalistScene from "./journalist-scene";
import WrittenConversation from "./written-conversation";
import { conversationFacts } from "@/lib/conversation-grounding";

export default function TunnelInterview({ career, setCareer, kind, eventId, onClose }: {
  career: Career; setCareer: (c: Career) => void; kind: MediaEventContext; eventId: string; onClose: () => void;
}) {
  const id = career.clubId + ":" + kind + ":" + eventId;
  const interview = career.contextualInterviews?.find(i => i.id === id);
  const question = interview && getContextualInterviewQuestion(career, interview);
  const journalist = interview && getContextualInterviewJournalist(career, interview);
  return <div className="press-interview-screen tunnel-interview" role="dialog" aria-modal="true" aria-label="Stadium tunnel interview">
    <header><h2>Stadium tunnel</h2><button className="button button-secondary" onClick={onClose}>Close</button></header>
    {!interview ? <button className="button button-primary" onClick={() => setCareer(openContextualInterview(career, kind, "Stadium tunnel", eventId))}>Start interview</button>
      : question && journalist ? <>
        <JournalistScene person={journalist} question={question.prompt} tunnel caption={kind + " · Question " + (interview.answers.length + 1)} />
        <div className="press-interview-answers">{question.options.map(answer => <button key={answer} className="button button-secondary" onClick={() => setCareer(answerContextualInterview(career, id, answer))}>{answer}</button>)}</div>
        <WrittenConversation key={id + interview.answers.length} context="media" question={question.prompt}
          facts={conversationFacts(career, "Stadium tunnel", undefined, journalist.id)}
          history={interview.answers.map((answer, i) => ({ question: interview.questions?.[i] ?? "", answer }))}
          onSubmit={(answer, followUp) => setCareer(answerContextualInterview(career, id, answer, followUp))} />
      </> : <><p>Interview recorded.</p><button className="button button-primary" onClick={onClose}>Return to inbox</button></>}
  </div>;
}
