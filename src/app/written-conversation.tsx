"use client";
import { useState } from "react";
import { requestConversation } from "@/lib/request-conversation";
import { analyseConversation } from "@/lib/conversation-analysis";
import type { ConversationFacts } from "@/lib/conversation-grounding";

export default function WrittenConversation({ context, question, onSubmit, history = [], facts }: {
  context: "media" | "job" | "player"; question: string; history?: { question: string; answer: string }[]; facts?: ConversationFacts; onSubmit: (text: string, followUp: string) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"ai" | "local" | null>(null);
  async function submit() {
    if (!text.trim() || busy) return;
    setBusy(true);
    const result = await requestConversation(context, question, text, history, facts);
    setMode(result.mode);
    onSubmit(text.trim(), result.followUp);
    setText(""); setBusy(false); setOpen(false);
  }
  return <div className="written-conversation">
    <button type="button" className="button button-secondary button-small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close written response" : "Write your own response"}</button>
    {mode && <small role="status">Response recorded.</small>}
    {open && <form onSubmit={e => { e.preventDefault(); void submit(); }}>
      <label>Your response<textarea maxLength={1000} value={text} onChange={e => setText(e.target.value)} placeholder="Write what your manager would say…" /></label>
      {text.trim() && <small>{analyseConversation(text).summary}</small>}
      <button className="button button-primary" disabled={!text.trim() || busy}>{busy ? "Assessing response…" : "Send response"}</button>

    </form>}
  </div>;
}
