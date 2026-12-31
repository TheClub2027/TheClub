"use client";
import { useId, type ReactNode } from "react";
import type { ClubBadge } from "@/lib/game";
import { badgeNameLines, badgeTextWidth, clubHeraldryStyle } from "@/lib/club-heraldry";

const outlines: Record<ClubBadge["shape"], string> = {
  shield: "M12 8h104v53q0 43-52 66Q12 104 12 61z",
  heater: "M11 8q26 8 53 2 27 6 53-2l-5 52q-6 42-48 70Q22 102 16 60z",
  crest: "M12 19 27 8l17 5L64 3l20 10 17-5 15 11-5 52q-4 34-47 61-43-27-47-61z",
  diamond: "M64 3 119 41 105 101 64 130 23 101 9 41z",
  hexagon: "M64 4 113 31v65l-49 36-49-36V31z",
  oval: "M64 4c35 0 55 24 55 62s-20 66-55 66S9 104 9 66 29 4 64 4z",
  roundel: "M64 9a59 59 0 1 1 0 118 59 59 0 1 1 0-118z",
  arch: "M15 128V57a49 49 0 0 1 98 0v71z",
  banner: "M15 7h98v82l-11 8-13-5-12 7-13-6-13 6-13-7-12 5-11-8z",
  lozenge: "M64 4 112 39 101 101 64 132 27 101 16 39z",
};

function Field({ field, color }: { field: ClubBadge["field"]; color: string }) {
  const paths: Record<NonNullable<ClubBadge["field"]>, string> = {
    vertical: "M0 0h25v136H0zm51 0h26v136H51zm52 0h25v136h-25z",
    horizontal: "M0 0h128v27H0zm0 55h128v27H0zm0 109h128v27H0z",
    diagonal: "M-20 89 83-14l24 24L4 113zm41 41L124 27l24 24L45 154z",
    sash: "M-8 105 83 14l25 25-91 91z",
    quartered: "M0 0h64v68H0zm64 68h64v68H64z",
    chevron: "M-6 24 64 61l70-37v22L64 83-6 46zm0 48 70 37 70-37v22l-70 37-70-37z",
    hoops: "M0 17h128v13H0zm0 28h128v13H0zm0 28h128v13H0zm0 28h128v13H0z",
    saltire: "m-8 17 18-19 126 121-18 19zm126-19 18 19L10 138-8 119z",
  };
  return <path d={paths[field ?? "vertical"]} fill={color}/>;
}

function badgeLetteringColor(color: string) {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return "#fff5dc";
  const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  return (r * 0.2126 + g * 0.7152 + b * 0.0722) > 150 ? "#17201b" : "#fff5dc";
}

