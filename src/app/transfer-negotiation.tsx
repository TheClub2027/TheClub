"use client";
import { TransferBonusEditor } from "./transfer-bonus-editor";
import { TransferOfferSummary } from "./transfer-offer-summary";
import type { TransferPerformanceBonus } from "@/lib/transfer-performance-clauses";
import { developmentOpinion } from "@/lib/development-opinion";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRightLeft, Check, Handshake, TrendingUp, X } from "lucide-react";
import { addCalendarDays, canRequestPlayerMinorClearance, formatMoney, getCalendarDate, getClub, getMinorRegistrationDecision, getPlayerMinorApplicationBasis, getPlayerRepresentative, getRecruitmentInterest, getRegistrationDecision, getTransferDemand, getTransferPlayer, negotiateTransferOffer, requestMinorClearance } from "@/lib/game";
import type { Career, ContractSquadRole, PlayerTransferOffer } from "@/lib/game";
import { nextRegistrationOpening, registrationWindowEvidence } from "@/lib/registration-calendar";
import { PlayerPortrait } from "./player-portrait";
import { transferCashBetween, transferInstallmentRows } from "@/lib/transfer-cash-schedule";

type Props = { career: Career; playerId: string; initialMode?: "transfer" | "pre-contract"; initialFee?: number; scouted?: boolean; knownOverall?: number; setCareer: (career: Career) => void; onClose: () => void; onAccepted: (message: string) => void };

const SQUAD_ROLES: ContractSquadRole[] = ["Prospect", "Rotation", "First team", "Important", "Star"];

