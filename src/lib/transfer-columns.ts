export const TRANSFER_COLUMNS = [
  { key: "name", label: "Name", cell: "Name", width: 155 },
  { key: "age", label: "Age", cell: "Age", width: 65 },
  { key: "club", label: "Club", cell: "Club", width: 135 },
  { key: "clubReputation", label: "Club Rep.", cell: "Club reputation", width: 80, optional: true },
  { key: "position", label: "Position", cell: "Pos", width: 75 },
  { key: "ability", label: "Ability", cell: "Ability", width: 75 },
  { key: "reputation", label: "Rep.", cell: "Player reputation", width: 65 },
  { key: "value", label: "Value", cell: "Transfer Value", width: 115 },
  { key: "competent", label: "Other Positions", cell: "Also", width: 105 },
  { key: "outlook", label: "Development Outlook", cell: "Development Outlook", width: 135 },
  { key: "nationality", label: "Nationality", cell: "Nationality", width: 125, optional: true },
  { key: "league", label: "League", cell: "League", width: 160, optional: true },
  { key: "contract", label: "Contract", cell: "Contract", width: 100, optional: true },
  { key: "wage", label: "Weekly Wage", cell: "Weekly Wage", width: 120, optional: true },
  { key: "appearances", label: "Appearances", cell: "Appearances", width: 110, optional: true },
  { key: "goals", label: "Goals", cell: "Goals", width: 85, optional: true },
  { key: "assists", label: "Assists", cell: "Assists", width: 85, optional: true },
  { key: "minutes", label: "Minutes", cell: "Minutes", width: 100, optional: true },
  { key: "injury", label: "Injury Outlook", cell: "Injury Outlook", width: 165, optional: true },
  { key: "actions", label: "Recruitment", cell: "Recruitment", width: 130 },
] as const;
export type TransferColumnKey = typeof TRANSFER_COLUMNS[number]["key"];
export type TransferColumnSetting = { key: TransferColumnKey; width: number; visible: boolean };
export function transferColumns(saved?: TransferColumnSetting[]): TransferColumnSetting[] {
  const defaults = TRANSFER_COLUMNS.map(c => ({ key: c.key, width: c.width, visible: !("optional" in c) }));
  const ordered: TransferColumnSetting[] = [];
  for (const item of saved ?? []) {
    if (!defaults.some(c => c.key === item.key) || ordered.some(c => c.key === item.key)) continue;
    ordered.push({ key: item.key, width: Math.max(65, Math.min(400, Number(item.width) || 120)), visible: item.key === "name" || item.key === "actions" || item.visible });
  }
  ordered.push(...defaults.filter(c => !ordered.some(o => o.key === c.key)));
  return [ordered.find(c => c.key === "name")!, ...ordered.filter(c => c.key !== "name" && c.key !== "actions"), ordered.find(c => c.key === "actions")!];
}
