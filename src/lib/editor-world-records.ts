import type { Career, Club, ClubBadge, DetailedPosition, Player, Position } from "./game";
import { DETAILED_POSITION_ORDER } from "./detailed-position-order";
import { CLUB_BADGE_EMBLEMS, CLUB_BADGE_FIELDS, CLUB_BADGE_SHAPES } from "./game";
import type { StaffMember } from "./world-staff-database";
import { STAFF_ROLES } from "./world-staff-database";

export function editPlayerPositions(career: Career, playerId: string, primary: DetailedPosition, secondary: DetailedPosition[]): Career {
  const next = { ...career, players: career.players.slice() };
  applyPlayerPositions(next, playerId, primary, secondary);
  return next;
}

export function applyPlayerPositions(career: Career, playerId: string, primary: DetailedPosition, secondary: DetailedPosition[], knownIndex?: number): void {
  const index = knownIndex ?? career.players.findIndex(p => p.id === playerId);
  if (index < 0 || !DETAILED_POSITION_ORDER.includes(primary) || secondary.some(p => !DETAILED_POSITION_ORDER.includes(p))) throw new Error("Invalid player positions.");
  const positions = [...new Set([primary, ...secondary])];
  if (positions.length > 4 || positions.some(p => (p === "GK" || p === "SGK") !== (primary === "GK" || primary === "SGK"))) throw new Error("Choose up to four compatible positions.");
  const group = (p: DetailedPosition): Position => ["GK", "SGK"].includes(p) ? "GK" : ["DL", "DC", "DR", "WCB"].includes(p) ? "DEF" : ["CDM", "CM", "CAM", "CAP"].includes(p) ? "MID" : "FWD";
  const fit: NonNullable<Player["detailedPositionProficiency"]> = {};
  positions.forEach((p, i) => { fit[p] = [100, 85, 75, 65][i]; });
  const broad = [...new Set(positions.map(group))];
  const player = career.players[index];
  career.players[index] = { ...player, position: group(primary), preferredPositions: broad, detailedPositionProficiency: fit, editorPositionOrder: positions,
    positionProficiency: Object.fromEntries(broad.map((p, i) => [p, i === 0 ? 100 : 75])) };
}

export type ClubIdentityEdit = { nickname: string; badge: ClubBadge; rivals: string[]; history: NonNullable<Club["history"]> };

export function editClubIdentity(career: Career, clubId: string, edit: ClubIdentityEdit): Career {
  if (!career.clubs.some(c => c.id === clubId) && !career.editorClubOverrides?.[clubId]) throw new Error("Club not found.");
  const badge = edit.badge;
  if (edit.nickname.length > 60 || !CLUB_BADGE_SHAPES.includes(badge.shape) || !CLUB_BADGE_EMBLEMS.includes(badge.emblem)
    || (badge.field && !CLUB_BADGE_FIELDS.includes(badge.field)) || badge.foundingYear < 1800 || badge.foundingYear > 2100
    || !badge.colors.every(c => /^#[0-9a-f]{6}$/i.test(c)) || (badge.accent && !/^#[0-9a-f]{6}$/i.test(badge.accent))) throw new Error("Check the badge and nickname details.");
  const rivals = [...new Set(edit.rivals)];
  if (rivals.some(id => id === clubId || (!career.clubs.some(c => c.id === id) && !career.editorClubOverrides?.[id]))) throw new Error("Choose existing rival clubs.");
  if (edit.history.length > 100 || edit.history.some(h => !Number.isInteger(h.year) || h.year < 1800 || h.year > 2100 || !h.title.trim() || h.title.length > 100 || h.detail.length > 1000)) throw new Error("Check the history entries.");
  const next = { ...career, clubs: career.clubs.map(c => ({ ...c })), editorClubOverrides: { ...career.editorClubOverrides } };
  if (next.editorClubOverrides[clubId]) next.editorClubOverrides[clubId] = { ...next.editorClubOverrides[clubId] };
  const club = next.clubs.find(c => c.id === clubId) ?? next.editorClubOverrides[clubId];
  Object.assign(club, { nickname: edit.nickname.trim(), foundedYear: badge.foundingYear, badge: structuredClone(badge), rivals, history: structuredClone(edit.history) });
  for (const other of next.clubs) {
    if (other.id === clubId) continue;
    other.rivals = rivals.includes(other.id) ? [...new Set([...(other.rivals ?? []), clubId])] : (other.rivals ?? []).filter(id => id !== clubId);
  }
  return next;
}

export function editClubStaff(career: Career, clubId: string, staffId: string, edit: Pick<StaffMember, "name" | "age" | "ability" | "wage" | "role" | "attributes">): Career {
  const next = { ...career, clubs: [...career.clubs], editorClubOverrides: { ...career.editorClubOverrides }, aiManagerCareers: { ...career.aiManagerCareers } };
  const index = next.clubs.findIndex(c => c.id === clubId);
  const source = index >= 0 ? next.clubs[index] : next.editorClubOverrides[clubId];
  if (source) {
    const copy = { ...source, staff: structuredClone(source.staff), board: structuredClone(source.board) };
    if (index >= 0) next.clubs[index] = copy;
    else next.editorClubOverrides[clubId] = copy;
  }
  if (next.aiManagerCareers[staffId]) next.aiManagerCareers[staffId] = { ...next.aiManagerCareers[staffId] };
  applyClubStaffEdit(next, clubId, staffId, edit);
  return next;
}

/** Update a record in an already cloned career. */
export function applyClubStaffEdit(next: Career, clubId: string, staffId: string, edit: Pick<StaffMember, "name" | "age" | "ability" | "wage" | "role" | "attributes">): void {
  const career = next;
  const original = career.clubs.find(c => c.id === clubId) ?? career.editorClubOverrides?.[clubId];
  if (!original || ![...(original.staff ?? []), ...(original.board ?? [])].some(s => s.id === staffId)) throw new Error("Staff member not found.");
  if (!edit.name.trim() || edit.name.length > 60 || !Number.isInteger(edit.age) || edit.age < 18 || edit.age > 85
    || !Number.isInteger(edit.ability) || edit.ability < 1 || edit.ability > 99 || !Number.isFinite(edit.wage) || edit.wage < 0 || edit.wage > 1000000
    || !STAFF_ROLES.includes(edit.role) || (edit.attributes && Object.values(edit.attributes).some(v => !Number.isInteger(v) || v < 1 || v > 99))) throw new Error("Check the staff details and ratings.");
  const club = next.clubs.find(c => c.id === clubId) ?? next.editorClubOverrides![clubId];
  const member = [...(club.staff ?? []), ...(club.board ?? [])].find(s => s.id === staffId)!;
  if (edit.role === "First-Team Manager" && [...(club.staff ?? []), ...(club.board ?? [])].some(s => s.id !== staffId && s.role === edit.role)) throw new Error("This club already has a first-team manager.");
  Object.assign(member, edit, { name: edit.name.trim() });
  const boardRole = ["Chairperson", "Sporting Director", "Finance Director", "Supporter Director"].includes(edit.role);
  club.staff = (club.staff ?? []).filter(s => s.id !== staffId);
  club.board = (club.board ?? []).filter(s => s.id !== staffId);
  (boardRole ? club.board : club.staff).push(member);
  const manager = next.aiManagerCareers?.[staffId];
  if (manager) { manager.name = member.name; manager.reputation = member.ability; }
}
