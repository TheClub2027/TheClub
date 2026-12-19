import type { StaffMember, StaffRole } from "./world-staff-database";

export type FormerCareerPath = "Manager" | "Assistant" | "Coach" | "Goalkeeping coach" | "Academy coach" | "Scout" | "Recruitment director" | "Director of football" | "Agent" | "Pundit" | "Ambassador" | "Executive" | "Owner" | "Retirement";
export type FormerPlayerCareer = {
  playerId: string; name: string; nationality: string; age: number; formerClubId: string | null; retiredSeason: number;
  path: FormerCareerPath; status: "Training" | "Available" | "Employed" | "Retired";
  eligibleSeason: number; ability: number; staffId?: string; employerId?: string; history: { season: number; event: string }[];
};

const STAFF_PATHS: Partial<Record<FormerCareerPath, StaffRole>> = {
  Manager: "First-Team Manager", Assistant: "Assistant Manager", Coach: "First-Team Coach",
  "Goalkeeping coach": "Goalkeeping Coach", "Academy coach": "Academy Director",
  Scout: "Head Scout", "Recruitment director": "Sporting Director", "Director of football": "Sporting Director", Executive: "Finance Director",
};

function fraction(text: string) {
  let hash = 2166136261;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) / 4294967296;
}

export function createFormerPlayerCareer(input: {
  id: string; name: string; nationality: string; age: number; clubId: string | null; season: number;
  ability: number; leadership: number; professionalism: number; appearances: number; position: string;
  qualifications?: readonly string[];
}): FormerPlayerCareer {
  const leadership = input.leadership;
  const professional = input.professionalism;
  const options: { path: FormerCareerPath; score: number }[] = [
    { path: "Manager", score: leadership * .55 + input.ability * .2 + professional * .25 - 14 },
    { path: "Assistant", score: leadership * .55 + professional * .45 - 5 },
    { path: input.position === "GK" ? "Goalkeeping coach" : "Coach", score: professional * .65 + input.ability * .35 },
    { path: "Academy coach", score: professional * .7 + leadership * .3 },
    { path: "Scout", score: professional * .5 + input.ability * .5 },
    { path: "Recruitment director", score: leadership * .6 + professional * .4 - 12 },
    { path: "Director of football", score: leadership * .65 + Math.min(95, input.appearances / 6) * .35 - 12 },
    { path: "Agent", score: leadership * .45 + input.ability * .35 + 8 },
    { path: "Pundit", score: input.ability * .65 + leadership * .35 },
    { path: "Ambassador", score: Math.min(100, input.appearances / 5) * .45 + input.ability * .55 },
    { path: "Executive", score: leadership * .6 + professional * .4 - 15 },
    { path: "Owner", score: input.ability * .55 + leadership * .45 - 28 },
    { path: "Retirement", score: 52 },
  ];
  const path = options.map(option => ({ ...option, score: option.score + fraction(input.id + ":" + option.path) * 32
    + (input.qualifications?.some(q => q.toLowerCase().includes(option.path.toLowerCase())) ? 14 : 0) }))
    .sort((a, b) => b.score - a.score)[0].path;
  const staffRole = STAFF_PATHS[path];
  const training = Boolean(staffRole) && !input.qualifications?.length;
  const status = path === "Retirement" ? "Retired" : training ? "Training" : "Available";
  return { playerId: input.id, name: input.name, nationality: input.nationality, age: input.age, formerClubId: input.clubId,
    retiredSeason: input.season, path, status, eligibleSeason: input.season + (training ? 1 + Math.floor(fraction(input.id + ":training") * 2) : 0),
    ability: Math.max(35, Math.min(88, Math.round(30 + professional * .25 + leadership * .2 + Math.min(400, input.appearances) / 40))),
    history: [{ season: input.season, event: "Retired from playing · " + path }] };
}

export function advanceFormerPlayerCareer(record: FormerPlayerCareer, season: number): FormerPlayerCareer {
  if (season < record.eligibleSeason) return record;
  if (record.status === "Training") return { ...record, status: "Available", ability: Math.min(92, record.ability + 3),
    history: [...record.history, { season: record.eligibleSeason, event: "Completed career training" }] };
  if (record.status !== "Available" || STAFF_PATHS[record.path]) return record;
  return { ...record, status: "Employed", history: [...record.history, { season, event: "Started work as " + record.path }] };
}

export function formerPlayerPublicRole(record: FormerPlayerCareer) {
  if (record.status !== "Employed") return null;
  if (record.path === "Agent") return { id: "former-agent-" + record.playerId, name: record.name, reputation: record.ability, personality: "Pragmatic" as const, feeRate: .065 };
  if (record.path === "Pundit") return { id: "former-pundit-" + record.playerId, name: record.name, role: "Pundit" as const, outlet: "Football analysis desk", personality: "Measured" as const, credibility: record.ability };
  return null;
}

export function formerPlayerStaff(record: FormerPlayerCareer, clubId: string | null = null, clubName: string | null = null): StaffMember | null {
  const role = STAFF_PATHS[record.path];
  if (!role || record.status === "Training" || record.status === "Retired") return null;
  return { id: record.staffId ?? "former-player-staff-" + record.playerId, formerPlayerId: record.playerId,
    name: record.name, role, age: record.age + Math.max(0, record.eligibleSeason - record.retiredSeason),
    nationality: record.nationality, region: "Former players", experience: Math.max(1, record.eligibleSeason - record.retiredSeason),
    ability: record.ability, wage: Math.round((300 + record.ability * 15) / 50) * 50,
    focus: record.path, clubId, clubName };
}

export function employFormerPlayer(record: FormerPlayerCareer, season: number, clubId: string): FormerPlayerCareer {
  const staff = formerPlayerStaff(record);
  if (!staff || record.status !== "Available") return record;
  return { ...record, status: "Employed", staffId: staff.id, employerId: clubId,
    history: [...record.history, { season, event: "Joined club staff" }] };
}
