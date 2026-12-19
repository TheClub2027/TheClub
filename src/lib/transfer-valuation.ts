type ValuationPlayer = {
  id: string; age: number; overall: number; potential: number; value: number;
  position: string; contractYears: number; contractRole?: string; transferListed?: boolean;
  editorSellingPrice?: number;
  injuryWeeksRemaining?: number; seasonStats?: { appearances: number; minutes: number; goals: number; assists: number; cleanSheets: number };
};

export type SellerContext = {
  reputation: number; balance: number; debt: number; targetPosition: number;
  squadDepth: number; betterReplacements: number; leagueTier: number;
  marketInterest?: number;
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const rounded = (value: number) => Math.max(1_000, Math.round(value / 1_000) * 1_000);

/** The saved value is the baseline, so historical saves and editor changes retain their meaning. */
export function estimateTransferValue(player: ValuationPlayer, context?: SellerContext) {
  if (player.age < 16 || player.value <= 0) return 0;
  const stats = player.seasonStats;
  const minutes = stats?.minutes ?? 0;
  const sample = clamp(minutes / 1800, 0, 1);
  const attacking = ["FWD", "Forward"].includes(player.position) ? 1 : ["MID", "Midfielder"].includes(player.position) ? .75 : .25;
  const contribution = stats ? (stats.goals * attacking + stats.assists * .65 + stats.cleanSheets * (["GK", "Goalkeeper"].includes(player.position) ? .45 : .1)) / Math.max(1, minutes / 90) : 0;
  const form = clamp((contribution - .16) * .22, -.1, .14) * sample;
  const inactivity = stats && minutes < 360 ? .04 * clamp((360 - minutes) / 360, 0, 1) : 0;
  const injury = clamp((player.injuryWeeksRemaining ?? 0) * .009, 0, .16);
  const contract = player.contractYears <= 0 ? -.16 : player.contractYears === 1 ? -.12 : player.contractYears === 2 ? -.035 : .025;
  const market = context ? clamp((context.reputation - 60) * .002 + (3 - context.leagueTier) * .012
    + Math.min(.06, Math.max(0, context.marketInterest ?? 0) * .015), -.09, .16) : 0;
  return rounded(player.value * (1 + form - inactivity - injury + contract + market));
}

/** Private seller reservation price. Never return this as a public valuation. */
export function sellerReservationPrice(player: ValuationPlayer, seller: SellerContext) {
  if (Number.isSafeInteger(player.editorSellingPrice) && player.editorSellingPrice! > 0) return player.editorSellingPrice!;
  const estimate = estimateTransferValue(player, seller);
  const importance = player.contractRole === "Star" ? .17 : player.contractRole === "Important" ? .11 : player.contractRole === "First team" ? .05 : 0;
  const scarcity = clamp((1 - seller.betterReplacements) * .035, -.08, .07);
  const need = seller.balance < 350_000 || seller.debt > seller.balance * 3 ? -.13 : 0;
  const strategy = seller.targetPosition <= 4 ? .035 : 0;
  const listed = player.transferListed ? -.1 : 0;
  const expiry = player.contractYears <= 1 ? -.08 : 0;
  let hash = 0;
  for (const char of player.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const variation = ((hash % 101) / 100 - .5) * .04;
  return rounded(estimate * clamp(1 + importance + scarcity + need + strategy + listed + expiry + variation, .65, 1.32));
}

/** Deferred money carries a small risk and time discount. */
export function guaranteedOfferValue(fee: number, upfrontPercent = 100, installments = 0) {
  const upfront = fee * upfrontPercent / 100;
  return upfront + (fee - upfront) * Math.max(.85, 1 - .012 * Math.max(1, installments));
}
