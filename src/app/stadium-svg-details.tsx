import type { Club } from "@/lib/game";
import { ClubCrestArt } from "./club-crest";
import { getMainStadiumStand } from "@/lib/stadium-main-stand";
import type { StandSide } from "@/lib/stadium-designs";
import type { Draft } from "./stadium-architect";

type DistrictProps = { club: Club; site: string; accent: string };
type SignageProps = { club: Club; draft: Draft; primary: string; accent: string };

function seedFrom(value: string) {
  return [...value].reduce((hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619), 2166136261) >>> 0;
}

export function getStadiumStandTitle(club: Club, draft: Draft, side: StandSide) {
  const saved = draft.standNames[side]?.trim();
  if (saved && saved.toLowerCase() !== `${side} stand`) return saved;
  const clubIdentity = club.shortName?.trim() || club.city;
  const defaults: Record<StandSide, string> = {
    north: `${club.sponsor?.trim() || clubIdentity} Stand`,
    east: `${clubIdentity} Legends Stand`,
    south: `${club.city} Founders' Stand`,
    west: `${clubIdentity} End`,
  };
  return defaults[side];
}

export function StadiumDistrictBackdrop({ club, site, accent }: DistrictProps) {
  const seed = seedFrom(`${club.id}:${site}`);
  const detail = (index: number) => (seed >>> ((index % 4) * 8)) % 13;
  const compact = ["Dense terraces", "Railway quarter", "Market streets"].includes(site);
  const parkland = ["Parkland", "Hillside green"].includes(site);
  const houseCount = site === "Dense terraces" ? 18 : site === "Railway quarter" ? 11 : site === "Market streets" ? 12 : parkland ? 6 : 9;
  const rows = site === "Dense terraces" ? 2 : site === "Railway quarter" || site === "Market streets" ? 2 : 1;
  const walls = ["#b86e50", "#d0b37e", "#92725c", "#a37c62", "#788a71", "#c49d72", "#bd8c68", "#858b78"];
  const roofs = ["#51443b", "#71624e", "#555b52", "#796052", "#40514b", "#867452"];
  const homes = Array.from({ length: houseCount * rows }, (_, index) => {
    const row = Math.floor(index / houseCount);
    const local = index % houseCount;
    const x = 28 + local * (944 / Math.max(1, houseCount - 1)) + (detail(local + row * 7) - 6) * 1.1;
    const base = row === 0 ? 247 + (detail(local + 2) % 3) * 4 : 186 + (detail(local + 5) % 3) * 5;
    const width = (compact ? 37 : 48) + detail(local + row * 11) * (compact ? 0.62 : 0.82);
    const floors = (compact ? 2 : 1) + (detail(local + row * 13) % (compact ? 2 : 2));
    const wallHeight = floors * (compact ? 11 : 10);
    const roofHeight = 7 + detail(local + 3) % 5;
    const wall = walls[(local + row * 3 + detail(local + 1)) % walls.length];
    const roof = roofs[(local + row + detail(local + 4)) % roofs.length];
    const windowCount = width > 52 ? 3 : 2;
    return <g key={`district-house-${row}-${local}`} transform={`translate(${x} ${base})`}>
      <path d={`M${-width / 2 - 3} ${-wallHeight + 1} L0 ${-wallHeight - roofHeight} ${width / 2 + 3} ${-wallHeight + 1} L${width / 2 + 1} ${-wallHeight + 5} L${-width / 2 - 1} ${-wallHeight + 5}Z`} fill={roof} stroke="#3d4039" strokeWidth="1.5" />
      <rect x={-width / 2} y={-wallHeight} width={width} height={wallHeight} fill={wall} stroke="#efe0bd" strokeOpacity=".48" strokeWidth="1.3" />
      {Array.from({ length: floors }, (_, floor) => Array.from({ length: windowCount }, (_, pane) => {
        const paneX = -width * 0.31 + pane * (width * 0.62 / Math.max(1, windowCount - 1));
        const paneY = -wallHeight + 3.5 + floor * 10.5;
        return <g key={`window-${floor}-${pane}`}><rect x={paneX - 2.5} y={paneY} width="5" height="5.2" fill={detail(index + floor + pane) % 4 === 0 ? "#f5d990" : "#496e76"} stroke="#e5d5b5" strokeWidth=".8" /><path d={`M${paneX} ${paneY}v5.2`} stroke="#d7cdb4" strokeWidth=".55" /></g>;
      }))}
      <rect x="-3.2" y="-8" width="6.4" height="8" fill="#403931" />
      {local % 3 === 0 && <path d={`M${width * .23} ${-wallHeight - roofHeight + 2}v-8h4v9`} fill="#635448" stroke="#2f3933" strokeWidth="1" />}
      <path d={`M${-width / 2 - 1} 0h${width + 2}`} stroke="#eee0c3" strokeOpacity=".66" strokeWidth="1.4" />
    </g>;
  });

  const landmark = (x: number, y: number, width: number, height: number, title: string, glass = false, color = "#7f6754") => {
    const floors = Math.max(3, Math.floor(height / 13));
    return <g key={`landmark-${title}`}>
      <rect x={x - width / 2 - 5} y={y - height + 5} width={width + 10} height={height + 6} rx="3" fill="#15221f" opacity=".24" />
      <rect x={x - width / 2} y={y - height} width={width} height={height} fill={glass ? "#536e70" : color} stroke="#e0cfaa" strokeWidth="2" />
      <path d={`M${x - width / 2 - 2} ${y - height}h${width + 4}l-4 -8h${-width + 8}Z`} fill={glass ? "#a9bbb0" : "#594b3e"} stroke="#ede0c0" strokeWidth="1.4" />
      {Array.from({ length: floors }, (_, floor) => Array.from({ length: Math.max(2, Math.floor(width / 13)) }, (_, pane) => {
        const windowWidth = Math.min(7, width / 7);
        const px = x - width * .4 + pane * (width * .8 / Math.max(1, Math.floor(width / 13) - 1));
        const py = y - height + 8 + floor * (height - 25) / Math.max(1, floors - 1);
        return <rect key={`landmark-window-${floor}-${pane}`} x={px - windowWidth / 2} y={py} width={windowWidth} height="6" fill={glass ? "#9ac1bd" : (floor + pane + detail(floor + pane)) % 4 ? "#668a8a" : "#efd28a"} stroke="#efe3c4" strokeWidth=".7" />;
      }))}
      <rect x={x - width * .39} y={y - 15} width={width * .78} height="13" rx="2" fill="#12272b" stroke={accent} strokeWidth="1.4" />
      <text x={x} y={y - 5} textAnchor="middle" style={{ fontFamily: "Arial, sans-serif", fontSize: "8px", fontWeight: 800, letterSpacing: ".05em" }}>{title.toUpperCase()}</text>
    </g>;
  };

  const railway = site === "Railway quarter";
  const market = site === "Market streets";
  const waterfront = ["Waterside quay", "Harbour edge", "Riverside mills"].includes(site);
  const industrial = site === "Industrial fringe";
  const hotelEligible = detail(14) % 4 === 0 || (club.stadium?.capacity ?? 0) >= 25_000 || (club.reputation ?? 0) >= 48;

  return <g className="stadium-district-backdrop" aria-label={`${club.city} local streets and buildings`}>
    <path d="M0 278H1000" stroke="#3f4541" strokeWidth="18" />
    <path d="M0 278H1000" stroke="#d6cfb4" strokeWidth="1.8" strokeDasharray="12 14" opacity=".88" />
    {(compact || site === "Suburban campus") && <path d="M92 158V560M908 158V560" stroke="#464a43" strokeWidth="12" />}
    {homes}
    {railway && <g aria-label={`${club.city} railway station`}>
      <path d="M841 305H1000" stroke="#494d48" strokeWidth="16" />
      <path d="M841 300H1000M841 310H1000" stroke="#bec2b7" strokeWidth="2.2" />
      {Array.from({ length: 8 }, (_, tie) => <path key={`rail-sleeper-${tie}`} d={`M${847 + tie * 20} 296v18`} stroke="#6d5945" strokeWidth="3" />)}
      <rect x="854" y="230" width="112" height="42" rx="4" fill="#a88868" stroke="#f2dfb9" strokeWidth="2" />
      <path d="M846 232 910 213 975 232Z" fill="#334941" stroke="#dec99d" strokeWidth="2" />
      <rect x="866" y="218" width="89" height="15" rx="3" fill="#112a2c" stroke={accent} strokeWidth="1.5" />
      <text x="910" y="229" textAnchor="middle" style={{ fontFamily: "Arial, sans-serif", fontSize: "9px", fontWeight: 800, letterSpacing: ".08em" }}>{club.city.toUpperCase()} STATION</text>
      <rect x="860" y="280" width="90" height="14" rx="3" fill="#697872" stroke="#f1e0bd" strokeWidth="1.4" />
      <path d="M868 274v19M940 274v19" stroke="#6c7770" strokeWidth="2" />
      <g transform={`translate(${851 + detail(15) * 2} 314)`}>
        <rect width="84" height="22" rx="5" fill="#25495b" stroke="#e8d49b" strokeWidth="1.6" />
        <rect x="5" y="5" width="14" height="11" rx="2" fill="#a9d7dc" />
        <rect x="24" y="5" width="14" height="11" rx="2" fill="#a9d7dc" />
        <rect x="45" y="5" width="14" height="11" rx="2" fill="#a9d7dc" />
        <rect x="65" y="5" width="13" height="11" rx="2" fill="#a9d7dc" />
      </g>
    </g>}
    {market && <>
      {landmark(884, 248, 75, 138, `${club.city} Grand Hotel`, true, "#887359")}
      {landmark(116, 242, 66, 93, `${club.city} Exchange`, false, "#a77d5d")}
      <path d="M44 285H955" stroke="#65665d" strokeWidth="5" opacity=".7" />
    </>}
    {waterfront && <>
      <path d="M849 181 1000 154v208l-151-18Z" fill="#376d78" stroke="#c5d3c2" strokeWidth="3" />
      <path d="M862 205 989 184M856 230 995 207M854 255 997 231" stroke="#8fb5ad" strokeWidth="2" opacity=".7" />
      {landmark(910, 260, 72, 122, `${club.city} Quay Hotel`, true)}
      <path d="M865 356h132" stroke="#9b9a81" strokeWidth="9" />
      <path d="M874 353v-18h45v18m8 0v-12h52v12" fill="none" stroke="#d5c59d" strokeWidth="2" />
    </>}
    {industrial && <g aria-label={`${club.city} industrial works`}>
      <rect x="856" y="215" width="140" height="86" fill="#817866" stroke="#d3c5a3" strokeWidth="2" />
      <path d="M842 215 880 188 909 215 936 187 975 215Z" fill="#544c43" stroke="#d3c5a3" strokeWidth="2" />
      {Array.from({ length: 4 }, (_, bay) => <rect key={`factory-door-${bay}`} x={868 + bay * 31} y="246" width="19" height="35" fill="#4f6b6b" stroke="#d8c9a9" strokeWidth="1.4" />)}
      {[878, 936, 980].map((x, chimney) => <g key={`factory-stack-${x}`}><rect x={x} y={154 + detail(chimney) * 2} width="10" height="62" fill={chimney % 2 ? "#875b4a" : "#65594d"} stroke="#dac8a7" strokeWidth="1.2" /><path d={`M${x - 4} ${152 + detail(chimney) * 2}h18`} stroke="#3d403b" strokeWidth="5" /></g>)}
      <rect x="874" y="223" width="99" height="15" rx="3" fill="#18302c" stroke={accent} strokeWidth="1.4" />
      <text x="924" y="234" textAnchor="middle" style={{ fontFamily: "Arial, sans-serif", fontSize: "9px", fontWeight: 800, letterSpacing: ".08em" }}>{club.city.toUpperCase()} WORKS</text>
    </g>}
    {site === "Suburban campus" && hotelEligible && landmark(893, 253, 72, (club.stadium?.capacity ?? 0) >= 40_000 ? 145 : 105, `${club.city} Stadium Hotel`, true)}
    {site === "Suburban campus" && !hotelEligible && detail(15) % 3 === 1 && landmark(891, 264, 70, 76, `${club.city} Social Club`, false, "#967252")}
    {parkland && !hotelEligible && <g aria-label="Club community pavilion">
      <path d="M853 266 915 231 980 266Z" fill="#3d4f40" stroke="#e1d0a5" strokeWidth="2" />
      <rect x="862" y="266" width="105" height="43" fill="#947252" stroke="#e1d0a5" strokeWidth="2" />
      <rect x="879" y="277" width="70" height="16" rx="3" fill="#18312d" stroke={accent} strokeWidth="1.3" />
      <text x="914" y="289" textAnchor="middle" style={{ fontFamily: "Arial, sans-serif", fontSize: "8px", fontWeight: 800 }}>SUPPORTERS' CLUB</text>
    </g>}
  </g>;
}

