import { analyseConversation } from "./conversation-analysis";
import type { PersonalityTraits } from "./player-personality";

export type PlayerDialogueContext = { position: string; selected: boolean; injured: boolean; contractYears: number; morale: number;
  personality?: string; ambition?: number; temperament?: number; loyalty?: number; listingConcern?: boolean };

/** A player's response reflects their circumstances and stable personal traits. */
export function playerDialogueReply(text: string, player: PlayerDialogueContext, history: readonly { question: string }[] = []) {
  const tone = analyseConversation(text).tone;
  let reply: string;
  if (tone === "hostile") reply = (player.temperament ?? 60) < 50 ? "I don't think that's fair. Can we talk about this calmly?" : "I'd like us to keep this conversation professional.";
  else if (player.listingConcern && /transfer|loan|market|list|future|stay/i.test(text))
    reply = (player.ambition ?? 60) >= 70 ? "I need to know what opportunities I will have if I stay." : "Can you explain where I stand with the club now?";
  else if (player.injured && /fitness|injur|recover|welfare|health/i.test(text)) reply = "What is the plan for my recovery and return to training?";
  else if (/contract|wage|deal|renew/i.test(text)) reply = `I have ${player.contractYears} year${player.contractYears === 1 ? "" : "s"} left. When can we discuss my future?`;
  else if (/start|select|bench|minutes|play|position|role/i.test(text)) reply = player.selected
    ? `I'm in the current eleven. What do you expect from me as a ${player.position}?`
    : (player.ambition ?? 60) >= 70 ? "I want more starts. What do I need to show you?" : "What do I need to show to earn a place in the starting eleven?";
  else if (/train|develop|improv|work on/i.test(text)) reply = "Which part of my game should I focus on in training?";
  else if (tone === "supportive") reply = (player.loyalty ?? 60) >= 70 ? "I appreciate your support. How can I help the team?" : "I appreciate that. What should I focus on in the next few weeks?";
  else reply = "What can we agree to work on next?";
  return history.some(h => h.question === reply) ? "When should we review how this is going?" : reply;
}

export function playerDialogueImpact(text: string, traits: PersonalityTraits) {
  const tone = analyseConversation(text).tone;
  const delta = tone === "hostile" ? (traits.temperament < 50 ? -5 : -4)
    : tone === "supportive" ? 2 : tone === "demanding" ? (traits.competitiveness >= 75 && traits.pressureHandling >= 65 ? 1 : -1)
    : tone === "evasive" ? (traits.ambition >= 70 ? -2 : -1) : 1;
  return { delta, moodDelta: delta * (traits.temperament < 50 && delta < 0 ? .75 : .5) };
}

/** A listing concern needs an explicit discussion of the player's future. */
export function addressesListingConcern(text: string) {
  return /\b(transfer|loan|market|list(?:ed|ing)?|future|stay|leav(?:e|ing)|sell|sold)\b/i.test(text)
    && /\b(you|your|we|our|club|plan|discuss|talk|understand|opportunit\w*)\b/i.test(text)
    && !["hostile", "evasive"].includes(analyseConversation(text).tone);
}

export function listingConcernOpen(events: readonly { detail: string; outcome: string }[]) {
  for (const event of events) {
    if (event.detail.includes("wants to discuss the decision to place them on")) return true;
    if (event.outcome === "Supported" && addressesListingConcern(event.detail)) return false;
  }
  return false;
}
