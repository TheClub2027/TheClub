"use client";
import { ClubHeraldry } from "./club-heraldry";
import { clubDeviceInks } from "@/lib/club-ink";
import { ClubEmblemEngraving } from "./club-emblem-engraving";
import { getClubBadgeDesign, getClubDirectoryLabel, resolveClubDirectoryId, type Club, type ClubBadge } from "@/lib/game";

export function ClubBadgeEmblemArt({ emblem, metal, ink, accent }: { emblem: ClubBadge["emblem"]; metal: string; ink: string; accent: string }) {
  switch (emblem) {
    case "tower": return <g fill={ink} stroke={metal} strokeWidth="2"><path d="M51 30h26v43H51zM46 26h36v8H46zM55 20h18v8H55z"/><path d="M57 39h5v9h-5zm10 0h5v9h-5zM59 57h10v16H59z" fill={accent}/></g>;
    case "oak": return <g fill={metal} stroke={ink} strokeWidth="1.5"><path d="M63 76V43m0 13L45 46m18 17 19-18M62 69 43 62m19 8 20-8" strokeWidth="4" fill="none"/><circle cx="45" cy="40" r="9"/><circle cx="63" cy="33" r="10"/><circle cx="82" cy="40" r="9"/><circle cx="45" cy="58" r="7"/><circle cx="82" cy="57" r="7"/></g>;
    case "eagle": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m22 48 22-15 17 9 3-12 5 12 17-9 22 15-23 10 15 15-27-6-9-10-9 10-27 6 15-15z"/><path d="m50 48 14 11 14-11-5 20-9 7-9-7z" fill={accent}/></g>;
    case "anchor": return <g fill="none" stroke={metal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><circle cx="64" cy="35" r="9"/><path d="M64 44v35m-27-18q2 23 27 23t27-23M48 54 35 68m45-14 13 14M52 48h24"/><path d="M64 51v26" stroke={accent}/></g>;
    case "bridge": return <g fill="none" stroke={metal} strokeWidth="4" strokeLinejoin="round"><path d="M31 72h66M37 66V43m54 23V43M32 43q32-31 64 0M51 43v23m26-23v23M43 76v7m42-7v7"/><path d="M39 46q25-19 50 0" stroke={accent} strokeWidth="2"/></g>;
    case "crown": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m35 42 9 30h40l9-30-18 13-11-25-11 25z"/><path d="M42 79h44v7H42z" fill={accent}/><circle cx="35" cy="40" r="4"/><circle cx="64" cy="27" r="4"/><circle cx="93" cy="40" r="4"/></g>;
    case "ship": return <g fill="none" stroke={metal} strokeWidth="3.5" strokeLinejoin="round"><path d="M29 67h70L86 81H43zM64 27v39m4-34 21 33H68zm-7 7L41 64h20z" fill={accent}/><path d="M34 88q10-8 20 0t20 0 20 0 20 0" strokeWidth="3"/></g>;
    case "lighthouse": return <g stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M51 76 56 40h16l5 36z" fill={metal}/><path d="M52 43h24V31H52zM49 29h30v-5H49zM58 46h5v8h-5zm9 0h5v8h-5z" fill={accent}/><path d="m53 35-18-9m40 9 18-9" stroke={metal} strokeWidth="3"/></g>;
    case "mountain": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m25 76 24-38 13 18 10-14 32 34z"/><path d="m43 55 7-11 7 10-7-3zm31-4 5-7 7 10-7-3z" fill={accent}/><path d="M29 82h71" fill="none" stroke={accent} strokeWidth="3"/></g>;
    case "rose": return <g fill={metal} stroke={ink} strokeWidth="2"><path d="M64 40c-13-18-29-3-14 9-19 5-11 25 5 18 3 18 24 18 18 1 19 6 25-13 8-19 16-13 0-29-13-13z"/><circle cx="64" cy="53" r="8" fill={accent}/><path d="M63 68v14m0-9-12-7m12 9 12-8" fill="none" stroke={metal} strokeWidth="3"/></g>;
    case "wheel": return <g fill="none" stroke={metal} strokeWidth="3.2"><circle cx="64" cy="54" r="25"/><circle cx="64" cy="54" r="8" fill={accent}/><path d="M64 29v17m0 16v17M39 54h17m16 0h17M46 36l12 12m12 12 12 12m0-36L70 48M58 60 46 72"/></g>;
    case "flame": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M65 23c5 18-10 20-4 32 5-8 12-9 13-20 16 15 22 34 9 48-11 13-34 10-43-4-10-16 1-33 14-45-1 13 1 17 6 20 8-11 5-19 5-31z"/><path d="M64 56c10 9 11 20 3 27-6 5-16 2-17-6-1-7 5-13 14-21z" fill={accent}/></g>;
    case "lion": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m64 25 12 9 15-2 1 15 9 11-9 11-2 15-15-2-11 9-12-9-15 2-1-15-10-11 10-11 1-15 15 2z"/><path d="m52 48 8 4 4-4 4 4 8-4-3 16q-9 12-18 0z" fill={accent}/><circle cx="57" cy="56" r="2" fill={ink}/><circle cx="71" cy="56" r="2" fill={ink}/></g>;
    case "stag": return <g fill="none" stroke={metal} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M64 43v37m0-31L50 34l-9 6-9-6m32 15 14-15 9 6 9-6M50 34v-9m-9 15-8 7m31 2 15-15v-9m9 17 8 7M53 58l11 8 11-8"/><circle cx="55" cy="58" r="2" fill={accent}/><circle cx="73" cy="58" r="2" fill={accent}/></g>;
    case "compass": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><circle cx="64" cy="54" r="29" fill="none" stroke={metal} strokeWidth="3"/><path d="m64 25 8 29-8 29-8-29z"/><path d="m35 54 29-7 29 7-29 7z" fill={accent}/><circle cx="64" cy="54" r="5" fill={ink}/></g>;
    case "mill": return <g fill="none" stroke={metal} strokeWidth="4" strokeLinejoin="round"><path d="M47 78V56h34v22M43 53h42L64 36z" fill={accent}/><circle cx="64" cy="35" r="5" fill={metal}/><path d="M64 35 41 22m23 13 23-13M64 35l-2-25m2 25 2 26"/><path d="M51 64h8v14m10-14h8v14" strokeWidth="2"/></g>;
    case "torch": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M64 25c12 12 14 21 0 29-14-8-12-17 0-29z" fill={accent}/><path d="M56 54h16l-3 24H59zM51 80h26v7H51z"/><path d="M64 59v16" stroke={accent} strokeWidth="3"/></g>;
    case "falcon": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M18 39 45 45 60 30l4 15 12-15 7 17 29-10-17 25-22 6-10 13-11-13-22-6z"/><path d="m71 48 15 2-11 10-9-2z" fill={accent}/><circle cx="70" cy="49" r="2.6" fill={ink}/></g>;
    case "horse": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m42 83 3-19-12-16 11-21 18 8 16-7 12 13-10 13-2 29-11 5-2-25-11 3-2 21z"/><path d="m38 31-8-14 19 6m29 5 8-15 3 20" fill={accent}/><circle cx="76" cy="43" r="2.5" fill={ink}/><path d="m82 61 12 5-12 4" fill="none" stroke={accent} strokeWidth="3"/></g>;
    case "fox": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m30 32 24 8 10-8 10 8 24-8-7 34-27 21-27-21z"/><path d="m34 36 16 7-10 12zm60 0-16 7 10 12z" fill={accent}/><path d="m53 62 11-6 11 6-11 12z" fill={ink}/><circle cx="51" cy="55" r="2.5" fill={ink}/><circle cx="77" cy="55" r="2.5" fill={ink}/></g>;
    case "boar": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M31 43 42 31l15 4 8-8 8 8 15-4 11 12-6 24-19 16H49L30 67z"/><path d="m32 44-12-10 4 25m72-15 12-10-4 25" fill={accent}/><path d="M49 59q15-9 30 0v15q-15 11-30 0z" fill={accent}/><circle cx="48" cy="49" r="2.4" fill={ink}/><circle cx="80" cy="49" r="2.4" fill={ink}/></g>;
    case "badger": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M28 47q10-18 36-18t36 18l-9 28q-10 12-27 12T37 75z"/><path d="M53 34h22l-5 31-6 13-7-13z" fill={accent}/><path d="M30 51 16 45l8 18m80-12 8-6-5 19" fill={metal}/><circle cx="47" cy="58" r="2.5" fill={ink}/><circle cx="81" cy="58" r="2.5" fill={ink}/><path d="M60 73h8" stroke={ink} strokeWidth="3"/></g>;
    case "ram": return <g fill="none" stroke={metal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M46 54q-22 1-19-17 4-18 20-7l9 14m26 10q22 1 19-17-4-18-20-7l-9 14"/><path d="M51 42q-10-16 4-23m22 23q10-16-4-23"/><path d="M48 52q0 27 16 34 16-7 16-34M55 62l9 7 9-7"/><circle cx="56" cy="56" r="2" fill={accent}/><circle cx="72" cy="56" r="2" fill={accent}/></g>;
    case "heron": return <g fill="none" stroke={metal} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M35 82h56M47 78q8-20 4-35-3-11 8-19 3 18 14 20 13 2 7 17l-7 17m-13-37q-9-7-15-16m15 16 13-11"/><path d="m70 49 25-5-20 12" fill={accent} stroke={accent}/><path d="m57 79-8 10m28-10 7 10"/></g>;
    case "cross": return <g fill={metal} stroke={ink} strokeWidth="2"><path d="M55 24h18v20h20v18H73v29H55V62H35V44h20z"/><path d="M64 28v57M39 53h50" stroke={accent} strokeWidth="2.5"/></g>;
    case "football": return <g fill={metal} stroke={ink} strokeWidth="2.5" strokeLinejoin="round"><circle cx="64" cy="55" r="31"/><path d="m64 38 13 9-5 15H56l-5-15zm0-14 12 4 3 11m16 1-8 9m-2 22-12-2m-27 1-2-16m-9-18 13 4m8 30 8-10m16-24-9 2" fill={accent}/><path d="m64 38 13 9-5 15H56l-5-15z" fill={ink}/></g>;
    case "castle": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M31 82V49h12V34h15v15h12V34h15v15h12v33z"/><path d="M24 84h80v7H24zM52 65h24v17H52z" fill={accent}/><path d="M37 57h7v9h-7zm46 0h7v9h-7z" fill={ink}/><path d="M60 27h8v8h-8z" fill={accent}/></g>;
    case "fern": return <g fill="none" stroke={metal} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M64 87V28m0 52q-18-5-28-19m28 10q17-6 27-21M64 61Q48 58 41 44m23 6q14-5 20-18M64 42q-10-5-13-15m13 8q10-5 14-13"/><path d="M64 87q-10-10-24-8m24 8q11-10 24-8" stroke={accent}/></g>;
    case "bell": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M39 70q8-10 8-29 2-18 17-18t17 18q0 19 8 29l8 7H31z"/><path d="M27 81h74v7H27z" fill={accent}/><circle cx="64" cy="90" r="5" fill={accent}/><path d="M59 22q5-8 10 0" fill="none" stroke={accent} strokeWidth="3"/></g>;
    case "key": return <g fill="none" stroke={metal} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"><circle cx="45" cy="52" r="17"/><path d="m59 64 35 26m-12-9 8-9m-17 2 8-9"/><circle cx="45" cy="52" r="6" fill={accent} stroke={accent}/></g>;
    case "crescent": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M78 22q-34 5-35 33 0 30 33 37-21 17-43 1-24-17-13-46 11-30 58-25z"/><circle cx="87" cy="39" r="4" fill={accent} stroke="none"/><circle cx="98" cy="59" r="2.8" fill={accent} stroke="none"/></g>;
    case "pine": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m64 18 16 24H70l18 24H74l19 22H35l19-22H40l18-24H48z"/><path d="M59 71h10v20H59z" fill={accent}/><path d="M64 25 54 43h10L51 63h13L46 82h18" fill="none" stroke={accent} strokeWidth="2.5"/></g>;
    case "knot": return <g fill="none" stroke={metal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M39 36h50v38H39zM39 55h50m-25-19v38"/><path d="M39 36q25 0 25 19t25 19M89 36Q64 36 64 55t-25 19" stroke={accent} strokeWidth="3"/><circle cx="64" cy="55" r="6" fill={metal} stroke={ink}/></g>;
    case "river": return <g fill="none" stroke={metal} strokeWidth="6" strokeLinecap="round"><path d="M32 38q16-12 32 0t32 0m-64 17q16-12 32 0t32 0m-64 17q16-12 32 0t32 0"/><path d="M64 23v57" stroke={accent} strokeWidth="3"/><path d="m54 69 10 13 10-13" stroke={accent} strokeWidth="3"/></g>;
    case "phoenix": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M64 82q-21-15-7-37-1 15 8 18 11-12 7-35 27 25 15 50l14-6-17 24H44L27 72l15 8-13-26 25 16-8-24z"/><path d="M64 44q8 15 0 31-8-9-8-17" fill={accent}/><path d="M39 87h50" fill="none" stroke={accent} strokeWidth="3"/></g>;
    default: return <g fill={metal} stroke={ink} strokeWidth="1.5"><path d="m64 25 8 17 19 3-14 13 4 19-17-9-17 9 4-19-14-13 19-3z"/><circle cx="64" cy="54" r="5" fill={accent}/></g>;
  }
}

type CrestClub = Pick<Club, "shortName" | "colors"> & Partial<Pick<Club, "id" | "foundedYear" | "badge" | "name">>;

export function ClubCrestArt({ club }: { club: CrestClub }) {
  const suppliedName = (club.name ?? club.shortName).trim();
  const resolved = resolveClubDirectoryId(club.id ?? suppliedName);
  const name = resolved ? getClubDirectoryLabel(resolved) : suppliedName || "Club";
  const identity = club.id ?? club.shortName;
  const badge = club.badge ?? getClubBadgeDesign(identity, club.colors, club.foundedYear);
  const inks = clubDeviceInks(badge);
  return <ClubHeraldry name={name} identity={identity} badge={badge}
    emblem={<>
      <ClubBadgeEmblemArt emblem={badge.emblem} metal={inks.metal} ink={inks.ink} accent={inks.accent}/>
      <ClubEmblemEngraving emblem={badge.emblem} color={inks.ink}/>
    </>}/>;
}

export default function ClubCrest({ club, size = "normal" }: { club: CrestClub; size?: "small" | "normal" | "large" }) {
  return <span className={`club-crest crest-${size}`}><ClubCrestArt club={club} /></span>;
}

