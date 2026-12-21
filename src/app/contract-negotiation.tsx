"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Clock3, Handshake, X } from "lucide-react";
import { canOpenContractTalks, formatMoney, getClub, getContractDemand, getPlayerRepresentative, negotiatePlayerContract } from "@/lib/game";
import type { Career, ContractSquadRole, Player } from "@/lib/game";

type Props = { career: Career; player: Player; setCareer: (career: Career) => void; onClose: () => void; onAccepted: (message: string) => void };

const SQUAD_ROLES: ContractSquadRole[] = ["Prospect", "Rotation", "First team", "Important", "Star"];

export default function ContractNegotiation({ career, player, setCareer, onClose, onAccepted }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  const demand = getContractDemand(career, player.id);
  const club = getClub(career);
  const representative = getPlayerRepresentative(career, player.id);
  const [weeklyWage, setWeeklyWage] = useState(() => String(demand?.weeklyWage ?? player.wage));
  const [years, setYears] = useState(() => String(demand?.years ?? 3));
  const [squadRole, setSquadRole] = useState<ContractSquadRole>(demand?.squadRole ?? "Rotation");
  const [signingBonus, setSigningBonus] = useState(() => String(demand?.signingBonus ?? 0));
  const [agentFee, setAgentFee] = useState(() => String(demand?.agentFee ?? 0));
  const [appearanceBonus, setAppearanceBonus] = useState(() => String(demand?.appearanceBonus ?? 0));
  const [goalBonus, setGoalBonus] = useState(() => String(demand?.goalBonus ?? 0));
  const [assistBonus, setAssistBonus] = useState(() => String(demand?.assistBonus ?? 0));
  const [cleanSheetBonus, setCleanSheetBonus] = useState(() => String(demand?.cleanSheetBonus ?? 0));
  const [loyaltyBonus, setLoyaltyBonus] = useState(() => String(demand?.loyaltyBonus ?? 0));
  const [annualWageRisePercent, setAnnualWageRisePercent] = useState(() => String(demand?.annualWageRisePercent ?? 0));
  const [relegationWageDropPercent, setRelegationWageDropPercent] = useState(() => String(demand?.relegationWageDropPercent ?? 0));
  const [releaseClause, setReleaseClause] = useState(() => String(demand?.releaseClause ?? 0));
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState(false);
  const available = canOpenContractTalks(career, player.id);
  const playerWages = career.players.filter((item) => item.clubId === club.id).reduce((sum, item) => sum + item.wage, 0);
  const proposedTotal = playerWages - player.wage + (Number(weeklyWage) || 0);
  const cashOnAgreement = (Number(signingBonus) || 0) + (Number(agentFee) || 0);
  const canSubmit = available && Boolean(demand) && cashOnAgreement <= club.balance;
  const contractCashInputs = [
    { label: "Agent fee", value: agentFee, setValue: setAgentFee, ariaLabel: "Offered agent fee" },
    { label: "Appearance bonus", value: appearanceBonus, setValue: setAppearanceBonus, ariaLabel: "Bonus per appearance" },
    { label: "Goal bonus", value: goalBonus, setValue: setGoalBonus, ariaLabel: "Bonus per goal" },
    { label: "Assist bonus", value: assistBonus, setValue: setAssistBonus, ariaLabel: "Bonus per assist" },
    { label: "Clean-sheet bonus", value: cleanSheetBonus, setValue: setCleanSheetBonus, ariaLabel: "Bonus per clean sheet" },
    { label: "Annual loyalty payment", value: loyaltyBonus, setValue: setLoyaltyBonus, ariaLabel: "Annual loyalty payment" },
    { label: "Release clause", value: releaseClause, setValue: setReleaseClause, ariaLabel: "Release clause value, zero for none" },
  ];

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("input, select")?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex='-1'])")];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!demand) return;
    const result = negotiatePlayerContract(career, player.id, {
      weeklyWage: Number(weeklyWage),
      years: Number(years),
      squadRole,
      signingBonus: Number(signingBonus),
      agentFee: Number(agentFee),
      appearanceBonus: Number(appearanceBonus),
      goalBonus: Number(goalBonus),
      assistBonus: Number(assistBonus),
      cleanSheetBonus: Number(cleanSheetBonus),
      loyaltyBonus: Number(loyaltyBonus),
      annualWageRisePercent: Number(annualWageRisePercent),
      relegationWageDropPercent: Number(relegationWageDropPercent),
      releaseClause: Number(releaseClause),
    });
    if (result.career !== career) setCareer(result.career);
    if (result.accepted) {
      onAccepted(result.message);
      onClose();
      return;
    }
    setError(true);
    setFeedback(result.message);
  };

  return <div className="contract-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className="contract-modal" role="dialog" aria-modal="true" aria-labelledby="contract-modal-title" aria-describedby="contract-demand-copy" tabIndex={-1}>
      <header className="contract-modal-heading"><span className="contract-modal-icon"><Handshake size={19} /></span><div><p className="eyebrow">PLAYER REPRESENTATIVE MEETING</p><h2 id="contract-modal-title">Contract offer · {player.name}</h2><span>{player.overall} OVR · {player.age} years old · current deal {player.contractYears} year{player.contractYears === 1 ? "" : "s"} remaining</span></div><button type="button" className="contract-modal-close" onClick={onClose} aria-label="Close contract meeting"><X size={18} /></button></header>
      {demand && <div className="contract-demand-card"><div><small>PLAYER REQUEST</small><strong>{formatMoney(demand.weeklyWage, true)}<i>/week</i></strong></div><div><small>TERM</small><strong>{demand.years} years</strong></div><div><small>SQUAD ROLE</small><strong>{demand.squadRole}</strong></div><div><small>SIGNING + AGENT</small><strong>{formatMoney(demand.signingBonus + demand.agentFee!, true)}</strong></div><p id="contract-demand-copy">{demand.reason} The representative also expects performance bonuses and a loyalty payment if the deal runs into another season.</p></div>}
      <p className="contract-budget-note">Representative · {representative.name} · {representative.personality} · relationship {representative.relationship.trust}/100 · {representative.portfolio.clientCount} known clients</p>
      {representative && <details className="contract-budget-note"><summary>View known agency clients</summary>
        <p>{representative.portfolio.contracted} contracted · {representative.portfolio.freeAgents} free agents</p>
        <ul>{representative.portfolio.clients.slice(0, 8).map(client => <li key={client.id}>{client.name} · {client.age} · {client.clubId ?? "Free agent"}</li>)}</ul>
      </details>}
      <form className="contract-offer-form" onSubmit={submit}>
        <label>Weekly wage <span className="contract-input-wrap"><b>{formatMoney(0).replace(/[\d.,\s]/g, "")}</b><input type="number" min="100" step="100" required value={weeklyWage} onChange={(event) => setWeeklyWage(event.target.value)} aria-label="Offered weekly wage" /></span></label>
        <label>Contract length<select value={years} onChange={(event) => setYears(event.target.value)} aria-label="Contract length"><option value="1">1 year</option><option value="2">2 years</option><option value="3">3 years</option><option value="4">4 years</option><option value="5">5 years</option></select></label>
        <label>Promised squad role<select value={squadRole} onChange={(event) => setSquadRole(event.target.value as ContractSquadRole)} aria-label="Promised squad role">{SQUAD_ROLES.map((role) => <option key={role}>{role}</option>)}</select></label>
        <label>Signing bonus <span className="contract-input-wrap"><b>{formatMoney(0).replace(/[\d.,\s]/g, "")}</b><input type="number" min="0" step="100" max={Math.max(0, club.balance)} required value={signingBonus} onChange={(event) => setSigningBonus(event.target.value)} aria-label="Signing bonus" /></span></label>
        {contractCashInputs.map((input) => <label key={input.ariaLabel}>{input.label} <span className="contract-input-wrap"><b>{formatMoney(0).replace(/[\d.,\s]/g, "")}</b><input type="number" min="0" step="100" required value={input.value} onChange={(event) => input.setValue(event.target.value)} aria-label={input.ariaLabel} /></span></label>)}
        <label>Annual wage rise<select value={annualWageRisePercent} onChange={(event) => setAnnualWageRisePercent(event.target.value)} aria-label="Annual wage increase"><option value="0">No increase</option><option value="2">2%</option><option value="3">3%</option><option value="5">5%</option><option value="8">8%</option><option value="10">10%</option><option value="15">15%</option></select></label>
        <label>Relegation wage reduction<select value={relegationWageDropPercent} onChange={(event) => setRelegationWageDropPercent(event.target.value)} aria-label="Relegation wage reduction"><option value="0">No reduction</option><option value="10">10%</option><option value="15">15%</option><option value="20">20%</option><option value="25">25%</option><option value="30">30%</option><option value="50">50%</option></select></label>
        <div className={`contract-budget-note ${proposedTotal > club.wageBudget ? "over-budget" : "within-budget"}`}><span>Weekly squad wages after this offer</span><strong>{formatMoney(proposedTotal, true)} <i>/ {formatMoney(club.wageBudget, true)} budget</i></strong></div>
        <div className="contract-budget-note"><span>Cash due on agreement</span><strong>{formatMoney(cashOnAgreement, true)} <i>of {formatMoney(club.balance, true)} available</i></strong></div>
        {cashOnAgreement > club.balance && <p className="contract-budget-warning">The club cannot cover the signing bonus and agent fee together.</p>}
        {proposedTotal > club.wageBudget && <p className="contract-budget-warning">This offer takes the squad above its wage budget. The player can still accept, but the board will expect the overspend to be managed.</p>}
        {!available && <p className="contract-cooldown"><Clock3 size={14} /> The player has asked for time. Contract talks reopen after three matchdays.</p>}
        {feedback && <div className={`contract-feedback ${error ? "feedback-rejected" : "feedback-accepted"}`}><Check size={15} /><span>{feedback}</span></div>}
        <footer className="contract-modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Close meeting</button><button type="submit" className="button button-primary" disabled={!canSubmit}>Submit offer <Handshake size={15} /></button></footer>
      </form>
    </section>
  </div>;
}
