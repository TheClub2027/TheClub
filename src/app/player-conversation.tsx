"use client";
import { hasUnresolvedPlayerListingConcern, recordPlayerConversation, type Career } from "@/lib/game";
import WrittenConversation from "./written-conversation";
import { conversationFacts } from "@/lib/conversation-grounding";

export default function PlayerConversation({ career, playerId, name, setCareer }: {
  career: Career; playerId: string; name: string; setCareer: (career: Career) => void;
}) {
  const exchange = (career.relationshipMemory ?? []).filter(e => e.subjectType === "Player" && e.subjectId === playerId
    && e.clubId === career.clubId && e.manager === career.manager && e.conversation).slice(0, 8).reverse()
    .map(e => ({ text: e.detail, question: e.conversation!.question, reply: e.conversation!.reply }));
  const unresolved = hasUnresolvedPlayerListingConcern(career, playerId);
  const latest = career.relationshipMemory?.find(e => e.subjectType === "Player" && e.subjectId === playerId && e.manager === career.manager);
  const question = unresolved && !latest?.conversation ? "Why have you put me on the market? I would like to understand your plans for me."
    : exchange.at(-1)?.reply ?? `What would you like to discuss with ${name}?`;
  return <details className="player-conversation-panel" open={unresolved || undefined}><summary>Player Conversation{unresolved ? " · Concern raised" : ""}</summary>
    <p>Discuss selection, development or welfare with {name}.</p>
    {exchange.map((entry, i) => <div className="conversation-turn" key={i}><p><strong>{name}</strong> · {entry.question}</p><p><strong>Manager</strong> · {entry.text}</p><p><strong>{name}</strong> · {entry.reply}</p></div>)}
    <h3>{question}</h3>
    <WrittenConversation key={exchange.length + ":" + (career.relationshipMemory?.[0]?.id ?? "")} context="player" question={question} facts={conversationFacts(career, name, playerId)} history={exchange.map(e => ({ question: e.question, answer: e.text }))} onSubmit={(text, followUp) => {
      const next = recordPlayerConversation(career, playerId, text, { question, reply: followUp || "How would you like us to work on that together?" });
      if (next === career) return;
      setCareer(next);
    }} />
  </details>;
}