/** The emblem is supplied by the shared club symbol library. */
export function ClubHeraldry({ name, identity, badge, emblem, showYear = true }: {
  name: string; identity: string; badge: ClubBadge; emblem: ReactNode; showYear?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { layout, border, serif } = clubHeraldryStyle(identity);
  const [primary, secondary] = badge.colors;
  const trim = badge.accent ?? "#d9b86c";
  const lettering = badgeLetteringColor(primary);
  const label = name.toLocaleUpperCase("en");
  const font = serif ? "Georgia, serif" : "Arial, sans-serif";
  const outline = outlines[badge.shape];
  const round = badge.shape === "roundel" || badge.shape === "oval";
  const pointed = badge.shape === "diamond" || badge.shape === "lozenge";
  // The plaque sits in the safe upper interior of every silhouette. Bound both
  // dimensions, including unusually long names and non-Latin lettering.
  const plaqueWidth = pointed ? 58 : round ? 66 : 76;
  const lines = badgeNameLines(label, (plaqueWidth - 6) / 7.5);
  const plaqueSize = Math.min(9.5, (plaqueWidth - 6) / Math.max(1, ...lines.map(badgeTextWidth)),
    21 / Math.max(1, lines.length) / 1.12);
  const lineHeight = plaqueSize * 1.12;
  const plaqueTop = 31;
  const plaqueHeight = Math.max(15, lines.length * lineHeight + 5);
  const plaqueLeft = 64 - (plaqueWidth + 5) / 2;
  const rx = badge.shape === "oval" ? 45 : 57;
  const ry = badge.shape === "oval" ? 61 : 57;
  const art = (x: number, y: number, scale: number) =>
    <g transform={`translate(${x} ${y}) scale(${scale}) translate(-64 -55)`}>{emblem}</g>;
  return <svg xmlns="http://www.w3.org/2000/svg" width="128" height="136" viewBox="0 0 128 136" role="img" aria-label={`${name} club badge`}>
    <defs>
      <clipPath id={`badge-${id}-field`}><path d={outline}/></clipPath>
      <linearGradient id={`badge-${id}-edge`} x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#fff1ca"/><stop offset=".43" stopColor={trim}/><stop offset="1" stopColor="#7f7257"/>
      </linearGradient>

      <clipPath id={`badge-${id}-round`}><ellipse cx="64" cy="68" rx={rx-16} ry={ry-18}/></clipPath>
    </defs>
    <path d={outline} fill="#17201b" stroke="#101713" strokeWidth="6" strokeLinejoin="round"/>
    <path d={outline} fill={primary} stroke={trim} strokeWidth="3" strokeLinejoin="round"/>
    <g clipPath={`url(#badge-${id}-field)`}>
      <Field field={badge.field} color={secondary}/>
      {round ? <>
        <ellipse cx="64" cy="68" rx={rx-3} ry={ry-3} fill={primary} stroke={secondary} strokeWidth="2"/>
        <ellipse cx="64" cy="68" rx={rx-14} ry={ry-16} fill={primary} stroke={trim} strokeWidth="1.5"/>
        {/* Keep the selected field visible inside the roundel. The outer ring
            alone otherwise hides the pattern used to distinguish club badges. */}
        <g clipPath={`url(#badge-${id}-round)`} opacity=".65"><Field field={badge.field} color={secondary}/></g>
        <ellipse cx="64" cy="68" rx={rx-16} ry={ry-18} fill="none" stroke={trim} strokeWidth="1"/>
      </> : <>
        <path d={outline} transform="translate(6 6) scale(.906)" fill="none" stroke={trim} strokeWidth="1.6"/>
        {border === 1 && <path d={outline} transform="translate(9 10) scale(.86)" fill="none" stroke={trim} strokeWidth="1" strokeDasharray="2 3"/>}
        {border === 2 && <path d={outline} transform="translate(12 13) scale(.82)" fill="none" stroke={trim} strokeWidth="1.4"/>}
      </>}
      {layout === 1 && <g fill="none" stroke={trim} strokeWidth="1.3" opacity=".85"><path d="M20 61q-3 25 25 43M108 61q3 25-25 43"/>{[0,1,2,3].map(i => <path key={i} d={`M${23+i*i*1.2} ${68+i*8}q-7-1-7-7q7 1 7 7 M${105-i*i*1.2} ${68+i*8}q7-1 7-7q-7 1-7 7`}/>)}</g>}
      {layout === 2 && <g fill="none" stroke={trim} strokeWidth="1.1" opacity=".85"><path d="M22 61l9 8-7 7 12 9m70-24-9 8 7 7-12 9M40 101l24 9 24-9"/></g>}
      {layout === 3 && <g fill={trim} opacity=".9">{[0,1,2,3,4].map(i => <g key={i}><circle cx={22+i*2.2} cy={61+i*8} r="1.5"/><circle cx={106-i*2.2} cy={61+i*8} r="1.5"/></g>)}</g>}
      {layout === 4 && <g fill="none" stroke={trim} strokeWidth="1.5"><path d="M21 58l10 6v24l-7-4m83-26-10 6v24l7-4M42 102l22 8 22-8"/></g>}
      {layout === 5 && <g stroke={trim} strokeWidth="1.2" fill="none"><path d="M21 61h10m-9 6h9m-7 6h7m76-12H97m9 6h-9m7 6h-7M43 102h42"/></g>}
      {/* Distinct compositions retain the club's field and silhouette. */}
      {!round && layout === 0 && <ellipse cx="64" cy="77" rx="27" ry="25" fill={primary} stroke={trim} strokeWidth="1.4"/>}
      {!round && layout === 1 && <>
        <path d="M30 36 64 27l34 9-5 35-29 15-29-15z" fill={primary} stroke={trim} strokeWidth="1.2"/>
        <path d="M36 39 64 32l28 7" fill="none" stroke={trim} strokeWidth="1"/>
      </>}
      {!round && layout === 2 && <>
        <path d="M26 55 91 30l10 15-66 29z" fill={primary} stroke={trim} strokeWidth="1.4"/>
        <path d="m32 56 57-22m-52 35 58-25" fill="none" stroke={trim} strokeWidth=".9"/>
      </>}
      {!round && layout === 3 && <>
        <path d="M23 61h82v25H23z" fill={primary} stroke={trim} strokeWidth="1.4"/>
        <path d="M28 65h72m-72 17h72" stroke={trim} strokeWidth=".8"/>
      </>}
      {!round && layout === 4 && <>
        <path d="M39 35 64 30l25 5-3 29-22 18-22-18z" fill={primary} stroke={trim} strokeWidth="1.2"/>
        <path d="m46 39 18-4 18 4" stroke={trim} fill="none" strokeWidth="1"/>
      </>}
      {!round && layout === 5 && <>
        <path d="M28 47q36-19 72 0l-6 24-30 12-30-12z" fill={primary} stroke={trim} strokeWidth="1.4"/>
        <path d="M36 70 64 78l28-8" fill="none" stroke={trim} strokeWidth="1"/>
      </>}
      {art(64, 80, .48)}
      <>
        <rect x={plaqueLeft} y={plaqueTop} width={plaqueWidth + 5} height={plaqueHeight} rx="2"
          fill={primary} stroke={trim} strokeWidth="1.4"/>
        {lines.map((line, index) => {
          return <text key={index} x="64" y={plaqueTop + (plaqueHeight - lines.length * lineHeight) / 2 + plaqueSize * .85 + index * lineHeight}
            fill={lettering} textAnchor="middle" fontFamily={font} fontWeight="700" fontSize={plaqueSize}
            textLength={Math.min(plaqueWidth - 5, Math.max(1, badgeTextWidth(line) * plaqueSize))} lengthAdjust="spacingAndGlyphs">{line}</text>;
        })}
      </>
      {showYear && <text x="64" y={pointed || badge.shape === 'hexagon' ? 112 : 113} textAnchor="middle" fill={lettering} fontFamily={font} fontWeight="700" fontSize="7">{badge.foundingYear}</text>}
    </g>
    <path d={outline} fill="none" stroke={`url(#badge-${id}-edge)`} strokeWidth="2.6" strokeLinejoin="round"/>
    <path d={outline} transform="translate(3 3) scale(.953)" fill="none" stroke="#fff3d3" strokeOpacity=".55" strokeWidth=".9"/>
  </svg>;
}
