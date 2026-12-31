import { analyseConversation } from "./conversation-analysis";

const criteria = [
  [/learn|review|responsib|improv|accountab/i, /result|record|perform|resource|experience/i],
  [/club|objective|project|ambition/i, /fit|record|experience|plan|develop/i],
  [/assess|review|watch|analys|listen/i, /squad|player|training|system|plan/i],
  [/develop|identity|growth|youth|sustainab/i, /board|player|club|plan|progress/i],
  [/trust|communicat|listen|role|fair/i, /senior|youth|young|player|minutes|progress/i],
  [/adapt|adjust|alternative|change/i, /opponent|system|shape|plan|principle|data/i],
  [/review|responsib|own|calm|support/i, /performance|result|improv|adjust|player/i],
  [/budget|afford|wage|financial|cost/i, /recruit|position|academy|loan|weakness|role/i],
  [/honest|direct|measured|explain|protect/i, /press|player|step|result|journalist/i],
  [/commit|plan|compete|identity|progress/i, /season|target|support|resource|squad/i],
];

/** Assess the substance of an answer against the question being asked. */
export function assessWrittenJobAnswer(index: number, answer: string) {
  const analysis = analyseConversation(answer);
  if (analysis.tone === "hostile") return 2;
  if (analysis.tone === "evasive") return 4;
  const expected = criteria[index];
  if (!expected) return 5;
  const relevant = expected.filter(pattern => pattern.test(answer)).length;
  const reckless = /\b(?:guarantee|regardless|whatever it costs|ignore (?:the )?(?:board|players|budget)|blame (?:the )?(?:players|referee)|no responsibility)\b/i.test(answer);
  const detail = relevant === 2 && /\b(?:because|by|through|review|measure|plan)\b/i.test(answer) ? 1 : 0;
  return Math.max(2, Math.min(10, 5 + relevant * 2 + detail - (reckless ? 4 : 0)));
}
