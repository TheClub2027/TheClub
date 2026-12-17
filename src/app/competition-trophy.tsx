/** Original trophy illustrations, with a stable silhouette for each competition. */
export function CompetitionTrophy({ name }: { name: string }) {
  const variant = [...name].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 0) % 4;
  const id = "trophy-" + [...name].map(c => c.charCodeAt(0).toString(16)).join("-");
  return <svg className="competition-trophy" viewBox="0 0 72 88" role="img" aria-label={name + " trophy"}>
    <defs><linearGradient id={id}><stop stopColor="#946020"/><stop offset=".3" stopColor="#ffe6a0"/><stop offset=".56" stopColor="#c79235"/><stop offset=".8" stopColor="#fff0b9"/><stop offset="1" stopColor="#916021"/></linearGradient></defs>
    <g fill={`url(#${id})`} stroke="#8b6329" strokeWidth="1.5">
      <path d={["M15 14 H57 L51 43 Q47 55 36 56 Q25 55 21 43Z","M19 10 H53 L49 41 Q44 56 36 57 Q28 56 23 41Z","M13 18 Q36 8 59 18 L51 43 Q43 55 36 56 Q29 55 21 43Z","M18 14 L54 14 L49 45 Q42 56 36 56 Q30 56 23 45Z"][variant]}/>
      <path d="M30 52 H42 L40 66 L48 71 H24 L32 66Z"/>
      <path d="M18 70 H54 L58 80 H14Z" fill="#344558" stroke="#b99042"/>
    </g>
    <path d="M16 19 C1 14 4 40 23 43 M56 19 C71 14 68 40 49 43" fill="none" stroke="#e2b658" strokeWidth="4"/>
    <path d="M27 20 Q28 36 33 43" fill="none" stroke="#fff0bd" strokeWidth="2" opacity=".8"/>
    <path d="M25 75 H47" stroke="#e2b658" strokeWidth="2"/>
  </svg>;
}
