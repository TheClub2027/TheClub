"use client";
import { useState, type FormEvent } from "react";
import { HELP_TOPICS, localHelpAnswer } from "@/lib/help-assistant";
import { supabase } from "@/lib/supabase";

export default function HelpDesk({ onSignIn }: { onSignIn?: () => void }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<{ question: string; answer: string; mode: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function ask(value: string) {
    const q = value.trim().slice(0, 1000);
    if (!q || busy) return;
    setQuestion(""); setBusy(true);
    let answer: string = localHelpAnswer(q), mode = "guide";
    try {
      const response = await fetch("/api/help", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, previous: messages.slice(-3) }) });
      const result = await response.json() as { answer?: string; mode?: string };
      if (result.answer) { answer = result.answer; mode = result.mode ?? "guide"; }
    } catch { /* The local guide remains available offline. */ }
    setMessages(current => [...current.slice(-19), { question: q, answer, mode }]); setBusy(false);
  }
  async function submitSupport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); setStatus("Sending…");
    try {
      const session = await supabase?.auth.getSession();
      const token = session?.data.session?.access_token;
      if (!token) throw new Error("Sign in to submit a request, or use the contact details on the legal page.");
      const response = await fetch("/api/legal/requests", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ kind: "support", reason: form.get("reason"), message: form.get("message") }) });
      const result = await response.json() as { reference?: string; error?: string };
      if (!response.ok || !result.reference) throw new Error(result.error ?? "Could not submit request.");
      setStatus(`Support request received. Reference ${result.reference}.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not submit request."); }
  }
  return <main className="help-desk"><header><p className="eyebrow">THE CLUB SUPPORT</p><h1>Help</h1><p>Get help with your game, account or purchase.</p></header>
    <div className="help-grid"><section className="help-panel"><h2>Help Assistant</h2><p>Ask a question about The Club. When AI is enabled, signed-in users’ questions and recent replies are sent to OpenAI. Avoid sharing passwords, card details or personal addresses.</p>
      <div className="help-topics">{HELP_TOPICS.map(topic => <button type="button" key={topic.title} disabled={busy} onClick={() => void ask(topic.title)}>{topic.title}</button>)}</div>
      <div className="help-conversation" aria-live="polite">{messages.map((message, index) => <article key={index}><strong>{message.question}</strong><p>{message.answer}</p><small>{message.mode === "ai" ? "AI assistant" : "Support guide"}</small></article>)}</div>
      <form onSubmit={event => { event.preventDefault(); void ask(question); }}><label>Ask a question<textarea value={question} onChange={event => setQuestion(event.target.value)} maxLength={1000} placeholder="What happened?" required /></label><button className="button button-primary" disabled={busy || !question.trim()}>{busy ? "Thinking…" : "Ask Assistant"}</button></form>
    </section><aside className="help-panel"><h2>Contact Support</h2><p>Send a request for a person to review. Refunds are handled by the seller.</p><a href="/legal/refunds">Refunds and Cancellation</a>
      <form onSubmit={submitSupport}><label>Issue type<select name="reason">{["Technical issue", "Save recovery", "Account", "Gameplay", "Other"].map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Details<textarea name="message" required minLength={10} maxLength={2000} placeholder="Describe the issue without sensitive information." /></label>
        <button className="button button-primary">Submit Support Request</button><p role="status">{status}</p></form>
      {onSignIn ? <button type="button" className="button button-secondary" onClick={onSignIn}>Sign In to Account</button> : <a href="/">Return to The Club to sign in</a>}
    </aside></div></main>;
}
