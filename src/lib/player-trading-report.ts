import type { Career, TransferRecord } from "./game";

export type PlayerTradingRow = {
  playerId: string; name: string; status: "At Club" | "Sold"; season: number | null;
  purchasePrice: number | null; valuation: number | null; soldPrice: number | null;
  profit: number | null; otherClub: string | null;
};

/** Track each club spell independently. An absent acquisition is unknown,
 * while a recorded free transfer has a genuine zero cost. */
export function getPlayerTradingReport(career: Pick<Career, "players" | "transferHistory" | "season" | "playerLoans">, clubId: string) {
  const seen = new Set<string>();
  const history = (career.transferHistory ?? []).filter(record => {
    if (seen.has(record.id)) return false;
    seen.add(record.id);
    return Number.isFinite(record.fee) && record.fee >= 0;
  }).map((record, index) => ({ record, index }))
    .sort((a, b) => a.record.season - b.record.season || a.index - b.index).map(item => item.record);
  const active = new Map<string, TransferRecord>();
  const sold: PlayerTradingRow[] = [];
  for (const transfer of history) {
    if (transfer.fromClubId === clubId && transfer.toClubId !== clubId) {
      const purchase = active.get(transfer.playerId);
      const cost = purchase?.fee ?? null;
      sold.push({ playerId: transfer.playerId, name: transfer.playerName, status: "Sold", season: transfer.season,
        purchasePrice: cost, valuation: null, soldPrice: transfer.fee,
        profit: cost === null ? null : transfer.fee - cost, otherClub: transfer.toClubName });
      active.delete(transfer.playerId);
    }
    if (transfer.toClubId === clubId && transfer.fromClubId !== clubId) active.set(transfer.playerId, transfer);
  }
  // The playing club changes on loan, while the parent retains the asset.
  const activeLoans = new Map((career.playerLoans ?? []).filter(loan => loan.status === "Active").map(loan => [loan.playerId, loan]));
  const current: PlayerTradingRow[] = career.players.filter(player =>
    (activeLoans.get(player.id)?.parentClubId ?? player.clubId) === clubId && !player.retired
  ).map(player => {
    const purchase = active.get(player.id);
    const cost = purchase?.fee ?? null;
    const value = Number.isFinite(player.value) && player.value >= 0 ? player.value : null;
    return { playerId: player.id, name: player.name, status: "At Club", season: purchase?.season ?? null,
      purchasePrice: cost, valuation: value, soldPrice: null, profit: cost === null || value === null ? null : value - cost,
      otherClub: activeLoans.has(player.id) ? `On loan at ${activeLoans.get(player.id)!.loanClubName}` : purchase?.fromClubName ?? null };
  });
  const sum = (rows: PlayerTradingRow[], field: "purchasePrice" | "valuation" | "soldPrice" | "profit") =>
    rows.reduce((total, row) => total + (row[field] ?? 0), 0);
  return { current: current.sort((a, b) => (b.valuation ?? 0) - (a.valuation ?? 0) || a.name.localeCompare(b.name)),
    sold: sold.reverse(), currentValue: sum(current, "valuation"), knownPurchaseCost: sum(current, "purchasePrice"),
    unrealised: sum(current, "profit"), realised: sum(sold, "profit"),
    unknownCurrentCosts: current.filter(row => row.purchasePrice === null).length,
    unknownSoldCosts: sold.filter(row => row.purchasePrice === null).length };
}