export function StadiumSignageOverlay({ club, draft, primary, accent }: SignageProps) {
  const sponsor = club.sponsor?.trim() || `${club.city} businesses`;
  const sides: Array<{ side: StandSide; x: number; y: number; width: number; short: string }> = [
    { side: "north", x: 500, y: 273, width: 194, short: getStadiumStandTitle(club, draft, "north") },
    { side: "east", x: 714, y: 333, width: 126, short: getStadiumStandTitle(club, draft, "east") },
    { side: "south", x: 500, y: 414, width: 190, short: getStadiumStandTitle(club, draft, "south") },
    { side: "west", x: 286, y: 333, width: 126, short: getStadiumStandTitle(club, draft, "west") },
  ];
  const boards = [
    { x: 425, y: 282, angle: -24, title: sponsor },
    { x: 575, y: 282, angle: 24, title: `${club.city} partners` },
    { x: 575, y: 355, angle: -28, title: "Matchday · hospitality" },
    { x: 425, y: 355, angle: 28, title: "The Club · built together" },
  ];
  const mainStand = getMainStadiumStand(draft.standTiers, draft.tiers);
  const crestPosition = { north: [510, 175, 0], east: [785, 340, 28], south: [516, 506, -28], west: [204, 340, -28] }[mainStand];
  return <g className="stadium-signage-overlay" aria-label="Pitch-side advertising and named stands">
    <path d="M500 242 663 315 500 404 337 315Z" fill="none" stroke="#17211d" strokeWidth="12" strokeLinejoin="round" />
    <path d="M500 242 663 315 500 404 337 315Z" fill="none" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
    {boards.map((board, index) => <g key={`ad-panel-${index}`} transform={`translate(${board.x} ${board.y}) rotate(${board.angle})`}>
      <rect x="-49" y="-7" width="98" height="14" rx="3" fill={index % 2 ? primary : "#f0d278"} stroke="#13211f" strokeWidth="1.5" />
      <text x="0" y="3.2" textAnchor="middle" style={{ fontFamily: "Arial, sans-serif", fontSize: "7px", fontWeight: 900, letterSpacing: ".045em", fill: index % 2 ? "#fff6df" : "#15211d", stroke: "none" }}>{board.title.toUpperCase().slice(0, 27)}</text>
    </g>)}
    {sides.map(({ side, x, y, width, short }) => {
      const isEnd = side === "east" || side === "west";
      const display = isEnd && short.length > 16 ? short.replace(/\s+Stand$/i, "") : short;
      return <g key={`stand-sign-${side}`} aria-label={`${side} stand: ${short}`}>
        <rect x={x - width / 2} y={y - 11} width={width} height="22" rx="4" fill="#102129" stroke={accent} strokeWidth="1.8" />
        <path d={`M${x - width / 2 + 6} ${y - 7}h${width - 12}`} stroke={primary} strokeWidth="2" opacity=".85" />
        <text x={x} y={y + 4} textAnchor="middle" style={{ fontFamily: "Arial, sans-serif", fontSize: isEnd ? "8px" : "9px", fontWeight: 900, letterSpacing: ".03em", fill: "#fff6dd", stroke: "#102129", strokeWidth: ".7px" }}>{display.toUpperCase().slice(0, isEnd ? 22 : 29)}</text>
      </g>;
    })}
    <g transform={`translate(${crestPosition[0]} ${crestPosition[1]}) rotate(${crestPosition[2]})`} aria-label={`${club.name} main stand badge`}>
      <svg width="22" height="23.375" viewBox="0 0 128 136"><ClubCrestArt club={club} /></svg>
    </g>
    <g transform="translate(25 551)">
      {["north", "east", "south", "west"].map((side, index) => {
        const name = getStadiumStandTitle(club, draft, side as StandSide);
        const x = index * 239;
        return <g key={`stand-key-${side}`}>
          <rect x={x} y="0" width="229" height="24" rx="4" fill="#122129" fillOpacity=".94" stroke={index === 0 ? accent : "#d5d0bb"} strokeOpacity=".86" strokeWidth="1.2" />
          <rect x={x + 6} y="6" width="4" height="12" rx="2" fill={index % 2 ? primary : accent} />
          <text x={x + 16} y="15.5" style={{ fontFamily: "Arial, sans-serif", fontSize: "8.5px", fontWeight: 800, letterSpacing: ".02em", fill: "#fff8e7", stroke: "none" }}>{`${side.toUpperCase()} · ${name}`.slice(0, 37)}</text>
        </g>;
      })}
    </g>
    <g transform="translate(422 451)">
      <rect x="0" y="-12" width="156" height="24" rx="5" fill="#11232a" stroke={accent} strokeWidth="1.4" opacity=".98" />
      <rect x="5" y="-7" width="4" height="14" rx="2" fill={primary} />
      <text x="80" y="-1" textAnchor="middle" style={{ fontFamily: "Arial, sans-serif", fontSize: "8px", fontWeight: 900, letterSpacing: ".035em", fill: "#fff7e2", stroke: "none" }}>{club.stadium.name.toUpperCase().slice(0, 28)}</text>
      <text x="80" y="8" textAnchor="middle" style={{ fontFamily: "Arial, sans-serif", fontSize: "5.5px", fontWeight: 700, letterSpacing: ".08em", fill: accent, stroke: "none" }}>{sponsor.toUpperCase().slice(0, 28)}</text>
    </g>
  </g>;
}
