"use client";
import { useState } from "react";
import { recordPlayerConversation, type Career } from "@/lib/game";
import WrittenConversation from "./written-conversation";

export default function PlayerConversation({ career, playerId, name, setCareer }: {
  career: Career; playerId: string; name: string; setCareer: (career: Career) => void;
}) {
  const [exchange, setExchange] = useState<{ text: string; reply: string }[]>([]);
  const question = exchange.at(-1)?.reply ?? `What would you like to discuss with ${name}?`;
  return <details className="player-conversation-panel"><summary>Player Conversation</summary>
    <p>Discuss selection, development or welfare with {name}.</p>
    {exchange.map((entry, i) => <div className="conversation-turn" key={i}><p><strong>Manager</strong> · {entry.text}</p><p><strong>{name}</strong> · {entry.reply}</p></div>)}
    <h3>{question}</h3>
    <WrittenConversation key={exchange.length} context="player" question={question} onSubmit={(text, followUp) => {
      const next = recordPlayerConversation(career, playerId, text);
      if (next === career) return;
      setCareer(next);
      setExchange(current => [...current, { text, reply: followUp || "How would you like us to work on that together?" }]);
    }} />
  </details>;
}
