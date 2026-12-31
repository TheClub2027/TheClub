import { supabase } from "./supabase";
import { groundedFollowUp, type ConversationFacts } from "./conversation-grounding";

export type ConversationMode = "ai" | "local";
export async function requestConversation(context: "media" | "job" | "player" | "statement", question: string, text: string, history: { question: string; answer: string }[] = [], facts?: ConversationFacts) {
  try {
    const session = await supabase?.auth.getSession();
    const token = session?.data.session?.access_token;
    const response = await fetch("/api/conversation", { method: "POST", signal: AbortSignal.timeout(10000),
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ context, question: question.slice(0, 400), text: text.trim(), history: history.slice(-8), facts }) });
    if (response.ok) { const result = await response.json() as { followUp?: string; mode?: ConversationMode }; return { followUp: result.followUp ?? "", mode: result.mode === "ai" ? "ai" as const : "local" as const }; }
  } catch { /* Local analysis remains available offline. */ }
  return { followUp: groundedFollowUp(text, question, facts, history, context), mode: "local" as const };
}
