import { useId } from "react";
import { competitionDisplayName, competitionTrophyVariant } from "@/lib/competition-names";

/** Original trophy illustrations, with a stable silhouette for each competition. */
export function CompetitionTrophy({ name }: { name: string }) {
  const { hash, silhouette: variant } = competitionTrophyVariant(name);
  const metal = ["#ffe6a0", "#dce9f4", "#e6c16c", "#d3a479"][hash % 4];
  const id = "trophy-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return <svg className="competition-trophy" viewBox="0 0 72 88" role="img" aria-label={competitionDisplayName(name) + " trophy"}>
    <defs><linearGradient id={id}><stop stopColor="#795c35"/><stop offset=".3" stopColor={metal}/><stop offset=".56" stopColor="#aa8957"/><stop offset=".8" stopColor="#fff0cf"/><stop offset="1" stopColor="#795c35"/></linearGradient></defs>
    <g fill={`url(#${id})`} stroke="#8b6329" strokeWidth="1.5">
      <path d={["M15 14 H57 L51 43 Q47 55 36 56 Q25 55 21 43Z","M17 12 Q36 18 55 12 L50 43 Q44 57 36 58 Q28 57 22 43Z","M13 18 Q36 8 59 18 L51 43 Q43 55 36 56 Q29 55 21 43Z","M18 14 L54 14 L49 45 Q42 56 36 56 Q30 56 23 45Z","M13 11 Q36 16 59 11 L57 36 Q53 51 36 61 Q19 51 15 36Z","M30 47 Q14 39 17 24 A20 20 0 1 1 55 24 Q58 39 42 47 L42 55 H30Z","M8 24 Q36 42 64 24 L55 42 Q36 58 17 42Z"][variant]}/>
      <path d="M30 52 H42 L40 66 L48 71 H24 L32 66Z"/>
      <path d="M18 70 H54 L58 80 H14Z" fill="#344558" stroke="#b99042"/>
    </g>
    {variant < 4 && <path d="M16 19 C1 14 4 40 23 43 M56 19 C71 14 68 40 49 43" fill="none" stroke="#e2b658" strokeWidth="4"/>}
    {variant === 4 && <path d="M23 23 Q36 27 49 23 L47 36 Q42 46 36 50 Q30 46 25 36Z" fill="none" stroke="#fff0bd" strokeWidth="2"/>}
    {variant === 5 && <g fill="none" stroke="#886020" strokeWidth="1.5"><ellipse cx="36" cy="24" rx="9" ry="18"/><path d="M18 24h36M22 14q14 6 28 0M22 34q14-6 28 0"/></g>}
    {variant === 6 && <path d="M10 25 Q3 13 22 15 M62 25 Q69 13 50 15" fill="none" stroke={metal} strokeWidth="3"/>}
    {variant < 4 && Array.from({length: 3 + hash % 4}, (_, index) => <path key={index} d={`M${25 + index * 11 / (3 + hash % 4)} 23 Q${27 + index * 10 / (3 + hash % 4)} 38 ${32 + index * 7 / (3 + hash % 4)} 48`} stroke="#805d2a" opacity=".42" fill="none"/>)}
    <path d="M27 20 Q28 36 33 43" fill="none" stroke="#fff0bd" strokeWidth="2" opacity=".8"/>
    <path d="M25 75 H47" stroke={metal} strokeWidth="2"/>
    <path d={`M${24 + hash % 5} 30 Q36 ${34 + hash % 7} 48 30`} stroke={metal} fill="none" strokeWidth="2"/>
  </svg>;
}
