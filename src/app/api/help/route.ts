import { HELP_TOPICS, localHelpAnswer } from "@/lib/help-assistant";
import { billingUser } from "@/lib/billing-server";

// Limit paid model calls per signed-in account within this server instance.
const usage = new Map<string, { start: number; count: number }>();

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { question?: unknown; previous?: unknown } | null;
  if (typeof body?.question !== "string" || !body.question.trim() || body.question.length > 1000)
    return Response.json({ error: "Enter a question of up to 1,000 characters." }, { status: 400 });
  const question = body.question.trim();
  const previous = Array.isArray(body.previous) ? body.previous.slice(-3).filter((item): item is { question: string; answer: string } =>
    Boolean(item && typeof item.question === "string" && typeof item.answer === "string"))
    .map(item => ({ question: item.question.slice(0, 1000), answer: item.answer.slice(0, 1500) })) : [];
  const fallback = localHelpAnswer(question);
  const key = process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ answer: fallback, mode: "guide" });
  const user = await billingUser(request).catch(() => null);
  if (!user) return Response.json({ answer: fallback, mode: "guide" });
  const now = Date.now();
  const window = usage.get(user);
  const counter = window && now - window.start < 60000 ? window : { start: now, count: 0 };
  if (counter.count >= 10) return Response.json({ error: "Please wait a minute before asking again.", answer: fallback, mode: "guide" }, { status: 429 });
  if (usage.size > 10000) for (const [id, item] of usage) if (now - item.start >= 60000) usage.delete(id);
  counter.count++; usage.set(user, counter);
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST", signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: process.env.CLUB_HELP_MODEL || "gpt-4o-mini", max_tokens: 350,
        messages: [{ role: "system", content: `You are The Club game support assistant. Give concise practical guidance using only this knowledge base. Do not invent features or promise refunds. Never request passwords, payment details or personal addresses. For refund requests direct users to /legal/refunds for human review. For unresolved issues direct to the support request form. Knowledge base: ${HELP_TOPICS.map(t => t.title + ": " + t.answer).join("\n")}` },
          ...previous.flatMap(item => [{ role: "user", content: item.question }, { role: "assistant", content: item.answer }]),
          { role: "user", content: question }] }),
    });
    if (!response.ok) throw new Error("Assistant unavailable");
    const result = await response.json() as { choices?: { message?: { content?: string } }[] };
    const answer = result.choices?.[0]?.message?.content?.trim();
    if (!answer) throw new Error("Empty response");
    return Response.json({ answer, mode: "ai" });
  } catch {
    return Response.json({ answer: fallback, mode: "guide" });
  }
}
