"use client";

import { useId } from "react";

/** The same pitch scale is used on the preview and the full analyst desk. */
export default function MatchHeatPitch({ cells, count, label }: { cells: readonly number[]; count: number; label: string }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const peak = Math.max(1, ...cells);
  return <svg className="match-heat-pitch" viewBox="0 0 100 64" role="img" aria-label={`${label}: ${count} recorded actions, attacking right`}>
    <defs><radialGradient id={id + "heat"}><stop stopColor="#fff0a0"/><stop offset=".38" stopColor="#f6a13a" stopOpacity=".9"/><stop offset=".7" stopColor="#ef5835" stopOpacity=".65"/><stop offset="1" stopColor="#e54830" stopOpacity="0"/></radialGradient>
      <clipPath id={id + "pitch"}><rect x="2" y="2" width="96" height="60" rx="1"/></clipPath></defs>
    <rect width="100" height="64" rx="2" fill="#20573f"/>
    {Array.from({length: 8}, (_, i) => i % 2 === 0 ? <rect key={i} x={i*12.5} width="12.5" height="64" fill="#28664b"/> : null)}
    <g clipPath={`url(#${id}pitch)`}>{cells.map((value, i) => value > 0 ? <ellipse key={i} cx={(i%8+.5)*12.5} cy={(Math.floor(i/8)+.5)*64/6} rx="13" ry="11" fill={`url(#${id}heat)`} opacity={.28+.72*value/peak}/> : null)}</g>
    <g fill="none" stroke="#e4f1dc" strokeOpacity=".9" strokeWidth=".5"><rect x="2" y="2" width="96" height="60"/><path d="M50 2v60 M2 14h15v36H2 M98 14H83v36h15 M2 24h5v16H2 M98 24h-5v16h5"/><circle cx="50" cy="32" r="8"/><circle cx="50" cy="32" r=".7" fill="#e4f1dc"/></g>
  </svg>;
}
