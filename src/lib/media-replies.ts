export type MediaReplyTone = "angry" | "frustrated" | "happy" | "calm" | "humorous" | "honest" | "confident" | "no-comment";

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
  const prefix = "tone-";
  if (!id.startsWith(prefix)) return undefined;
  const tone = id.slice(prefix.length);
  return ["angry", "frustrated", "happy", "calm", "humorous", "honest", "confident", "no-comment"].includes(tone)
    ? tone as MediaReplyTone : undefined;
}
