"use client";

import { tacticalPhasePlanForStyle, type Career, type TacticalPhasePlan } from "@/lib/game";
import { normalizeConditionalTactics, type ConditionalTacticRule } from "@/lib/conditional-tactics";

const onBall: TacticalPhasePlan["onBall"][] = ["Patient build-up", "Quick combinations", "Direct play", "Play through the press", "Overload the flanks", "Switch play early"];
const transition: TacticalPhasePlan["transition"][] = ["Counter-press", "Counter-attack", "Regroup", "Hold shape", "Release quickly", "Secure possession"];
const offBall: TacticalPhasePlan["offBall"][] = ["High press", "Mid block", "Low block", "Press on goal kicks", "Force play wide", "Protect the centre"];

export function ConditionalTacticsPanel({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const rules = normalizeConditionalTactics(career.conditionalTactics);
  const locked = Boolean(career.activeMatch);
  const save = (updated: ConditionalTacticRule[]) => setCareer({ ...career, conditionalTactics: normalizeConditionalTactics(updated), activeTacticalSystemId: null });
  const update = (id: string, patch: Partial<ConditionalTacticRule>) => save(rules.map(rule => rule.id === id ? { ...rule, ...patch } : rule));
  const add = () => save([...rules, { id: `rule-${Date.now()}-${rules.length}`, enabled: true, fromMinute: 60, score: "Any", plan: { ...(career.tacticalPhasePlan ?? tacticalPhasePlanForStyle(career.style)) } }]);
  return <section className="panel card-pad conditional-tactics" aria-label="Conditional match instructions">
    <div className="card-heading"><div><p className="eyebrow">MATCH MANAGEMENT</p><h2>Conditional instructions</h2></div><span>{rules.length} / 5</span></div>
    <p>Prepare changes for a score, time and dismissals. The first matching instruction takes priority. A manual live phase change overrides automatic instructions for the rest of the match.</p>
    <fieldset disabled={locked}>
      {rules.map((rule, index) => <article className="conditional-rule" key={rule.id}>
        <div className="conditional-rule-heading"><strong>Instruction {index + 1}</strong><label><input type="checkbox" checked={rule.enabled} onChange={e => update(rule.id, { enabled: e.target.checked })} /> Enabled</label></div>
        <div className="conditional-rule-grid">
          <label>From minute<input type="number" min={0} max={89} value={rule.fromMinute} onChange={e => update(rule.id, { fromMinute: Number(e.target.value) })} /></label>
          <label>Score<select value={rule.score} onChange={e => update(rule.id, { score: e.target.value as ConditionalTacticRule["score"] })}>{["Any", "Winning", "Drawing", "Losing"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Dismissals<select value={rule.dismissals ?? "Any"} onChange={e => update(rule.id, { dismissals: e.target.value as ConditionalTacticRule["dismissals"] })}>{["Any", "Our red card", "Their red card", "Either red card", "No red cards"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>On the ball<select value={rule.plan.onBall} onChange={e => update(rule.id, { plan: { ...rule.plan, onBall: e.target.value as TacticalPhasePlan["onBall"] } })}>{onBall.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>In transition<select value={rule.plan.transition} onChange={e => update(rule.id, { plan: { ...rule.plan, transition: e.target.value as TacticalPhasePlan["transition"] } })}>{transition.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Off the ball<select value={rule.plan.offBall} onChange={e => update(rule.id, { plan: { ...rule.plan, offBall: e.target.value as TacticalPhasePlan["offBall"] } })}>{offBall.map(value => <option key={value}>{value}</option>)}</select></label>
        </div>
        <div className="conditional-rule-actions"><button type="button" className="button button-secondary button-small" disabled={index === 0} onClick={() => { const reordered = [...rules]; [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]]; save(reordered); }}>Move up</button><button type="button" className="button button-quiet button-small" onClick={() => save(rules.filter(item => item.id !== rule.id))}>Remove</button></div>
      </article>)}
      <button type="button" className="button button-secondary" disabled={rules.length >= 5} onClick={add}>Add instruction</button>
    </fieldset>
    {locked && <small>Change instructions before kick-off or after the match.</small>}
  </section>;
}
