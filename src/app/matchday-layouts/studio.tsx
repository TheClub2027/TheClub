"use client";

import { useEffect, useState } from "react";
import { Activity, ChevronLeft, Pause, Play, Radio, RotateCcw, Settings2, Trophy } from "lucide-react";

const panels = ["Match Stats", "Live Scores", "League Table", "Player Ratings", "Tactics", "Analysis", "Commentary"] as const;
type Panel = typeof panels[number];
const presets = [
  { name: "Broadcast Centre", description: "A central stadium view with match statistics, league position and a rolling results strip.", slots: ["Match Stats", "League Table", "Commentary", "Live Scores"] },
  { name: "Final Score", description: "A large match picture with a dedicated live results column and commentary underneath.", slots: ["Player Ratings", "Live Scores", "Commentary", "League Table"] },
  { name: "Studio Desk", description: "An analyst-led split screen with expected goals and player ratings beside the match.", slots: ["Analysis", "Player Ratings", "Commentary", "Live Scores"] },
  { name: "Tactical Hub", description: "Team shape and tactical analysis take priority alongside the stadium.", slots: ["Tactics", "Analysis", "Commentary", "Match Stats"] },
  { name: "Matchday Wire", description: "An immersive stadium with a full-width commentary and results desk below.", slots: ["Match Stats", "Player Ratings", "Commentary", "Live Scores"] },
] as const;
type Slots = [Panel, Panel, Panel, Panel];
const slotNames = ["Left Panel", "Right Panel", "Below Match", "Bottom Strip"];

const scores = [["Northbridge Vale", "2–1", "Harbour Athletic", "67′"], ["Eastford Rovers", "0–0", "Westmere Town", "64′"], ["Kingswell City", "1–0", "Ashfield Albion", "69′"], ["Briarfield FC", "1–1", "Stoneport United", "62′"]];
const table = [["Northbridge Vale", 8, 19], ["Kingswell City", 8, 17], ["Eastford Rovers", 8, 15], ["Harbour Athletic", 8, 13], ["Westmere Town", 8, 12]];
const stats = [["Possession", "56%", "44%", 56], ["Shots", "12", "8", 60], ["On Target", "6", "3", 67], ["Corners", "5", "3", 63], ["Fouls", "8", "11", 42]] as const;

function Shape() {
  const points = [[50,89],[16,69],[39,73],[61,73],[84,69],[24,47],[50,53],[76,47],[19,23],[50,16],[81,23]];
  return <svg viewBox="0 0 100 110" className="studio-shape" aria-label="4-3-3 formation"><rect x="3" y="3" width="94" height="104" rx="3" fill="#176548" stroke="#a6d2b6"/><path d="M3 55H97 M27 3v18h46V3 M27 107V89h46v18" fill="none" stroke="#a6d2b6"/><circle cx="50" cy="55" r="12" fill="none" stroke="#a6d2b6"/>{points.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="4.5" fill="#f4c857" stroke="#17251d"/><text x={x} y={y+1.5} textAnchor="middle" fontSize="4.5" fill="#17251d">{i+1}</text></g>)}</svg>;
}

function PanelContent({ panel }: { panel: Panel }) {
  return <section className="studio-panel"><h3>{panel}</h3>
    {panel === "Match Stats" && <div className="studio-stats">{stats.map(([label,a,b,percent])=><div key={label}><div><b>{a}</b><span>{label}</span><b>{b}</b></div><i><em style={{width: percent+"%"}} /></i></div>)}</div>}
    {panel === "Live Scores" && <div className="studio-score-list">{scores.map(([a,s,b,m])=><div key={a}><span>{a}</span><b>{s}</b><span>{b}</span><small>{m}</small></div>)}</div>}
    {panel === "League Table" && <table className="studio-table"><thead><tr><th>Pos</th><th>Club</th><th>P</th><th>Pts</th></tr></thead><tbody>{table.map(([name,played,points],i)=><tr key={name}><td>{i+1}</td><td>{name}</td><td>{played}</td><td>{points}</td></tr>)}</tbody></table>}
    {panel === "Player Ratings" && <div className="studio-ratings">{[["9","L. Harrison","7.8"],["8","M. Carter","7.4"],["4","D. Price","7.1"],["1","O. Reeves","6.9"]].map(([n,name,r])=><div key={n}><small>{n}</small><span>{name}</span><b>{r}</b></div>)}</div>}
    {panel === "Tactics" && <div className="studio-tactics"><Shape/><div><b>4-3-3</b><p>Balanced</p><small>Press 55 · Line 50</small></div></div>}
    {panel === "Analysis" && <div className="studio-analysis"><svg viewBox="0 0 200 100" aria-label="Illustrative expected goals trend"><path d="M10 12V88H190 M10 48H190" fill="none" stroke="#395266"/><path d="M10 84L35 78 55 79 72 61 96 60 112 45 139 42 156 24 188 18" fill="none" stroke="#e9c058" strokeWidth="3"/><path d="M10 84L40 80 70 77 93 70 119 71 141 60 163 61 188 53" fill="none" stroke="#57bcb6" strokeWidth="3"/></svg><p>xG trend · 1.42 – 0.76</p><small>Home side creating more chances</small></div>}
    {panel === "Commentary" && <div className="studio-commentary">{[["67′","Harrison finds space on the right and crosses into the box."],["64′","Carter wins the ball back in midfield."],["61′","Reeves gathers the low shot comfortably."]].map(([m,t])=><div key={m}><b>{m}</b><span>{t}</span></div>)}</div>}
  </section>;
}

