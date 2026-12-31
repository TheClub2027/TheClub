"use client";
import { useId } from "react";

/** Stable, lightweight staff portraits with age-appropriate features and clothing. */
export default function StaffPortraitArt({id, name, age, size, className = ""}: {id:string; name:string; age?:number; size:"tiny"|"small"|"large"; className?:string}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g,"");
  let seed = 2166136261;
  for (const c of id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
  const years = age ?? 35 + seed % 31;
  const skin = ["#e0ac87","#b87955","#89563d","#70442f","#c58b64","#efc4a1"][seed % 6];
  const hair = years >= 60 ? ["#c4c1b5","#85847c","#ded8ca"][seed % 3] : years >= 48
    ? ["#524039","#777269","#38312d","#a5a195"][seed % 4] : ["#382921","#292626","#584436","#756047"][seed % 4];
  const width = 16 + seed % 5;
  const bald = years > 45 && seed % 4 === 0;
  const glasses = seed % 4 === 0 || (years > 55 && seed % 3 === 0);
  const beard = seed % 5 === 0;
  const longHair = !bald && seed % 7 === 0;
  const jacket = ["#263e4c","#394333","#34394b","#24463e","#49383a"][seed % 5];
  const face = `M${36-width} 30 Q${36-width} 13 36 13 Q${36+width} 13 ${36+width} 30 L${34+width} 46 Q49 59 36 62 Q23 59 ${38-width} 46Z`;
  return <span className={`player-portrait portrait-${size} staff-portrait-art ${className}`} role="img" aria-label={name + " staff portrait"} title={name}>
    <svg viewBox="0 0 72 88" aria-hidden="true">
      <defs>
        <linearGradient id={uid+"b"} x2="1" y2="1"><stop stopColor="#526b60"/><stop offset="1" stopColor="#182923"/></linearGradient>
        <linearGradient id={uid+"s"} x2="1" y2=".7"><stop stopColor="#edc4a4"/><stop offset=".22" stopColor={skin}/><stop offset=".7" stopColor={skin}/><stop offset="1" stopColor="#795044"/></linearGradient>
        <linearGradient id={uid+"j"} x2="1" y2="1"><stop stopColor={jacket}/><stop offset="1" stopColor="#172229"/></linearGradient>
      </defs>
      <rect width="72" height="88" fill={`url(#${uid}b)`}/>
      {longHair && <path d="M15 31Q15 9 36 9t21 22l4 34-15 5H24l-14-5Z" fill={hair}/>}
      <path d="M2 88q2-18 23-25l11 7 11-7q22 6 23 25" fill={`url(#${uid}j)`}/>
      <path d="M28 52h16v15l-8 8-8-8z" fill={skin}/>
      <path d="m25 63 11 8 11-8-4 25H29z" fill="#c1c9be"/>
      <path d="m25 63-8 7 9 6-3 5 10 7m14-25 8 7-9 6 3 5-10 7" fill="none" stroke="#829488" strokeWidth="1.4"/>
      {seed % 2 === 0 && <path d="m35 72 3 0 2 4-2 12h-4l-1-12z" fill="#516d61"/>}
      <ellipse cx={36-width} cy="38" rx="3.5" ry="6" fill={skin}/><ellipse cx={36+width} cy="38" rx="3.5" ry="6" fill={skin}/>
      <path d={face} fill={`url(#${uid}s)`}/>
      <path d={bald ? `M${36-width} 35q-3-20 14-22q-11 7-11 24z M${36+width} 35q3-20-14-22q11 7 11 24z` :
        seed % 3 === 0 ? `M${36-width} 33Q11 14 30 10Q48 5 56 22l-2 11-4-11q-13 3-22-2-6 6-9 13z` :
        `M${36-width} 34Q13 15 30 11Q48 5 56 21l-2 13-4-11q-9 0-17-6-8 9-14 11z`} fill={hair}/>
      <g fill="none" stroke="#604437" strokeLinecap="round">
        <path d="M23 33q5-3 10 0m6 0q5-3 10 0" strokeWidth="2"/>
        <path d="M25 38q4-2 7 0m8 0q4-2 7 0" strokeWidth="1.2"/>
        <path d="M36 36l-2 10 4 1m-9 5q7 3 14 0" strokeWidth="1.3"/>
        {years >= 40 && <path d="M25 28q10-3 21 0m-23 14 4 2m18 0 4-2m-26 5 3 5m22-5-3 5" strokeWidth=".9" opacity=".65"/>}
        {years >= 55 && <path d="M26 25q10-3 20 0m-24 21 4 1m20 0 4-1m-23 10q8 4 18 0" strokeWidth=".8" opacity=".65"/>}
      </g>
      <g fill="#302a25"><circle cx="29" cy="38" r="1.3"/><circle cx="43" cy="38" r="1.3"/></g>
      {beard && <path d="M22 46q5 11 14 13 11-3 14-13-4 17-14 17-10-2-14-17" fill={hair} opacity=".7"/>}
      {glasses && <g stroke="#343936" fill="none" strokeWidth="1.6"><rect x="21" y="34" width="13" height="8" rx="3"/><rect x="38" y="34" width="13" height="8" rx="3"/><path d="M34 37h4"/></g>}
    </svg>
  </span>;
}
