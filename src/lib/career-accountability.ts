export type CareerCommitment = {
  id: string; clubId: string; date: string; deadline: string; owner: "Manager" | "Board";
  subject: "Budget" | "Facilities" | "Authority" | "Objectives"; detail: string;
  status: "Active" | "Kept" | "Broken" | "Renegotiated"; resolution?: string;
  previousId?: string;
};
export type CareerConnection = {
  clubId: string; subjectId: string; name: string; trust: number; lastDate: string; reason: string;
};
export function isFutureCommitmentDeadline(deadline: string, today: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || deadline <= today) return false;
  const parsed = new Date(`${deadline}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === deadline;
}
export function recordConnection(connections: readonly CareerConnection[], event: CareerConnection): CareerConnection[] {
  const existing = connections.find(c => c.clubId === event.clubId && c.subjectId === event.subjectId);
  const updated = { ...event, trust: Math.max(0, Math.min(100, (existing?.trust ?? 50) + event.trust)) };
  return [...connections.filter(c => c !== existing), updated].slice(-2000);
}
export function resolveCommitment(ledger: readonly CareerCommitment[], id: string, status: Exclude<CareerCommitment["status"], "Active">, detail: string) {
  return ledger.map(c => c.id === id && c.status === "Active" ? { ...c, status, resolution: detail } : c);
}
export function overdueCommitments(ledger: readonly CareerCommitment[], date: string) {
  return ledger.map(c => c.status === "Active" && c.deadline < date ? { ...c, status: "Broken" as const, resolution: "Deadline passed without fulfilment." } : c);
}
