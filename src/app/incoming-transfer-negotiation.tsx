"use client";

import { useState } from "react";
import { TransferBonusEditor } from "./transfer-bonus-editor";
import { TransferOfferSummary } from "./transfer-offer-summary";
import type { TransferPerformanceBonus } from "@/lib/transfer-performance-clauses";
import { getCalendarDate, negotiateIncomingTransferBid, resolveClubTransferBid, formatMoney } from "@/lib/game";
import type { Career } from "@/lib/game";

export default function IncomingTransferNegotiation({ career, offerId, setCareer, onClose }: {
  career: Career; offerId: string; setCareer: (career: Career) => void; onClose: () => void;
}) {
  const offer = career.incomingTransferOffers?.find(item => item.id === offerId && item.status === "Pending");
  const [upfrontPercent, setUpfrontPercent] = useState(String(offer?.terms?.upfrontPercent ?? 100));
  const [installments, setInstallments] = useState(String(offer?.terms?.installments ?? 0));
  const [fee, setFee] = useState(String(offer?.fee ?? 0));
  const [sellOn, setSellOn] = useState(String(offer?.terms?.sellOnPercent ?? 0));
  const [appearances, setAppearances] = useState(String(offer?.terms?.milestoneAppearances ?? 20));
  const [milestone, setMilestone] = useState(String(offer?.terms?.milestoneFee ?? 0));
  const [bonuses, setBonuses] = useState<TransferPerformanceBonus[]>(offer?.terms?.performanceBonuses ?? []);
  const [message, setMessage] = useState("");
  if (!offer || offer.expiresDate < getCalendarDate(career)) return null;
  const player = career.players.find(item => item.id === offer.playerId);
  const buyer = career.clubs.find(item => item.id === offer.bidderClubId);
  const decide = (decision: "Accept" | "Reject") => {
    const next = resolveClubTransferBid(career, offerId, decision);
    if (next === career) { setMessage("The deal cannot be completed. Check squad cover and the buying club's finances."); return; }
    setCareer(next); onClose();
  };
  return <div className="contract-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="contract-modal transfer-modal" role="dialog" aria-modal="true" aria-labelledby="incoming-title">
      <header className="contract-modal-heading"><div><p className="eyebrow">INCOMING TRANSFER OFFER</p><h2 id="incoming-title">{player?.name ?? "Player"}</h2><span>{buyer?.name} · Current offer {formatMoney(offer.fee)}</span></div><button type="button" className="contract-modal-close" aria-label="Close" onClick={onClose}>×</button></header>
      {(career.incomingTransferOffers ?? []).some(b => b.id !== offer.id && b.playerId === offer.playerId && b.status === "Pending" && b.expiresDate >= getCalendarDate(career)) &&
        <div className="jobs-note"><strong>Competing offers</strong>{(career.incomingTransferOffers ?? []).filter(b => b.id !== offer.id && b.playerId === offer.playerId && b.status === "Pending" && b.expiresDate >= getCalendarDate(career)).map(b =>
          <p key={b.id}>{career.clubs.find(c => c.id === b.bidderClubId)?.name ?? "Other club"} · {formatMoney(b.fee)} · expires {b.expiresDate}</p>)}
          <small>Accepting one offer closes the others.</small></div>}
      <form className="contract-offer-form" onSubmit={event => {
        event.preventDefault();
        const result = negotiateIncomingTransferBid(career, offerId, { upfrontPercent: Number(upfrontPercent), installments: Number(installments), performanceBonuses: bonuses, fee: Number(fee), sellOnPercent: Number(sellOn), milestoneAppearances: Number(appearances), milestoneFee: Number(milestone) });
        if (result.career !== career) setCareer(result.career);
        setMessage(result.message);
      }}>
        <label>Total transfer fee<input type="number" min="1" step="1" required value={fee} onChange={event => setFee(event.target.value)} /></label>
        <label>Upfront percentage<input type="number" min="0" max="100" required value={upfrontPercent} onChange={e => { setUpfrontPercent(e.target.value); setInstallments(Number(e.target.value) === 100 ? "0" : "3"); }}/></label>
        <label>Monthly instalments<input type="number" min="0" max="12" required value={installments} onChange={e => setInstallments(e.target.value)}/></label>
        <label>Percentage of next sale<input type="number" min="0" max="50" step="1" required value={sellOn} onChange={event => setSellOn(event.target.value)} /></label>
        <label>Appearance milestone<input type="number" min="1" max="200" step="1" required value={appearances} onChange={event => setAppearances(event.target.value)} /></label>
        <label>Milestone fee<input type="number" min="0" step="1" required value={milestone} onChange={event => setMilestone(event.target.value)} /></label>
        <TransferBonusEditor value={bonuses} onChange={setBonuses}/>
        <TransferOfferSummary fee={Number(fee)} upfrontPercent={Number(upfrontPercent)} instalments={Number(installments)} bonuses={bonuses}/>
        <button className="button button-secondary" type="submit">Negotiate terms</button>
      </form>
      {message && <p role="status">{message}</p>}
      <div className="inbox-choice-actions"><button className="button button-secondary" onClick={() => decide("Reject")}>Reject</button><button className="button button-primary" onClick={() => decide("Accept")}>Accept current offer</button></div>
    </section>
  </div>;
}
