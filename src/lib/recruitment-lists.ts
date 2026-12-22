export type RecruitmentList = { id: string; name: string; playerIds: string[] };
export function updateRecruitmentList(lists: RecruitmentList[] | undefined, id: string, playerId: string, add: boolean): RecruitmentList[] {
  return (lists ?? []).map(list => list.id !== id ? list : { ...list, playerIds: add
    ? [...new Set([...list.playerIds, playerId])].slice(0, 200)
    : list.playerIds.filter(p => p !== playerId) });
}
export function createRecruitmentList(lists: RecruitmentList[] | undefined, name: string): RecruitmentList[] {
  const current = lists ?? [], clean = name.trim().slice(0, 60);
  if (!clean || current.length >= 20 || current.some(l => l.name.toLowerCase() === clean.toLowerCase())) return current;
  let index = 1; while (current.some(l => l.id === "list-" + index)) index++;
  return [...current, { id: "list-" + index, name: clean, playerIds: [] }];
}
