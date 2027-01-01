"use client";
import { useMemo } from "react";
import { getFormationSlots, getManagedFormationSlots, getMatchFormationPoints, getNextMatchAvailability, getNextMatchBench, setMatchSheetPlayer, type Career } from "@/lib/game";
import "./next-match-sheet.css";

export default function NextMatchSheet({ career, setCareer }: { career: Career; setCareer: (c: Career) => void }) {
  const available = useMemo(() => getNextMatchAvailability(career), [career]);
  const byId = new Map(available.map(item => [item.player.id, item]));
  const blocked = Boolean(career.activeMatch || career.unemployed || career.ownershipCareer);
  const slots = getFormationSlots(career.formation);
  const selectedBySlot = useMemo(() => {
    const byId = new Map(career.players.filter(p => p.clubId === career.clubId).map(p => [p.id,p]));
    const players = career.lineup.flatMap(id => byId.has(id) ? [byId.get(id)!] : []);
    return new Map([...getManagedFormationSlots(career, players)].map(([id,slot]) => [slot,id]));
  }, [career]);
  const positions = useMemo(() => getMatchFormationPoints(career.formation, true)
    .map((point, index) => ({ ...point, index }))
    .sort((a, b) => a.x - b.x || a.y - b.y), [career.formation]);
  const { ids: bench, limit } = useMemo(() => getNextMatchBench(career), [career]);
  const reserves = available.filter(({player}) => !career.lineup.includes(player.id) && !bench.includes(player.id));
  const label = (id: string) => { const p = byId.get(id)?.player; return p ? `${p.name} · ${p.position} · ${p.overall}` : "Unassigned"; };
  const selectSlot = (index: number, id: string) => {
    if (!id || blocked) return;
    const outgoing = selectedBySlot.get(index);
    const next = setMatchSheetPlayer(career,index,id);
    if (next === career) return;
    const updated = bench.includes(id) ? bench.flatMap(p => p === id ? outgoing && !next.lineup.includes(outgoing) && !byId.get(outgoing)?.reason ? [outgoing] : [] : [p]) : bench;
    setCareer({ ...next, matchBench: updated.filter(p => !next.lineup.includes(p)) });
  };
  const fitness = (id: string) => {
    const item = byId.get(id);
    if (!item) return "Unassigned";
    if (item.reason) return item.reason;
    const condition = item.player.condition ?? 100;
    return condition >= 85 ? "Match fit" : condition >= 65 ? "Half a match ready" : "Not fully fit";
  };
  return <section className="next-sheet" aria-label="Next match team sheet">
    <header><div><small>NEXT FIXTURE</small><h2>Matchday team sheet</h2></div><strong>{career.formation} · {career.lineup.length}/11</strong></header>
    <div className="next-sheet-grid">
      <div className="next-sheet-xi"><h3>Starting XI</h3><div className="next-sheet-xi-grid">
      <div className="next-sheet-row next-sheet-head"><span>Position</span><span>Player</span><span>Fitness</span></div>
      {positions.map(({ slotRole, index }) => { const slot = slots[index] ?? slotRole; const id = selectedBySlot.get(index) ?? ""; return <div className="next-sheet-row" key={index}>
        <b title={slot}>{slotRole}</b><select aria-label={`Starting ${slotRole} slot ${index+1}`} disabled={blocked} value={id} onChange={e => selectSlot(index,e.target.value)}>
          {!id && <option value="">Choose player</option>}{id && <option value={id}>{label(id)}</option>}
          {available.filter(({player,reason}) => player.id !== id && !reason).map(({player}) => <option key={player.id} value={player.id}>{label(player.id)}</option>)}
        </select><span className={byId.get(id)?.reason ? "next-sheet-alert" : ""}>{fitness(id)}</span></div>; })}
      </div></div>
      <div className="next-sheet-side"><h3>Substitutes · {bench.length}/{limit}</h3><div className="next-sheet-bench-grid">
        {bench.map(id => <div className="next-sheet-person" key={id}><span>{label(id)}<small>{fitness(id)}</small></span><button disabled={blocked} onClick={() => setCareer({...career,matchBench:bench.filter(p=>p!==id)})}>Remove</button></div>)}
        </div>{bench.length < limit && <select aria-label="Add substitute" disabled={blocked} value="" onChange={e => e.target.value && setCareer({...career,matchBench:[...bench,e.target.value]})}><option value="">Add substitute</option>{reserves.filter(p=>!p.reason).map(({player})=><option key={player.id} value={player.id}>{label(player.id)}</option>)}</select>}
        <details className="next-sheet-reserve-details"><summary>Reserves & availability · {reserves.length}</summary><div className="next-sheet-reserves">{reserves.map(({player,reason}) => <div className="next-sheet-person" key={player.id}><span>{label(player.id)}<small className={reason ? "next-sheet-alert" : ""}>{reason ?? fitness(player.id)}</small></span>{!reason && bench.length < limit && <button disabled={blocked} onClick={()=>setCareer({...career,matchBench:[...bench,player.id]})}>Bench</button>}</div>)}</div></details>
      </div>
    </div>
  </section>;
}
