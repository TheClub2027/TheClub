export type SupporterConcernKind = "ticket-prices" | "results" | "ownership" | "celebration";
export type SupporterResponse = "listen" | "commit" | "decline";
export type SupporterEvent = { id: string; date: string; kind: SupporterConcernKind; status: "Open" | "Resolved"; response?: SupporterResponse };

export function getSupporterConcern(input: { ticketRatio: number; manager: number; ownership: number; confidence: number }): SupporterConcernKind | null {
  if (input.ticketRatio >= 1.35) return "ticket-prices";
  if (input.ownership < 40) return "ownership";
  if (input.manager < 38) return "results";
  if (input.confidence >= 85 && input.manager >= 75) return "celebration";
  return null;
}

export const SUPPORTER_EVENT_DETAILS: Record<SupporterConcernKind, { title: string; group: string; brief: string }> = {
  "ticket-prices": { title: "Supporters protest ticket prices", group: "Season ticket holders", brief: "Fans are organising outside the ground over the cost of attending matches." },
  ownership: { title: "Supporter trust requests a meeting", group: "Supporter trust", brief: "The trust wants a clearer explanation of ownership decisions and investment plans." },
  results: { title: "Supporters demand answers", group: "Organised supporters", brief: "Frustrated supporters are calling for a public discussion of recent performances." },
  celebration: { title: "Supporters plan a celebration", group: "Match-going regulars", brief: "Supporters want to celebrate the club's recent progress together." },
};

export function canOpenSupporterEvent(events: readonly SupporterEvent[], kind: SupporterConcernKind, date: string) {
  if (events.some(event => event.status === "Open")) return false;
  const previous = events.filter(event => event.kind === kind).sort((a, b) => b.date.localeCompare(a.date))[0];
  return !previous || Date.parse(`${date}T12:00:00Z`) - Date.parse(`${previous.date}T12:00:00Z`) >= 28 * 86400000;
}
