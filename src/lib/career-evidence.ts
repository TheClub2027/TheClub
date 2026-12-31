export type AppointmentEvidence = {
  id: string; clubId: string; startSeason: number; endSeason: number | null;
  endReason: string | null; seasons: { position: number; champion: boolean; promoted: boolean }[];
};
export type TransferEvidence = {
  season: number; fromClubId: string | null; toClubId: string; fee: number; appointmentId?: string;
};

export type OperatingEvidence = {
  appointmentId?: string; clubId?: string; amount: number;
  breakdown?: { category: "Income" | "Expenditure"; label: string; amount: number }[];
};

export type AppointmentOperatingRecord = {
  appointmentId: string; clubId: string; season: number; income: number; expenditure: number;
  wages: number; statements: number;
};

/** Preserve compact annual totals after the recent cash ledger is trimmed. */
export function recordAppointmentOperatingStatement(records: readonly AppointmentOperatingRecord[], entry: OperatingEvidence, season: number): AppointmentOperatingRecord[] {
  if (!entry.appointmentId || !entry.clubId) return [...records];
  const evidence = appointmentOperatingEvidence([{ id: entry.appointmentId, clubId: entry.clubId, startSeason: season, endSeason: null, endReason: null, seasons: [] }], [entry]);
  if (!evidence.statements) return [...records];
  const index = records.findIndex(r => r.appointmentId === entry.appointmentId && r.clubId === entry.clubId && r.season === season);
  const previous = index < 0 ? { income: 0, expenditure: 0, wages: 0, statements: 0 } : records[index];
  const updated = { appointmentId: entry.appointmentId, clubId: entry.clubId, season,
    income: previous.income + evidence.income, expenditure: previous.expenditure + evidence.expenditure,
    wages: previous.wages + evidence.wages, statements: previous.statements + evidence.statements };
  return index < 0 ? [...records, updated] : records.map((r,i) => i === index ? updated : r);
}

export function recordedAppointmentOperatingEvidence(history: AppointmentEvidence[], records: readonly AppointmentOperatingRecord[]) {
  const appointments = new Map(history.map(a => [a.id, a.clubId]));
  const totals = records.filter(r => appointments.get(r.appointmentId) === r.clubId).reduce((sum, r) => ({
    income: sum.income + r.income, expenditure: sum.expenditure + r.expenditure,
    wages: sum.wages + r.wages, statements: sum.statements + r.statements,
  }), { income: 0, expenditure: 0, wages: 0, statements: 0 });
  return { ...totals, net: totals.income - totals.expenditure,
    wageShare: totals.income > 0 ? Math.round(totals.wages / totals.income * 100) : null };
}

/** Only explicitly attributed operating statements count. Legacy cash movements
 * and statements from other clubs cannot establish a manager's financial record. */
export function appointmentOperatingEvidence(history: AppointmentEvidence[], entries: readonly OperatingEvidence[]) {
  const appointments = new Map(history.map(a => [a.id, a.clubId]));
  let income = 0, expenditure = 0, wages = 0, statements = 0;
  for (const entry of entries) {
    if (!entry.appointmentId || !entry.clubId || appointments.get(entry.appointmentId) !== entry.clubId || !entry.breakdown?.length) continue;
    const lines = entry.breakdown.filter(line => Number.isFinite(line.amount) && line.amount > 0 && line.label !== "Debt repayment");
    if (!lines.length) continue;
    statements++;
    for (const line of lines) {
      if (line.category === "Income") income += line.amount;
      else {
        expenditure += line.amount;
        if (/wages|compensation|remuneration/i.test(line.label)) wages += line.amount;
      }
    }
  }
  return { income, expenditure, wages, net: income - expenditure, statements,
    wageShare: income > 0 ? Math.round(wages / income * 100) : null };
}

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
