import { supabase } from "./supabase";

export async function requestConversation(context: "media" | "job" | "player" | "statement", question: string, text: string) {
  try {
    const session = await supabase?.auth.getSession();
    const token = session?.data.session?.access_token;
    const response = await fetch("/api/conversation", { method: "POST", signal: AbortSignal.timeout(10000),
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ context, question: question.slice(0, 400), text: text.trim() }) });
    if (response.ok) return (await response.json() as { followUp?: string }).followUp ?? "";
  } catch { /* Local analysis remains available offline. */ }
  return "";
}
