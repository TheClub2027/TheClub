"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, ClipboardList, Plus, X } from "lucide-react";
import {
  balanceManagedEnglishTeamSheet,
  getEnglishMatchTeamSheet,
  getClub,
  getMatchdaySubstitutionOptions,
  getNextFixture,
  prepareAutomaticMatchdaySquad,
  validateMatchdayManagementPlan,
} from "@/lib/game";
import type { Career, MatchdayManagementPlan, MatchdaySubstitution } from "@/lib/game";
import TeamTalkOptions, { TeamTalkReaction } from "./team-talk-options";

type Props = {
  career: Career;
  onClose: () => void;
  onConfirm: (plan: MatchdayManagementPlan) => void;
  setCareer: (career: Career) => void;
};

export default function MatchdayManagementModal({ career, onClose, onConfirm, setCareer }: Props) {
  const [substitutions, setSubstitutions] = useState<MatchdaySubstitution[]>([]);
  const [teamTalk, setTeamTalk] = useState<NonNullable<Career["teamTalk"]>>(career.teamTalk ?? "Encouraging");
  const [talkDelivered, setTalkDelivered] = useState(false);
  const [message, setMessage] = useState("");
  const fixture = getNextFixture(career);
  const options = useMemo(() => getMatchdaySubstitutionOptions(career), [career]);
  const sheet = useMemo(() => getEnglishMatchTeamSheet(career), [career]);
  const opponent = fixture ? getClub(career, fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId) : null;
  const plan: MatchdayManagementPlan = { substitutions, secondHalfDirective: "Balanced", teamTalk };
  const availableOutgoing = options.starting.filter((player) => !substitutions.some((entry) => entry.playerOffId === player.id));
  const availableIncoming = options.bench.filter((player) => !substitutions.some((entry) => entry.playerOnId === player.id));
  const completedWindows = new Set(substitutions.map((item) => item.minute)).size;
  const canAddSubstitution = substitutions.length < 5 && (completedWindows < 3 || substitutions.some((item) => item.minute === 60)) && availableOutgoing.length > 0 && availableIncoming.length > 0;

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  const updateSubstitution = (index: number, patch: Partial<MatchdaySubstitution>) => {
    setMessage("");
    setSubstitutions((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  };

  const addSubstitution = () => {
    if (!canAddSubstitution) return;
    const pair = availableOutgoing.flatMap((outgoing) => {
      const incoming = availableIncoming.find((player) => player.position === outgoing.position);
      return incoming ? [{ outgoing, incoming }] : [];
    })[0];
    if (!pair) {
      setMessage("There is no like-for-like replacement available for the players currently selected.");
      return;
    }
    setSubstitutions((current) => [...current, { minute: 60, playerOffId: pair.outgoing.id, playerOnId: pair.incoming.id }]);
  };

  const submit = () => {
    if (!validateMatchdayManagementPlan(career, plan)) {
      setMessage("Choose an eligible like-for-like replacement for each change. You can use up to five substitutes across three windows.");
      return;
    }
    onConfirm(plan);
  };

  const prepareSquad = () => {
    const next = prepareAutomaticMatchdaySquad(career);
    const nextSheet = getEnglishMatchTeamSheet(next);
    setCareer(next);
    setMessage(nextSheet?.errors.length
      ? "The available squad still cannot meet the team-sheet rules. Review registration and homegrown options in Squad Planning."
      : "Available players have been selected. Review the team sheet before kick-off.");
  };

  return <div className="contract-modal-backdrop matchday-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="contract-modal matchday-modal" role="dialog" aria-modal="true" aria-labelledby="matchday-title">
      <div className="contract-modal-heading">
        <span className="contract-modal-icon"><ClipboardList size={19} /></span>
        <div><p className="eyebrow">LIVE MATCH · ROUND {career.round}</p><h2 id="matchday-title">Team talk & match plan</h2><span>{opponent ? `${fixture?.homeClubId === career.clubId ? "Home to" : "Away at"} ${opponent.name}` : "Prepare the squad for kick-off"}</span></div>
        <button className="contract-modal-close" type="button" aria-label="Close matchday plan" onClick={onClose}><X size={17} /></button>
      </div>

      <div className="matchday-form-section team-talk-section">
        <div className="matchday-section-heading"><div><p className="eyebrow">DRESSING ROOM · BEFORE KICK-OFF</p><strong>Choose your team talk</strong></div><span>Rapport shapes the response</span></div>
        {talkDelivered ? <TeamTalkReaction career={career} phase="pre-match" selected={teamTalk} delivered /> : <TeamTalkOptions career={career} phase="pre-match" selected={teamTalk} onSelect={(talk) => { setTeamTalk(talk); setMessage(""); }} />}
      </div>

      <div className="matchday-form-section">
        <div className="matchday-section-heading"><div><p className="eyebrow">SUBSTITUTIONS</p><strong>Plan up to five changes</strong></div><span>{substitutions.length} / 5 · three windows</span></div>
        <p className="matchday-help">Choose a like-for-like player from the squad. Changes affect who is on the pitch, recorded minutes, and the match timeline.</p>
        {substitutions.length ? <div className="matchday-substitution-list">{substitutions.map((substitution, index) => {
          const outgoing = options.starting.find((player) => player.id === substitution.playerOffId);
          const incoming = options.bench.find((player) => player.id === substitution.playerOnId);
          const outgoingChoices = options.starting.filter((player) => player.id === substitution.playerOffId || !substitutions.some((item, itemIndex) => itemIndex !== index && item.playerOffId === player.id));
          const incomingChoices = options.bench.filter((player) => player.id === substitution.playerOnId || !substitutions.some((item, itemIndex) => itemIndex !== index && item.playerOnId === player.id));
          return <div className="matchday-substitution-row" key={`${index}-${substitution.playerOffId}`}>
            <label><span>OFF · {outgoing?.position ?? "POS"}</span><select value={substitution.playerOffId} onChange={(event) => { const next = options.starting.find((player) => player.id === event.target.value); updateSubstitution(index, { playerOffId: event.target.value, playerOnId: next ? (options.bench.find((candidate) => candidate.position === next.position && (candidate.id === substitution.playerOnId || !substitutions.some((item, itemIndex) => itemIndex !== index && item.playerOnId === candidate.id)))?.id ?? "") : "" }); }}><option value="">Select starter</option>{outgoingChoices.map((player) => <option key={player.id} value={player.id}>{player.name} · {player.overall} OVR</option>)}</select></label>
            <ArrowLeftRight className="matchday-change-icon" size={17} />
            <label><span>ON · {incoming?.position ?? outgoing?.position ?? "POS"}</span><select value={substitution.playerOnId} onChange={(event) => updateSubstitution(index, { playerOnId: event.target.value })}><option value="">Select substitute</option>{incomingChoices.filter((player) => !outgoing || player.position === outgoing.position).map((player) => <option key={player.id} value={player.id}>{player.name} · {player.overall} OVR</option>)}</select></label>
            <label className="matchday-minute"><span>MINUTE</span><select value={substitution.minute} onChange={(event) => { const minute = Number(event.target.value) as MatchdaySubstitution["minute"]; const usedElsewhere = substitutions.some((item, itemIndex) => itemIndex !== index && item.minute === minute); if (!usedElsewhere || substitutions.some((item, itemIndex) => itemIndex !== index && item.minute === substitution.minute)) updateSubstitution(index, { minute }); }}><option value={45}>45′</option><option value={60}>60′</option><option value={75}>75′</option></select></label>
            <button className="matchday-remove" type="button" aria-label={`Remove substitution ${index + 1}`} onClick={() => setSubstitutions((current) => current.filter((_, itemIndex) => itemIndex !== index))}><X size={15} /></button>
          </div>;
        })}</div> : <div className="matchday-empty-subs">No planned substitutions. Your second-half plan and team talk are set during the half-time break.</div>}
        <button className="matchday-add-sub" type="button" disabled={!canAddSubstitution} onClick={addSubstitution}><Plus size={15} /> Add substitution</button>
        {message && <p className="form-message matchday-error" role="alert">{message}</p>}
      </div>

      {sheet && <div className="matchday-form-section">
        <div className="matchday-section-heading"><div><p className="eyebrow">LEAGUE REGISTRATION</p><strong>Match Team Sheet</strong></div><span>{sheet.homegrownCount} / 7 Homegrown</span></div>
        <p className="matchday-help">Bench: {sheet.bench.length} / {sheet.benchLimit} · {sheet.exempt ? "Developed-player exemption applies" : sheet.hasDeveloped ? "Club-developed player nominated" : "Reduced bench without a club-developed player"}</p>
        {sheet.errors.map(error => <p className="matchday-error" role="alert" key={error}>{error}</p>)}
        {sheet.errors.length > 0 && <button type="button" className="button button-secondary" onClick={() => {
          const next = balanceManagedEnglishTeamSheet(career);
          if (next !== career) { setCareer(next); setMessage("Team sheet adjusted. Review the selection before kick-off."); }
        }}>Balance Team Sheet</button>}
      </div>}

      {(options.starting.length < 11 || Boolean(sheet?.errors.length)) && <div className="matchday-form-section">
        <div className="matchday-section-heading"><div><p className="eyebrow">SQUAD AVAILABILITY</p><strong>Prepare an eligible eleven</strong></div><span>{options.starting.length} / 11 Available</span></div>
        <p className="matchday-help">Ask your assistant to fill unavailable positions and call up reserves where needed. Review any changes before kick-off.</p>
        <button type="button" className="button button-secondary" onClick={prepareSquad}>Prepare Team Sheet</button>
        {message && <p className="matchday-help" role="status">{message}</p>}
      </div>}

      <div className="contract-modal-actions"><button className="button button-secondary" type="button" onClick={onClose}>Cancel</button><button className="button button-primary" type="button" disabled={Boolean(sheet?.errors.length) || options.starting.length < 11} onClick={() => { if (!talkDelivered) { setTalkDelivered(true); return; } submit(); }}>{talkDelivered ? "Confirm plan & kick off" : "Deliver pre-match talk"}</button></div>
    </section>
  </div>;
}
