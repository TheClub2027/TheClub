export type WelfareKind = "Homesickness" | "Family difficulty" | "Media pressure" | "Language barrier" | "Retirement concern" | "Professional adjustment";
export type WelfareResponse = "Offer support" | "Grant leave" | "Involve welfare staff" | "Discuss expectations";
export type PlayerWelfareEvent = {
  id: string; playerId: string; clubId: string; date: string; kind: WelfareKind;
  status: "Pending" | "Resolved"; response?: WelfareResponse;
};
export const WELFARE_RESPONSES: WelfareResponse[] = ["Offer support", "Grant leave", "Involve welfare staff", "Discuss expectations"];
export const WELFARE_DETAILS: Record<WelfareKind, string> = {
  Homesickness: "is finding the distance from home difficult and would appreciate a private conversation.",
  "Family difficulty": "has asked for help managing a difficult family situation.",
  "Media pressure": "is struggling with attention around recent performances.",
  "Language barrier": "is finding communication around the training ground difficult.",
  "Retirement concern": "has concerns about their future in football and wants to discuss the next step.",
  "Professional adjustment": "is finding the demands of senior football difficult to settle into.",
};

export function welfareResponseEffect(kind: WelfareKind, response: WelfareResponse) {
  if (response === "Involve welfare staff") return { morale: 4, rapport: 4, days: 0 };
  if (response === "Grant leave") return { morale: kind === "Family difficulty" || kind === "Homesickness" ? 6 : 1, rapport: 3, days: 3 };
  if (response === "Offer support") return { morale: 3, rapport: 3, days: 0 };
  return { morale: kind === "Professional adjustment" ? 2 : -2, rapport: kind === "Professional adjustment" ? 2 : -3, days: 0 };
}
