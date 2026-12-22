export type AppointmentEvidence = {
  id: string; clubId: string; startSeason: number; endSeason: number | null;
  endReason: string | null; seasons: { position: number; champion: boolean; promoted: boolean }[];
};
export type TransferEvidence = {
  season: number; fromClubId: string | null; toClubId: string; fee: number; appointmentId?: string;
};

/** Legacy records are credited only when exactly one appointment covers that season. */
export function appointmentTransferEvidence(history: AppointmentEvidence[], transfers: TransferEvidence[]) {
  let income = 0, spending = 0, uncertain = 0;
  for (const transfer of transfers) {
    const involved = history.filter(a =>
      (a.clubId === transfer.fromClubId || a.clubId === transfer.toClubId) &&
      a.startSeason <= transfer.season && (a.endSeason === null || a.endSeason >= transfer.season));
    const appointment = transfer.appointmentId
      ? involved.find(a => a.id === transfer.appointmentId)
      : involved.length === 1 ? involved[0] : undefined;
    if (!appointment) { if (involved.length > 1) uncertain++; continue; }
    if (transfer.fromClubId === appointment.clubId) income += transfer.fee;
    if (transfer.toClubId === appointment.clubId) spending += transfer.fee;
  }
  return { income, spending, profit: income - spending, uncertain };
}

export function homecomingEvidence(history: AppointmentEvidence[], clubId: string) {
  const previous = history.filter(a => a.clubId === clubId && a.endSeason !== null).at(-1);
  if (!previous) return null;
  const titles = previous.seasons.filter(s => s.champion).length;
  const promotions = previous.seasons.filter(s => s.promoted).length;
  const dismissed = previous.endReason === "Dismissed";
  const value = Math.max(15, Math.min(95, (dismissed ? 42 : 65) + titles * 12 + promotions * 8));
  const description = dismissed
    ? "Previous dismissal creates questions about a return"
    : "Previous spell provides evidence of familiarity with the club";
  return { label: "Previous Club Spell", value, weight: 12, description, titles, promotions };
}