export default function LayoutStudio() {
  const [selected,setSelected] = useState(0);
  const [slots,setSlots] = useState<Slots>([...presets[0].slots]);
  const [custom,setCustom] = useState(false);
  const [playing,setPlaying] = useState(false);
  const [minute,setMinute] = useState(67);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setMinute(value => Math.min(90, value + 1)), 1500);
    return () => window.clearInterval(timer);
  }, [playing]);
  useEffect(() => { if (minute >= 90) setPlaying(false); }, [minute]);
  function choose(index: number) { setSelected(index); setSlots([...presets[index].slots]); }
  function changeSlot(index: number, value: Panel) {
    const next = [...slots] as Slots;
    const existing = next.indexOf(value);
    if (existing !== -1) next[existing] = next[index];
    next[index] = value; setSlots(next);
  }
  return <main className="studio-page">
    <div className="studio-top"><a href="/"><ChevronLeft size={16}/> Back to Game</a><span><Radio size={16}/> The Club · Design Studio</span></div>
    <header className="studio-heading"><p>Match Live</p><h1>Choose Your Broadcast Layout</h1><div>Five layouts using the same example match. Select a design and move panels to see how it works.</div></header>
    <div className="studio-presets" role="group" aria-label="Layout examples">{presets.map((p,i)=><button key={p.name} type="button" aria-pressed={selected === i} onClick={()=>choose(i)}><span className={`studio-mini mini-${i}`}><i/><i/><i/><i/></span><b>{i+1}. {p.name}</b></button>)}</div>
    <div className="studio-preview-heading"><div><h2>{presets[selected].name}</h2><p>{presets[selected].description}</p></div><button type="button" onClick={()=>setCustom(!custom)} aria-expanded={custom}><Settings2 size={16}/> Customize Panels</button></div>
    {custom && <div className="studio-custom">{slotNames.map((name,i)=><label key={name}>{name}<select value={slots[i]} onChange={e=>changeSlot(i,e.target.value as Panel)}>{panels.map(p=><option key={p}>{p}</option>)}</select></label>)}<button type="button" onClick={()=>choose(selected)}><RotateCcw size={15}/> Reset</button></div>}
    <div className={`studio-board studio-layout-${selected}`} style={{ "--studio-scene": `url("/scenes/${["match-broadcast-modern-v2.webp", "match-stand-camera-grand-v1.webp", "match-stand-camera-civic-v1.webp", "match-stand-camera-local-v1.webp", "match-broadcast-terrace-v2.webp"][selected]}")` } as React.CSSProperties}>
      <div className="studio-scoreboard"><span><Trophy size={17}/> Matchday 8</span><strong>Northbridge Vale</strong><b>2 – 1</b><strong>Harbour Athletic</strong><span>{minute}′ · {minute === 90 ? "FT" : "LIVE"}</span></div>
      <div className="studio-match"><div className="studio-stadium"><div><b>Northbridge Ground</b><span>Home Ground · 12,400</span></div></div><div className="studio-playbar"><button type="button" onClick={() => { if (minute === 90) setMinute(67); setPlaying(value => !value); }}>{playing ? <Pause size={15}/> : <Play size={15}/>} {playing ? "Pause" : minute === 90 ? "Replay Preview" : "Run Preview"}</button><span className="studio-timeline"><i style={{ width: `${minute / 90 * 100}%` }}/></span><span>Second Half · {minute}′</span></div></div>
      {slots.map((p,i)=><div key={i} className={`studio-slot studio-slot-${i}`}><PanelContent panel={p}/></div>)}
    </div>
    <footer className="studio-foot"><Activity size={15}/> Design previews use example match data. Choose a layout above to compare the screens.</footer>
  </main>;
}

