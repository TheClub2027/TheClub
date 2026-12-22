export type MediaReplyTone = "angry" | "frustrated" | "happy" | "calm" | "humorous" | "honest" | "confident" | "no-comment";

export const additionalMediaReplies: { id: string; label: string; tone: MediaReplyTone }[] = [
  { id: "tone-professional", label: "We will review the evidence with the staff and prepare accordingly.", tone: "calm" },
  { id: "tone-diplomatic", label: "There are different views, and I respect them. We will keep working together.", tone: "calm" },
  { id: "tone-optimistic", label: "I can see encouraging signs and believe we can build on them.", tone: "confident" },
  { id: "tone-defensive", label: "I stand by our decisions, although I understand the questions.", tone: "confident" },
  { id: "tone-disappointed", label: "I am disappointed with our standards and expect a response.", tone: "frustrated" },
  { id: "tone-dismissive", label: "I have nothing further to add on that subject.", tone: "no-comment" },
  { id: "tone-apologetic", label: "We fell short and I apologise to the supporters.", tone: "honest" },
  { id: "tone-confrontational", label: "I disagree with that assessment and will challenge it directly.", tone: "angry" },
  { id: "tone-sarcastic", label: "If only results were as simple as the headlines suggest.", tone: "humorous" },
];

export function evaluateMediaReply(tone: MediaReplyTone, context: { poorForm: boolean; sensitive: boolean; credibility: number; trust: number }) {
  const base: Record<MediaReplyTone, { pressure: number; board: number; morale: number; trust: number }> = {
    angry: { pressure: 1.2, board: -.3, morale: -.5, trust: -3 },
    frustrated: { pressure: .7, board: -.1, morale: -.25, trust: -1 },
    happy: { pressure: .1, board: .1, morale: .7, trust: 1 },
    calm: { pressure: -.6, board: .2, morale: .1, trust: 1 },
    humorous: { pressure: .1, board: 0, morale: .3, trust: .5 },
    honest: { pressure: -.3, board: .25, morale: .2, trust: 2 },
    confident: { pressure: .4, board: .1, morale: .4, trust: .5 },
    "no-comment": { pressure: 0, board: 0, morale: 0, trust: -.5 },
  };
  const result = { ...base[tone] };
  if (context.poorForm && tone === "happy") { result.pressure += .7; result.trust -= 1; }
  if (context.poorForm && tone === "confident") result.pressure += .4;
  if (context.sensitive && tone === "no-comment") result.trust = -.2;
  if (context.sensitive && tone === "humorous") { result.trust -= 1; result.pressure += .4; }
  if (tone === "angry" && context.credibility > 70) result.pressure += .3;
  if (tone === "honest" && context.trust < 40) result.trust += .5;
  return result;
}

export function replyToneForAnswer(id: string): MediaReplyTone | undefined {
  const additional = additionalMediaReplies.find(reply => reply.id === id);
  if (additional) return additional.tone;
  const prefix = "tone-";
  if (!id.startsWith(prefix)) return undefined;
  const tone = id.slice(prefix.length);
  return ["angry", "frustrated", "happy", "calm", "humorous", "honest", "confident", "no-comment"].includes(tone)
    ? tone as MediaReplyTone : undefined;
}
