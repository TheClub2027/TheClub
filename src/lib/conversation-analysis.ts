export type ConversationTone = "professional" | "supportive" | "demanding" | "evasive" | "hostile";
export type ConversationAnalysis = {
  tone: ConversationTone;
  abusive: boolean;
  profanity: boolean;
  topics: string[];
  summary: string;
};

const topics: [string, RegExp][] = [
  ["form", /\b(form|results?|wins?|losses|perform\w*|standards?)\b/i],
  ["tactics", /\b(tactic\w*|press\w*|shape|formation|defen\w*|attack\w*|possession)\b/i],
  ["players", /\b(players?|squad|team|selection|minutes|captain)\b/i],
  ["recruitment", /\b(transfer\w*|sign\w*|recruit\w*|bid|loan|contract\w*)\b/i],
  ["finances", /\b(budget|financ\w*|wages?|costs?|sustainab\w*)\b/i],
  ["future", /\b(ambition\w*|future|season|develop\w*|plan\w*|objectives?)\b/i],
  ["welfare", /\b(injur\w*|health|welfare|fitness|recover\w*)\b/i],
];

export function analyseConversation(text: string): ConversationAnalysis {
  const clean = text.trim().slice(0, 1000);
  // Normalise common substitutions while retaining word boundaries.
  const normal = clean.toLowerCase().replace(/[@]/g, "a").replace(/3/g, "e").replace(/4/g, "a")
    .replace(/0/g, "o").replace(/[$5]/g, "s").replace(/1/g, "i")
    .replace(/([a-z])(?:[.*_-]+)(?=[a-z](?:[.*_-]|\b))/g, "$1");
  // Exclude clearly negated descriptions and reported insults from direct abuse.
  const direct = normal.replace(/\b(?:not|never|isn.t|aren.t|wasn.t)\s+(?:an?\s+)?(?:idiot\w*|moron\w*|stupid|useless|scum|liar\w*|disgusting|worthless)\b/g, "")
    .replace(/["“][^"”]*["”]/g, "");
  const profanity = /\b(fuck\w*|shit\w*|bullshit\w*|bastard\w*|arse\w*|wanker\w*|twat\w*|cunt\w*|piss\w*)\b/i.test(normal);
  const abusive = /\b(you|they|he|she|player\w*|journalist\w*|referee\w*)\b.{0,35}\b(idiot\w*|moron\w*|stupid|useless|scum|liar\w*|disgusting|worthless|fuck\w*|shit\w*)\b/i.test(direct)
    || /\b(idiot\w*|moron\w*|scum|wanker\w*|cunt\w*)\b/i.test(direct);
  const evasive = /\b(no comment|cannot discuss|can.t discuss|keep (?:it|this|that) private|won.t discuss|no further comment)\b/i.test(normal);
  const supportive = /\b(proud|trust|support|thank\w*|well done|believe|credit|apologi\w*)\b/i.test(normal);
  const demanding = /\b(disappoint\w*|must|expect\w*|improve|higher standards|unacceptable|demand\w*)\b/i.test(normal);
  const tone: ConversationTone = abusive || profanity ? "hostile" : evasive ? "evasive" : demanding ? "demanding" : supportive ? "supportive" : "professional";
  const matched = topics.filter(([, pattern]) => pattern.test(normal)).map(([name]) => name);
  const summary = tone === "hostile" ? "The language is likely to attract criticism and increase scrutiny."
    : tone === "evasive" ? "The response limits disclosure and may prompt a follow-up."
    : tone === "demanding" ? "The response puts emphasis on standards and accountability."
    : tone === "supportive" ? "The response conveys support and confidence."
    : "The response is likely to be received as measured.";
  return { tone, abusive, profanity, topics: matched, summary };
}

export function conversationFollowUp(text: string, fallback: string) {
  const analysis = analyseConversation(text);
  const topic = analysis.topics[0];
  if (analysis.tone === "hostile") return "Your language has attracted attention. Would you like to clarify your comments?";
  if (analysis.tone === "evasive") return "What can you share publicly about the situation?";
  if (topic === "tactics") return "Which tactical adjustment will make the biggest difference, and why?";
  if (topic === "recruitment") return "How will that approach affect your current players and recruitment priorities?";
  if (topic === "finances") return "What trade-offs would you make to keep the club financially sustainable?";
  if (topic === "welfare") return "How will you balance player welfare with selection for the next fixture?";
  if (analysis.tone === "demanding") return "What specific improvement do you expect, and how will you measure it?";
  if (analysis.tone === "supportive") return "How will you turn that confidence into progress on the pitch?";
  return fallback;
}

export function conversationOption(tone: ConversationTone) {
  return tone === "supportive" ? 0 : tone === "professional" ? 1 : tone === "demanding" ? 2 : 3;
}
