"use client";
import { useMemo, useState } from "react";
import { Activity, ArrowDownRight, ArrowRight, Compass, Crosshair, Layers3, Radar, Shield, SlidersHorizontal, Target, Zap } from "lucide-react";
import { PHASES, type PitchPhase } from "@/lib/phase-tactics";
import { getClub, getSystemFamiliarity, getLineupPositionReport, FORMATION_OPTIONS, prepareSystemChange, getMatchPreparation, getTeamTacticalExecution, tacticalPhasePlanForStyle, getClubDNAStatus, commissionOppositionScouting, setMatchPreparation, type Career } from "@/lib/game";
import { applyCommandIdentity, commandAssessment, DRILLS, IDENTITIES, setCommandRehearsal, type CommandSection, type DrillId, type IdentityId, type TacticalCharter } from "@/lib/tactical-command";
import { saveManagerPhilosophy, type ManagerPhilosophy } from "@/lib/management-desk";
import "./tactical-command.css";

type Props = { career:Career; setCareer:(c:Career)=>void; section:CommandSection; navigate:(s:CommandSection)=>void; onRole:(id:string, phase:PitchPhase)=>void };
const nav: {id:CommandSection; label:string}[] = [
  {id:"overview",label:"Overview"},{id:"combined",label:"Combined"},{id:"on-ball",label:"With the ball"},{id:"transition",label:"Transition"},
  {id:"off-ball",label:"Without the ball"},{id:"prep",label:"Match prep"},{id:"philosophy",label:"Identity & philosophy"}
];
const tools: {id:CommandSection;label:string}[] = [{id:"opposition",label:"Opposition instructions"},{id:"set-pieces",label:"Set pieces"},{id:"partnerships",label:"Team chemistry"},{id:"scout-report",label:"Scouting report"},{id:"player-roles",label:"Player roles"},{id:"match-plans",label:"Saved plans"},{id:"analysis",label:"Match analysis"},{id:"rules",label:"Conditional instructions"},];
const descriptions:Record<IdentityId,string> = {Control:"Safer circulation · slower progression",Hunt:"More pressure · higher energy demand",Break:"Fast breaks · less territorial control",Width:"More width · space can open centrally",Compact:"Central protection · less territory",Escape:"More outlets · risk of rushed passes",Direct:"Territory gained · less control of second balls"};
export default function TacticalCommand({career,setCareer,section,navigate,onRole}:Props) {
  const [previewFormation, setPreviewFormation] = useState(career.formation);
  const preview = useMemo(() => {
    const system = prepareSystemChange(career, {...career, formation:previewFormation});
    const byId = new Map(career.players.filter(p => p.clubId === career.clubId).map(p => [p.id, p]));
    const players = system.lineup.map(id => byId.get(id) ?? null);
    const report = getLineupPositionReport(system, players, previewFormation).players;
    return { lineup: system.lineup, players, report, familiarity: getSystemFamiliarity(system).team };
  }, [career, previewFormation]);
  const prep = useMemo(()=>getMatchPreparation(career),[career]);
  const model = useMemo(()=>commandAssessment(career,prep?.fixture.id,prep?.recommendedPlan,prep?.daysUntilFixture),[career,prep]);
  const execution = useMemo(()=>getTeamTacticalExecution(career),[career]);
  const dna = useMemo(()=>getClubDNAStatus(career),[career]);
  const club = getClub(career);
  const blocked = Boolean(career.activeMatch || career.unemployed || career.ownershipCareer);
  const showPrep = section === "prep", showIdentity = section === "philosophy";
  const showShape = ["combined","on-ball","transition","off-ball"].includes(section);
  const visiblePhases: readonly PitchPhase[] = section === "on-ball" ? [PHASES[0]] : section === "transition" ? [PHASES[1]] : section === "off-ball" ? [PHASES[2]] : PHASES;
  const fixture = prep?.fixture;
  const savedPhilosophy = career.managerPhilosophy;
  const philosophy: Omit<ManagerPhilosophy,"clubId"|"manager"> = savedPhilosophy?.clubId===career.clubId && savedPhilosophy.manager===career.manager ? savedPhilosophy : {identity:career.style as ManagerPhilosophy["identity"],pathway:"Balanced pathway",recruitment:"Balanced recruitment"};
  const applyIdentity = (id:IdentityId) => { const next=applyCommandIdentity(career,id); if(next!==career) setCareer(saveManagerPhilosophy(next,{...philosophy,identity:IDENTITIES[id].style})); };
  const updatePhilosophy = (patch:Partial<typeof philosophy>) => { if(!blocked) setCareer(saveManagerPhilosophy(career,{...philosophy,...patch})); };
  const toggleDrill = (id:DrillId) => {
    if (!fixture || blocked) return;
    const selected = model.drills.includes(id);
    if (!selected && model.drills.length >= 2) return;
    setCareer(setCommandRehearsal(career,fixture.id,selected ? model.drills.filter(d=>d!==id) : [...model.drills,id]));
  };
  const selectPriority = (priority:TacticalCharter["priority"]) => {
    if (blocked || !model.charter) return;
    setCareer({...career,tacticalCharter:{...model.charter,priority},activeTacticalSystemId:null});
  };
  return <section className="tc-shell" aria-label="Tactical command workspace">
    <div className="tc-mast">
      <div className="tc-brand"><div className="tc-emblem"><Crosshair size={22}/></div><div><span className="tc-eyebrow">THE CLUB / PERFORMANCE DEPARTMENT</span><h1>Tactical Command</h1></div></div>
      <div className="tc-status"><span className="tc-dot"/><span>{club.name} · {career.formation}</span></div>
    </div>
    <nav className="tc-nav" aria-label="Tactical command sections">
      {nav.map(item=><button key={item.id} type="button" aria-current={section===item.id ? "page":undefined} onClick={()=>navigate(item.id)}>{item.label}</button>)}
      <label className="tc-tools"><SlidersHorizontal size={14}/><select aria-label="Tactical tools" value={tools.some(t=>t.id===section)?section:""} onChange={e=>e.target.value && navigate(e.target.value as CommandSection)}><option value="">More tools</option>{tools.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
    </nav>
    <div className="tc-metrics">
      <div><Activity size={16}/><span>Execution</span><strong>{execution.average}<small>/100</small></strong></div>
      <div><Layers3 size={16}/><span>Role familiarity</span><strong>{model.familiarity}<small>%</small></strong></div>
      <div><Radar size={16}/><span>Match readiness</span><strong>{model.ready}<small>%</small></strong></div>
      <div><Compass size={16}/><span>Identity alignment</span><strong>{model.alignment ?? "—"}<small>{model.alignment===null ? "" : "%"}</small></strong></div>
    </div>
    {section === "overview" && <div className="tc-overview">
      <section className="tc-overview-system"><span className="tc-eyebrow">CURRENT SYSTEM</span><h2>{career.formation} · {career.style}</h2><p>Team understanding {getSystemFamiliarity(career).team}% · {career.lineup.length}/11 selected</p><div className="tc-overview-phases">{(["on-ball","transition","off-ball"] as const).map((id,i)=><button key={id} onClick={()=>navigate(id)}><span>{["In possession","On transition","Out of possession"][i]}</span><strong>{(career.tacticalPhasePlan ?? tacticalPhasePlanForStyle(career.style))[(["onBall","transition","offBall"] as const)[i]]}</strong><ArrowRight size={14}/></button>)}</div></section>
      <section className="tc-overview-formations"><span className="tc-eyebrow">FORMATION OPTIONS</span><h2>Shape and familiarity</h2><div className="tc-formation-options">{FORMATION_OPTIONS.map(formation=><button key={formation} type="button" aria-pressed={previewFormation===formation} onClick={()=>setPreviewFormation(formation)}>{formation}<small>{career.formation===formation ? "Current" : "Preview"}</small></button>)}</div><p className="tc-note">{previewFormation} · Estimated understanding {preview.familiarity}%. {preview.report.filter(p => p.mismatchSeverity > 0).length} positional mismatches in the selected XI.</p>
        {previewFormation !== career.formation && <details className="tc-preview-lineup"><summary>Preview reassigned XI</summary><div>{preview.players.map((p, i) => <span key={preview.lineup[i] ?? i}><b>{preview.report.find(r => r.playerId === p?.id)?.assignedPosition ?? "—"}</b> {p?.name ?? "Unassigned"}</span>)}</div></details>}<button type="button" disabled={blocked || previewFormation===career.formation} onClick={()=>setCareer(prepareSystemChange(career,{...career,formation:previewFormation,playerPositions:{},tacticalPositionAssignments:{},phasePlayerPlans:{},activeTacticalSystemId:null}))}>Apply {previewFormation}</button></section>
      <section className="tc-overview-lineup"><span className="tc-eyebrow">MATCHDAY PERSONNEL</span><div>{career.lineup.map((id,i)=>{const p=career.players.find(x=>x.id===id);return <button key={id} onClick={()=>p && onRole(id,"In possession")}><small>{p?.position ?? "—"}</small><strong>{p?.name ?? "Unassigned"}</strong></button>})}</div></section>
      <section className="tc-overview-bench"><span className="tc-eyebrow">SUBSTITUTES</span><div>{(career.matchBench ?? []).map(id => { const p = career.players.find(player => player.id === id); return p ? <span key={id}><b>{p.position}</b> {p.name}</span> : null; })}{!career.matchBench?.length && <small>No bench selected. Choose substitutes in the squad selection.</small>}</div></section>
      <section className="tc-overview-actions"><button onClick={()=>navigate("combined")}>Open combined shape <ArrowRight size={14}/></button><button onClick={()=>navigate("prep")}>Match preparation <ArrowRight size={14}/></button><button onClick={()=>navigate("philosophy")}>Identity & philosophy <ArrowRight size={14}/></button></section>
    </div>}
    {showPrep && <div className="tc-panel">
      <div className="tc-panel-heading"><div><span className="tc-eyebrow">FIXTURE BRIEFING</span><h2>{prep ? "vs "+prep.opponent.name : "No upcoming fixture"}</h2></div>{prep && <span className="tc-tag">{prep.daysUntilFixture} days · {fixture?.date}</span>}</div>
      {prep && <>
        <div className="tc-prep-grid"><div className="tc-inset"><span className="tc-eyebrow">OPPOSITION INTELLIGENCE</span>
          {prep.report ? <><strong>{prep.opponentFormation} · {prep.opponentStyle}</strong><p>{prep.opponentPattern}</p><small>Confidence {prep.opponentConfidence}% · {prep.opponentSampleSize} observed matches</small></> :
            <><strong>{prep.assignment ? "Analysis in progress" : "Report unavailable"}</strong><p>Commission an opposition report to unlock the staff recommendation.</p><button type="button" disabled={!prep.canCommission || blocked} onClick={()=>setCareer(commissionOppositionScouting(career,prep.fixture.id))}>Commission scouting</button></>}
        </div><div className="tc-inset"><span className="tc-eyebrow">REHEARSAL PRIORITY</span><strong>{prep.recommendedPlan ?? "Awaiting report"}</strong><p>{prep.feedback}</p>
          {prep.report && <div className="tc-choice-row">{(["Press their build-up","Break the press","Protect against counters"] as const).map(p=><button type="button" key={p} disabled={blocked} aria-pressed={prep.plan===p} onClick={()=>setCareer(setMatchPreparation(career,p))}>{p}</button>)}</div>}
        </div></div>
        <div className="tc-drill-head"><div><span className="tc-eyebrow">TRAINING PITCH</span><h3>Choose up to two match drills</h3></div><span className="tc-tag">Load {model.load}/6 · Impact {model.rehearsalImpact>=0?"+":""}{model.rehearsalImpact.toFixed(2)}</span></div>
        <div className="tc-drills">{(Object.keys(DRILLS) as DrillId[]).map(id=><button type="button" key={id} aria-pressed={model.drills.includes(id)} disabled={blocked || (!model.drills.includes(id)&&model.drills.length>=2)} onClick={()=>toggleDrill(id)}><span>{DRILLS[id].phase}</span><strong>{DRILLS[id].name}</strong><small>{DRILLS[id].focus} · Load {DRILLS[id].load}</small></button>)}</div>
        <p className="tc-note">Targeted drills gain more from a filed report. Short preparation windows, tired players and heavy sessions reduce the expected benefit.</p>
        <button className="tc-link" type="button" onClick={()=>navigate("combined")}>Open match shape <ArrowRight size={14}/></button>
      </>}
    </div>}
    {showIdentity && <div className="tc-panel">
      <div className="tc-panel-heading"><div><span className="tc-eyebrow">MANAGERIAL PRINCIPLES</span><h2>Identity & philosophy</h2></div><span className="tc-tag">Club DNA · {dna.dna.tacticalIdentity}</span></div>
      <p className="tc-note">Choose a tactical charter to set the team’s phase instructions and five tactical settings. Fine-tune the shapes afterwards.</p>
      <div className="tc-identities">{(Object.keys(IDENTITIES) as IdentityId[]).map((id,i)=>{const p=IDENTITIES[id];return <article key={id} className={model.charter?.identity===id?"tc-selected":""}><div className="tc-id-icon">{[<Layers3 key="a" size={18}/>,<Zap key="b" size={18}/>,<ArrowDownRight key="c" size={18}/>,<Target key="d" size={18}/>][i % 4]}</div><span className="tc-eyebrow">0{i+1} / SYSTEM</span><h3>{p.name}</h3><p>{p.summary}</p><small>{descriptions[id]}</small><button type="button" disabled={blocked} onClick={()=>applyIdentity(id)}>{model.charter?.identity===id?"Reapply charter":"Apply charter"}</button></article>})}</div>
      <div className="tc-priority"><div><span className="tc-eyebrow">MATCH PRIORITY</span><strong>Execution emphasis</strong></div><select aria-label="Identity match priority" disabled={blocked || !model.charter} value={model.charter?.priority ?? "Balanced"} onChange={e=>selectPriority(e.target.value as TacticalCharter["priority"])}>{["Balanced","Chance creation","Defensive security"].map(p=><option key={p}>{p}</option>)}</select></div>
      <div className="tc-policy"><div><span className="tc-eyebrow">LONG-TERM PRINCIPLES</span><strong>Squad building</strong></div><label>Player pathway<select disabled={blocked} value={philosophy.pathway} onChange={e=>updatePhilosophy({pathway:e.target.value as ManagerPhilosophy["pathway"]})}>{["Youth first","Balanced pathway","Experienced core"].map(v=><option key={v}>{v}</option>)}</select></label><label>Recruitment<select disabled={blocked} value={philosophy.recruitment} onChange={e=>updatePhilosophy({recruitment:e.target.value as ManagerPhilosophy["recruitment"]})}>{["Develop talent","Balanced recruitment","Ready-made players"].map(v=><option key={v}>{v}</option>)}</select></label></div>
      <div className="tc-coverage"><Shield size={16}/><span>Supporter style fit <b>{dna.supporterStyleFit}%</b> · Charter alignment <b>{model.alignment ?? "No charter"}{model.alignment===null?"":"%"}</b></span></div>
    </div>}
    {showShape && <div className="tc-insight"><details className="tc-role-details"><summary><span className="tc-eyebrow">EXECUTION MAP</span> Individual responsibilities <span className="tc-tag">{model.roles.length} players</span></summary>
      <div className="tc-role-table"><div className="tc-role-head" style={{gridTemplateColumns:"minmax(85px,1.5fr) repeat("+visiblePhases.length+", minmax(42px,1fr)) minmax(42px,.7fr)"}}><span>Player</span>{visiblePhases.map(p=><span key={p}>{p}</span>)}<span>Familiarity</span></div>{model.roles.map(r=><div className="tc-role-row" key={r.id} style={{gridTemplateColumns:"minmax(85px,1.5fr) repeat("+visiblePhases.length+", minmax(42px,1fr)) minmax(42px,.7fr)"}}><strong>{r.name}<small>{r.position}</small></strong>{visiblePhases.map(p=>{const plan=career.phasePlayerPlans?.[p+"|"+r.id];return <button type="button" key={p} onClick={()=>onRole(r.id,p)} aria-label={"Edit "+r.name+" in "+p}>{plan?.role ?? "Default"} <ArrowRight size={11}/></button>})}<span className="tc-fit"><i style={{width:r.familiarity+"%"}}/>{r.familiarity}%</span></div>)}</div>
      </details>
      {model.warnings.length>0 && <div className="tc-warnings">{model.warnings.map(w=><p key={w}>{w}</p>)}</div>}
      <details className="tc-tuning"><summary>Team execution settings</summary><div>{([["pressingIntensity","Press intensity",55],["defensiveLine","Defensive line",50],["passingTempo","Passing tempo",50],["attackingWidth","Attacking width",50],["defensiveCompactness","Compactness",55]] as const).map(([key,label,fallback])=><label key={key}><span>{label} <b>{career[key]??fallback}</b></span><input type="range" min="0" max="100" value={career[key]??fallback} disabled={blocked} onChange={e=>setCareer({...career,[key]:Number(e.target.value),activeTacticalSystemId:null,tacticalFamiliarity:Math.max(0,(career.tacticalFamiliarity??55)-1)})}/></label>)}</div></details>
    </div>}
    {!showPrep && !showIdentity && <div className="tc-coverage"><span className="tc-eyebrow">PHASE COVERAGE</span>{model.phaseCoverage.map(p=><span key={p.phase}>{p.phase} <b>{p.count}/11</b></span>)}<button className="tc-link" type="button" onClick={()=>navigate("prep")}>Match briefing <ArrowRight size={14}/></button></div>}
  </section>;
}