export default function TransferNegotiation({ career, playerId, initialMode = "transfer", initialFee, scouted = true, knownOverall, setCareer, onClose, onAccepted }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  const player = getTransferPlayer(career, playerId);
  const mode = initialMode;
  const preContract = mode === "pre-contract";
  const attached = Boolean(player?.clubId && player.contractYears > 0);
  const expired = Boolean(player && player.contractYears <= 0);
  const interest = getRecruitmentInterest(career, playerId)?.transfer;
  const demand = getTransferDemand(career, playerId, preContract ? "pre-contract" : "transfer");
  const club = getClub(career);
  const registration = player ? getRegistrationDecision(career, player) : null;
  const minor = player && player.age < 18 ? getMinorRegistrationDecision(career, player) : null;
  const clearanceRequest = career.minorClearanceRequests?.find(r => r.playerId === playerId && r.destinationClubId === club.id && r.status === "Pending");
  const canRequestClearance = player && player.age < 18 && canRequestPlayerMinorClearance(career, player);
  const today = getCalendarDate(career);
  const deadline = career.deadlineDay?.date === today ? career.deadlineDay : null;
  const windowEvidence = registrationWindowEvidence(club.country, today);
  const nextOpening = nextRegistrationOpening(club.country, deadline?.closed ? addCalendarDays(today, 1) : today, deadline?.minute);
  const representative = player ? getPlayerRepresentative(career, player.id) : null;
  const [fee, setFee] = useState(() => String(initialFee ?? (preContract || !scouted ? 0 : demand?.fee ?? 0)));
  const [weeklyWage, setWeeklyWage] = useState(() => String(scouted ? demand?.weeklyWage ?? player?.wage ?? 100 : 100));
  const [years, setYears] = useState(() => String(demand?.years ?? 3));
  const [squadRole, setSquadRole] = useState<ContractSquadRole>(demand?.squadRole ?? "Rotation");
  const [signingBonus, setSigningBonus] = useState(() => String(demand?.signingBonus ?? 0));
  const [agentFee, setAgentFee] = useState(() => String(demand?.agentFee ?? 0));
  const [upfrontPercent, setUpfrontPercent] = useState("100");
  const [installments, setInstallments] = useState("0");
  const [performanceBonuses, setPerformanceBonuses] = useState<TransferPerformanceBonus[]>([]);
  const [sellOnPercent, setSellOnPercent] = useState("0");
  const [milestoneFee, setMilestoneFee] = useState("0");
  const [milestoneAppearances, setMilestoneAppearances] = useState("20");
  const [feedback, setFeedback] = useState("");
  const [rejected, setRejected] = useState(false);
  const feeValue = Number(fee);
  const bonusValue = Number(signingBonus);
  const upfrontValue = Math.round(feeValue * Number(upfrontPercent) / 100);
  const deferredValue = Math.max(0, feeValue - upfrontValue);
  const instalmentCount = Number(installments);
  const regularPayment = instalmentCount > 0 ? Math.floor(deferredValue / instalmentCount) : 0;
  const paymentRows = deferredValue > 0 && Number.isInteger(instalmentCount) && instalmentCount > 0 && regularPayment > 0
    ? transferInstallmentRows({
      id: "proposal", playerId, playerName: player?.name ?? "Proposed signing", buyerClubId: club.id, sellerClubId: player?.clubId ?? "",
      installmentAmount: regularPayment, finalInstallmentAmount: deferredValue - regularPayment * (instalmentCount - 1),
      installmentsRemaining: instalmentCount, nextDueDate: addCalendarDays(today, 30)
    }, addCalendarDays(today, 30 * instalmentCount)) : [];
  const existingCash = transferCashBetween(career, club.id, today, addCalendarDays(today, 365), true);
  const playerWages = career.players.filter((item) => item.clubId === club.id).reduce((sum, item) => sum + item.wage, 0);
  const proposedWages = playerWages + (Number(weeklyWage) || 0);
  const fundsAvailableForBonus = Math.max(0, club.balance - Math.max(0, upfrontValue));
  const canSubmit = Boolean(demand && player && (!minor || minor.allowed) && feeValue <= club.transferBudget && upfrontValue + bonusValue + Number(agentFee) <= club.balance
    && (deferredValue === 0 ? Number(installments) === 0 : (Number(installments) >= 1 && Math.floor(deferredValue / Number(installments)) >= 1)));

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
    const offer: PlayerTransferOffer = {
      performanceBonuses: preContract || !player?.clubId ? [] : performanceBonuses,
      fee: Number(fee),
      weeklyWage: Number(weeklyWage),
      years: Number(years),
      squadRole,
      signingBonus: Number(signingBonus),
      agentFee: Number(agentFee),
      upfrontPercent: Number(upfrontPercent),
      installments: Number(installments),
      sellOnPercent: preContract || !player?.clubId ? 0 : Number(sellOnPercent),
      milestoneFee: preContract || !player?.clubId ? 0 : Number(milestoneFee),
      milestoneAppearances: preContract || !player?.clubId ? 0 : Number(milestoneAppearances),
    };
    const result = negotiateTransferOffer(career, playerId, offer, preContract ? "pre-contract" : "transfer");
    if (result.career !== career) setCareer(result.career);
    if (result.status === "accepted") {
      setCareer(result.career);
      onAccepted(result.message);
      onClose();
      return;
    }
    setRejected(result.status === "rejected");
    setFeedback(result.message);
    if (result.status === "countered" && result.counterOffer) {
      setPerformanceBonuses(result.counterOffer.performanceBonuses ?? []);
      setFee(String(result.counterOffer.fee));
      setWeeklyWage(String(result.counterOffer.weeklyWage));
      setYears(String(result.counterOffer.years));
      setSquadRole(result.counterOffer.squadRole);
      setSigningBonus(String(result.counterOffer.signingBonus));
      setAgentFee(String(result.counterOffer.agentFee ?? demand.agentFee ?? 0));
      setUpfrontPercent(String(result.counterOffer.upfrontPercent ?? 100));
      setInstallments(String(result.counterOffer.installments ?? 0));
      setSellOnPercent(String(result.counterOffer.sellOnPercent ?? 0));
      setMilestoneFee(String(result.counterOffer.milestoneFee ?? 0));
      setMilestoneAppearances(String(result.counterOffer.milestoneAppearances || 20));
    }
  };

  if (!player) return null;
  return <div className="contract-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className="contract-modal transfer-modal" role="dialog" aria-modal="true" aria-labelledby="transfer-modal-title" aria-describedby={demand ? "transfer-demand-copy" : undefined} tabIndex={-1}>
      <header className="contract-modal-heading">
        <PlayerPortrait id={player.id} name={player.name} age={player.age} />
        <div><p className="eyebrow">{preContract ? expired ? "CONTRACT DESK · FREE AGENT" : "CONTRACT DESK · PRE-CONTRACT" : `TRANSFER DESK · ${attached ? "CLUB + REPRESENTATIVE" : "FREE AGENT"}`}</p><h2 id="transfer-modal-title">Negotiate with {player.name}</h2><span>{player.position} · {player.age} · {scouted ? `${player.overall} OVR · ${developmentOpinion(career.scoutingReports?.findLast(r => r.playerId === player.id)?.potential, career.scoutingReports?.findLast(r => r.playerId === player.id)?.confidence ?? 0)}` : knownOverall ? `${knownOverall} OVR · potential unknown` : "Ability report not available"} · {preContract ? player.contractYears <= 0 ? "Contract expired" : "Joins when current deal expires" : attached ? demand?.sellerClubName : "Available without a transfer fee"}</span></div>
        <button type="button" className="contract-modal-close" onClick={onClose} aria-label="Close transfer negotiation"><X size={18} /></button>
      </header>
      {demand ? <div className="transfer-demand-card">
        <div><small>{preContract ? "TRANSFER FEE" : attached ? "SUGGESTED OPENING BID" : "TRANSFER FEE"}</small><strong>{preContract ? player.contractYears <= 0 || !player.clubId ? "No fee · available now" : "No fee · joins next season" : demand.fee ? scouted ? formatMoney(demand.fee, true) : "Seller valuation unknown" : "Free"}</strong></div>
        <div><small>WEEKLY WAGE</small><strong>{scouted ? formatMoney(demand.weeklyWage, true) : "To be negotiated"}</strong></div>
        <div><small>CONTRACT</small><strong>{scouted ? `${demand.years} years` : "To be negotiated"}</strong></div>
        <div><small>SQUAD ROLE</small><strong>{scouted ? demand.squadRole : "To be agreed"}</strong></div>
        <p id="transfer-demand-copy">{scouted ? demand.reason : preContract ? expired || !player.clubId ? "Agree personal terms with the free agent. No transfer fee is payable." : "The player is in the final year of their deal. Agree personal terms now and the move takes effect after the contract expires." : "No scouting report is required to make an approach. The seller or representative may counter or reject your offer."}</p>
      </div> : <p className="transfer-demand-missing">The player is not currently available for formal talks.</p>}
      <p className="contract-budget-note">Registration dates · {(windowEvidence.current ?? windowEvidence.next)?.confirmed ? "Published game calendar" : "Provisional game calendar"} · {(windowEvidence.current ?? windowEvidence.next)?.opens ?? nextOpening} to {(windowEvidence.current ?? windowEvidence.next)?.closes ?? "unknown"}</p>
      {interest && <p className="contract-budget-note">Initial interest · {interest} · {interest === "Interested" ? "The player is open to talks." : interest === "Possible" ? "Improved terms may help." : interest === "Doubtful" ? "The player will require a substantial wage increase to consider the move." : "The player is very unlikely to accept."}</p>}
      {representative && <p className="contract-budget-note">Representative · {representative.name} · {representative.personality} · relationship {representative.relationship.trust}/100 · {representative.portfolio.clientCount} known clients</p>}
      {representative && <details className="contract-budget-note"><summary>View known agency clients</summary>
        <p>{representative.portfolio.contracted} contracted · {representative.portfolio.freeAgents} free agents</p>
        <ul>{representative.portfolio.clients.slice(0, 8).map(client => <li key={client.id}>{client.name} · {client.age} · {client.clubId ?? "Free agent"}</li>)}</ul>
      </details>}
      {minor && !minor.allowed && <div className="contract-budget-warning" role="status"><p>{minor.reason}</p>{canRequestClearance && <><p>Available route · {getPlayerMinorApplicationBasis(career, player)}. Review takes 14 days.</p><button type="button" className="button button-secondary" disabled={Boolean(clearanceRequest)} onClick={() => setCareer(requestMinorClearance(career, playerId))}>{clearanceRequest ? `Clearance pending until ${clearanceRequest.decisionDate}` : "Request Youth Clearance"}</button></>}</div>}
      {minor?.allowed && player.minorClearance?.destinationClubId === club.id && <p className="contract-budget-note" role="status">Youth clearance approved · {player.minorClearance.basis} · {player.minorClearance.decisionDate}</p>}
      {!preContract && attached && registration && !registration.allowed && (!minor || minor.allowed) && <p className="contract-budget-warning" role="status">The window is closed. An agreed transfer will take effect when registration reopens on {nextOpening}. Funds are reserved now.</p>}
      <form className="contract-offer-form" onSubmit={submit}>
        {attached && !preContract && <label>Transfer fee<span className="contract-input-wrap"><b>{formatMoney(0).replace(/[\d.,\s]/g, "")}</b><input type="number" min="0" max={club.transferBudget} step="1" required value={fee} onChange={(event) => setFee(event.target.value)} aria-label="Transfer fee offer" /></span></label>}
        <label>Weekly wage <span className="contract-input-wrap"><b>{formatMoney(0).replace(/[\d.,\s]/g, "")}</b><input type="number" min="100" step="100" required value={weeklyWage} onChange={(event) => setWeeklyWage(event.target.value)} aria-label="Weekly wage offer" /></span></label>
        <label>Contract length<select value={years} onChange={(event) => setYears(event.target.value)} aria-label="Contract length"><option value="1">1 year</option><option value="2">2 years</option><option value="3">3 years</option><option value="4">4 years</option><option value="5">5 years</option></select></label>
        <label>Promised squad role<select value={squadRole} onChange={(event) => setSquadRole(event.target.value as ContractSquadRole)} aria-label="Promised squad role">{SQUAD_ROLES.map((role) => <option key={role}>{role}</option>)}</select></label>
        <label>Signing bonus <span className="contract-input-wrap"><b>{formatMoney(0).replace(/[\d.,\s]/g, "")}</b><input type="number" min="0" max={fundsAvailableForBonus} step="100" required value={signingBonus} onChange={(event) => setSigningBonus(event.target.value)} aria-label="Signing bonus" /></span></label>
        <label>Agent fee <span className="contract-input-wrap"><b>{formatMoney(0).replace(/[\d.,\s]/g, "")}</b><input type="number" min="0" step="100" required value={agentFee} onChange={event => setAgentFee(event.target.value)} aria-label="Agent fee" /></span></label>
        <div className={"contract-budget-note " + (proposedWages > club.wageBudget ? "over-budget" : "within-budget")}><span>Weekly squad wages after signing</span><strong>{formatMoney(proposedWages, true)} <i>/ {formatMoney(club.wageBudget, true)} budget</i></strong></div>
        {attached && !preContract && <div className="transfer-payment-terms">
          <label>Pay upfront<select value={upfrontPercent} onChange={(event) => { setUpfrontPercent(event.target.value); setInstallments(event.target.value === "100" ? "0" : "3"); }} aria-label="Upfront transfer fee percentage"><option value="100">100% upfront</option><option value="75">75% upfront</option><option value="50">50% upfront</option><option value="25">25% upfront</option><option value="0">No upfront payment</option></select></label>
          <label>Monthly instalments<select value={installments} disabled={deferredValue === 0} onChange={(event) => setInstallments(event.target.value)} aria-label="Monthly transfer instalments"><option value="0">No instalments</option><option value="3">3 months</option><option value="6">6 months</option><option value="9">9 months</option><option value="12">12 months</option></select></label>
          <p>{deferredValue > 0 ? `${formatMoney(upfrontValue, true)} due now · ${formatMoney(deferredValue, true)} deferred. The full fee uses the transfer budget.` : `${formatMoney(feeValue, true)} due on completion.`}</p>
          {paymentRows.length > 0 && <details><summary>Payment dates and amounts</summary><ul>{paymentRows.map(row => <li key={row.date}>{row.date} · {formatMoney(row.amount, true)}</li>)}</ul></details>}
          {(existingCash.payments > 0 || existingCash.receipts > 0) && <p>Existing next-year transfer commitments · {formatMoney(existingCash.payments, true)} payable · {formatMoney(existingCash.receipts, true)} receivable.</p>}
          <TransferBonusEditor value={performanceBonuses} onChange={setPerformanceBonuses}/>
          <TransferOfferSummary fee={feeValue} upfrontPercent={Number(upfrontPercent)} instalments={Number(installments)} bonuses={performanceBonuses}/>
          <label>Next Sale Percentage<input type="number" min="0" max="50" step="1" value={sellOnPercent} onChange={event => setSellOnPercent(event.target.value)} /></label>
          <label>Appearance Milestone<input type="number" min="1" max="200" step="1" value={milestoneAppearances} onChange={event => setMilestoneAppearances(event.target.value)} /></label>
          <label>Milestone Fee<input type="number" min="0" max="100000000" step="1" value={milestoneFee} onChange={event => setMilestoneFee(event.target.value)} /></label>
          <p>Conditional fees are paid when the player reaches the appearance milestone or is sold on. The selling club weighs their likelihood.</p>
        </div>}
        {deferredValue > 0 && (Number(installments) < 1 || Math.floor(deferredValue / Number(installments)) < 1) && <p className="contract-budget-warning">Choose at least one monthly instalment for the deferred fee before submitting.</p>}
        {(feeValue > club.transferBudget || upfrontValue + bonusValue + Number(agentFee) > club.balance) && <p className="contract-budget-warning">This offer exceeds the club’s available transfer funds. Lower the fee or signing bonus to continue.</p>}
        {proposedWages > club.wageBudget && <p className="contract-budget-warning">The squad would move above its current wage budget. The board will expect that overspend to be managed.</p>}
        {feedback && <div className={"contract-feedback " + (rejected ? "feedback-rejected" : "feedback-countered")}><span className="transfer-feedback-icon">{rejected ? <X size={15} /> : <TrendingUp size={15} />}</span><span>{feedback}</span></div>}
        <footer className="contract-modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Close talks</button><button type="submit" className="button button-primary" disabled={!canSubmit || !demand}>{preContract ? player.contractYears <= 0 || !player.clubId ? "Offer contract" : "Offer pre-contract" : attached ? "Submit transfer offer" : "Offer contract"} <ArrowRightLeft size={15} /></button></footer>
      </form>
    </section>
  </div>;
}
