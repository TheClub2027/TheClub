"use client";
import { useRef, useState, type PointerEvent } from "react";
import { getFormationSlots, getPlayerDetailedPositions, normalizeTacticalPhasePlan, tacticalPhasePlanForStyle, type Career, type Player, type TacticalPhasePlan } from "@/lib/game";
import { adjustTacticalPhase } from "@/lib/tactical-adjustment";
import { PHASES, PHASE_ROLES, PHASE_INSTRUCTIONS, phaseRole, pitchRoleAt, defaultPhaseRole, rolePitchPoint, type PitchPhase, type PhaseRoleId, type PhaseInstruction } from "@/lib/phase-tactics";
import "./phase-tactics-board.css";

type Point = { x: number; y: number };
type Props = { career: Career; setCareer: (career: Career) => void; phase?: PitchPhase; combined?: boolean; initialSelection?: { phase: PitchPhase; id: string } | null };
const phaseTitles: Record<PitchPhase, string> = { "In possession": "With the ball", "In transition": "Transition", "Out of possession": "Without the ball" };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export default function PhaseTacticsBoard({ career, setCareer, phase, combined, initialSelection }: Props) {
  const [selection, setSelection] = useState<{ phase: PitchPhase; id: string } | null>(initialSelection ?? null);
  const [movement, setMovement] = useState(true);
  const [preview, setPreview] = useState<{ phase: PitchPhase; id: string; point: Point } | null>(null);
  const drag = useRef<{ phase: PitchPhase; id: string; startX: number; startY: number; point: Point; moved: boolean } | null>(null);
  const lineup = career.lineup.map(id => career.players.find(p => p.id === id)).filter((p): p is Player => Boolean(p));
  const slots = getFormationSlots(career.formation);
  const phases = combined ? PHASES : [phase ?? PHASES[0]];
  function defaultPoint(index: number, current: PitchPhase): Point {
    const groups: number[][] = [];
    slots.forEach((slot, i) => { if (!groups.length || slots[groups[groups.length - 1][0]] !== slot) groups.push([]); groups[groups.length - 1].push(i); });
    const row = groups.findIndex(g => g.includes(index));
    const group = groups[row] ?? [index];
    const rows = groups.length === 5 ? [635, 530, 330, 220, 130] : groups.length === 3 ? [635, 350, 130] : [635, 530, 330, 130];
    const y = rows[row] ?? 310;
    const shift = current === "Out of possession" && row > 0 ? 18 : current === "In transition" && row > 1 ? -12 : 0;
    const spread = current === "Out of possession" ? 250 : current === "In transition" ? 320 : 330;
    return { x: 220 + (group.indexOf(index) - (group.length - 1) / 2) * spread / Math.max(1, group.length), y: y + shift };
  }
  function pointFor(p: Player, index: number, current: PitchPhase): Point {
    return career.playerPositions?.[current + "|" + p.id] ?? defaultPoint(index, current);
  }
  function planFor(p: Player, index: number, current: PitchPhase) {
    const point = pointFor(p, index, current);
    return career.phasePlayerPlans?.[current + "|" + p.id] ?? {
      role: defaultPhaseRole(slots[index] ?? p.position, point.x, point.y),
      instruction: "Balanced" as PhaseInstruction, familiarity: p.roleFamiliarity ?? 55
    };
  }
  function savePlan(current: PitchPhase, id: string, patch: { role?: PhaseRoleId; instruction?: PhaseInstruction; additionalInstructions?: PhaseInstruction[] }, point?: Point) {
    const index = lineup.findIndex(p => p.id === id);
    if (index < 0) return;
    const old = planFor(lineup[index], index, current);
    const role = patch.role ?? old.role;
    const instructions = [old.instruction, ...(old.additionalInstructions ?? [])].filter(i => i !== "Balanced");
    const nextInstructions = [patch.instruction ?? old.instruction, ...(patch.additionalInstructions ?? old.additionalInstructions ?? [])].filter(i => i !== "Balanced");
    const instructionChanged = JSON.stringify(instructions) !== JSON.stringify(nextInstructions);
    const key = current + "|" + id;
    const centreBackVariants = ["CB", "SCB", "CCB", "BCB"];
    if (!point && role !== old.role && !(centreBackVariants.includes(role) && centreBackVariants.includes(old.role))) point = rolePitchPoint(role, pointFor(lineup[index], index, current));
    point ??= pointFor(lineup[index], index, current);
    setCareer({ ...career, activeTacticalSystemId: null,
      phasePlayerPlans: { ...career.phasePlayerPlans, [key]: { ...old, ...patch, role,
        familiarity: role === old.role ? old.familiarity : Math.max(15, old.familiarity - 8) } },
      playerPositions: point ? { ...career.playerPositions, [key]: point } : career.playerPositions,
      tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - Number(role !== old.role || instructionChanged))
    });
  }
  function pointerPoint(event: PointerEvent<SVGSVGElement>): Point | null {
    const svg = event.currentTarget;
    const matrix = svg.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: Math.round(clamp(p.x, 32, 408)), y: Math.round(clamp(p.y, 32, 648)) };
  }
  function start(event: PointerEvent<SVGGElement>, current: PitchPhase, id: string, point: Point) {
    if (event.button !== 0) return;
    event.stopPropagation();
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    svg.setPointerCapture(event.pointerId);
    drag.current = { phase: current, id, startX: event.clientX, startY: event.clientY, point, moved: false };
  }
  function move(event: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d) return;
    const point = pointerPoint(event);
    if (!point) return;
    if (Math.hypot(event.clientX - d.startX, event.clientY - d.startY) > 5) d.moved = true;
    if (d.moved) { d.point = point; setPreview({ phase: d.phase, id: d.id, point }); }
  }
  function finish(event: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setPreview(null);
    if (d.moved) {
      const index = lineup.findIndex(p => p.id === d.id);
      const point = pointerPoint(event) ?? d.point;
      const old = planFor(lineup[index], index, d.phase);
      const zone = pitchRoleAt(point.x, point.y, slots[index] === "GK");
      const oldZone = pitchRoleAt(pointFor(lineup[index], index, d.phase).x, pointFor(lineup[index], index, d.phase).y, slots[index] === "GK");
      savePlan(d.phase, d.id, { role: zone === oldZone ? old.role : zone }, point);
    }
    setSelection({ phase: d.phase, id: d.id });
  }
  const selectedIndex = selection ? lineup.findIndex(p => p.id === selection.id) : -1;
  const selected = selectedIndex >= 0 ? lineup[selectedIndex] : null;
  const selectedPlan = selected && selection ? planFor(selected, selectedIndex, selection.phase) : null;
  const roleOptions = selectedPlan ? PHASE_ROLES.filter(r => selected && (selected.position === "GK" ? r.position === "GK" || r.position === "SGK" : r.position !== "GK" && r.position !== "SGK")).sort((a, b) => Number(b.position === phaseRole(selectedPlan.role).position) - Number(a.position === phaseRole(selectedPlan.role).position)) : [];
  const teamKeys = combined ? ["onBall", "transition", "offBall"] as const : phase === "In transition" ? ["transition"] as const : phase === "Out of possession" ? ["offBall"] as const : ["onBall"] as const;
  const teamOptions = { onBall: ["Patient build-up", "Quick combinations", "Direct play", "Play through the press", "Overload the flanks", "Switch play early"], transition: ["Counter-press", "Counter-attack", "Regroup", "Hold shape", "Release quickly", "Secure possession"], offBall: ["High press", "Mid block", "Low block", "Press on goal kicks", "Force play wide", "Protect the centre"] };
  return <section className="phase-workspace" aria-label="Phase tactics board">
    <div className="phase-intro"><div><span className="phase-kicker">TACTICAL STUDIO</span><h2>{combined ? "Combined shapes" : phaseTitles[phase ?? PHASES[0]]}</h2></div><p>Drag a player between zones or select a player to edit their role and instructions.</p></div>
    <div className="phase-visual-tools"><span><i className="phase-live-dot"/> Shape editor · attacking direction ↑</span><button type="button" aria-pressed={movement} onClick={()=>setMovement(!movement)}>Movement vectors {movement ? "on" : "off"}</button></div>
    <div className="phase-team-controls">{teamKeys.map(key => <label className="phase-team-control" key={key}>{key === "onBall" ? "Build-up" : key === "transition" ? "Possession change" : "Defensive approach"}<select value={(career.tacticalPhasePlan ?? tacticalPhasePlanForStyle(career.style))[key]} onChange={e => { setCareer(adjustTacticalPhase(career, normalizeTacticalPhasePlan(career.tacticalPhasePlan ?? tacticalPhasePlanForStyle(career.style)), key, e.target.value as TacticalPhasePlan[typeof key])); }}>{teamOptions[key].map(option => <option key={option}>{option}</option>)}</select></label>)}</div>
    {selected && selectedPlan && selection && phases.includes(selection.phase) && <div className="phase-editor">
      <div><span className="phase-kicker">{phaseTitles[selection.phase]} · PLAYER INSTRUCTIONS</span><h3>{selected.name}</h3><small>Role familiarity {Math.round(selectedPlan.familiarity)}% · Position fit {getPlayerDetailedPositions(selected).find(p => p.position === phaseRole(selectedPlan.role).position)?.proficiency ?? 18}%</small></div>
      <label>Position / role<select value={selectedPlan.role} onChange={e => savePlan(selection.phase, selected.id, { role: e.target.value as PhaseRoleId })}>
        {roleOptions.map(r => <option key={r.id} value={r.id}>{r.id} · {r.name}</option>)}
      </select></label>
      <fieldset className="phase-instructions"><legend>Individual instructions · up to 3</legend>{PHASE_INSTRUCTIONS.filter(i => i !== "Balanced").map(i => {
        const current = [selectedPlan.instruction, ...(selectedPlan.additionalInstructions ?? [])].filter(x => x !== "Balanced");
        const checked = current.includes(i);
        return <label key={i}><input type="checkbox" checked={checked} disabled={!checked && current.length >= 3} onChange={() => {
          const next = checked ? current.filter(x => x !== i) : [...current, i];
          savePlan(selection.phase, selected.id, { instruction: next[0] ?? "Balanced", additionalInstructions: next.slice(1) });
        }} />{i}</label>;
      })}</fieldset>
      <p>{phaseRole(selectedPlan.role).description}</p>
      <button type="button" onClick={() => setSelection(null)}>Close</button>
    </div>}
    <div className={"phase-boards" + (combined ? " phase-boards-combined" : " phase-boards-single")}>
      {phases.map(current => <article className="phase-board" key={current}>
        <header><strong>{phaseTitles[current]}</strong><span>{career.formation}</span></header>
        <svg viewBox="0 0 440 680" className="phase-pitch" aria-label={phaseTitles[current] + " tactical pitch"}
          onPointerMove={move} onPointerUp={finish} onPointerCancel={() => { drag.current = null; setPreview(null); }}>
          <defs><marker id={"move-arrow-"+current.replaceAll(" ","-")} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#a5edba"/></marker></defs>
          <rect x="8" y="8" width="424" height="664" rx="8" fill="#174b3b" />
          {Array.from({ length: 8 }, (_, i) => <rect key={i} x="9" y={9 + i * 83} width="422" height="83" fill={i % 2 ? "#205940" : "#194e3b"} />)}
          <g fill="none" stroke="#b2d9bd" strokeWidth="2" opacity=".72">
            <rect x="16" y="16" width="408" height="648" rx="2" /><path d="M16 340H424 M130 16V120H310V16 M170 16V52H270V16 M130 664V560H310V664 M170 664V628H270V664" />
            <circle cx="220" cy="340" r="55" /><circle cx="220" cy="340" r="2" fill="#b2d9bd" />
          </g>
          <g stroke="#94c7b1" strokeWidth="1" strokeDasharray="5 5" opacity=".35" fill="none">
            {[190, 300, 405, 515].map(y => <path key={y} d={"M16 " + y + "H424"} />)}
            <path d="M145 16V664 M295 16V664" />
          </g>
          {movement && lineup.map((p,index) => {
            const nextPhase = PHASES[(PHASES.indexOf(current)+1)%PHASES.length];
            const from = pointFor(p,index,current), to = pointFor(p,index,nextPhase);
            const dx=to.x-from.x, dy=to.y-from.y, distance=Math.hypot(dx,dy);
            if(distance<35) return null;
            const scale=Math.min(1,(distance-25)/distance);
            return <line key={"vector-"+p.id} x1={from.x} y1={from.y} x2={from.x+dx*scale} y2={from.y+dy*scale} stroke="#a5edba" strokeWidth="3" strokeDasharray="6 5" opacity=".72" markerEnd={"url(#move-arrow-"+current.replaceAll(" ","-")+")"} pointerEvents="none"/>;
          })}
          {lineup.map((p, index) => {
            const point = preview?.phase === current && preview.id === p.id ? preview.point : pointFor(p, index, current);
            const plan = planFor(p, index, current);
            const role = preview?.phase === current && preview.id === p.id ? pitchRoleAt(point.x, point.y, slots[index] === "GK") : plan.role;
            const active = selection?.phase === current && selection.id === p.id;
            return <g key={p.id} transform={`translate(${point.x} ${point.y})`} className={"phase-token" + (active ? " phase-token-active" : "")}
              role="button" tabIndex={0} aria-label={p.name + " " + role + ", edit role"}
              onPointerDown={e => start(e, current, p.id, point)}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelection({ phase: current, id: p.id }); } }}>
              <rect x="-42" y="-24" width="84" height="48" rx="6" fill={active ? "#23574a" : "#102b29"} stroke={active ? "#83f2d0" : "#80b7a1"} strokeWidth={active ? 3 : 1.5} />
              <text y="-5" textAnchor="middle" fill="#9ef3cf" fontSize="15" fontWeight="700">{role}</text>
              <text y="15" textAnchor="middle" fill="#f0f6ef" fontSize="13" fontWeight="600">{(p.name.split(" ").at(-1) ?? p.name).slice(0, 11)}</text>
            </g>;
          })}
        </svg>
      </article>)}
      {!combined && <aside className="phase-player-list"><header><strong>Player roles</strong><span>{lineup.length} selected</span></header>{lineup.map((p, index) => {
        const current = phases[0], plan = planFor(p, index, current);
        return <button key={p.id} type="button" aria-pressed={selection?.phase === current && selection.id === p.id} onClick={() => setSelection({ phase: current, id: p.id })}><span>{plan.role}</span><strong>{p.name}</strong><small>{Math.round(plan.familiarity)}%</small></button>;
      })}</aside>}
    </div>
    <p className="phase-hint">Attack direction ↑ · Dashed lines mark positional zones. Role changes need match time or tactical training to become familiar.</p>
  </section>;
}
