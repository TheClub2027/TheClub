"use client";

import { useState } from "react";
import { getCalendarDate, negotiateIncomingTransferBid, resolveClubTransferBid, formatMoney } from "@/lib/game";
import type { Career } from "@/lib/game";

export default function IncomingTransferNegotiation({ career, offerId, setCareer, onClose }: {
  career: Career; offerId: string; setCareer: (career: Career) => void; onClose: () => void;
}) {
  const offer = career.incomingTransferOffers?.find(item => item.id === offerId && item.status === "Pending");
  const [fee, setFee] = useState(String(offer?.fee ?? 0));
  const [sellOn, setSellOn] = useState(String(offer?.terms?.sellOnPercent ?? 0));
  const [appearances, setAppearances] = useState(String(offer?.terms?.milestoneAppearances ?? 20));
  const [milestone, setMilestone] = useState(String(offer?.terms?.milestoneFee ?? 0));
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
      <form className="contract-offer-form" onSubmit={event => {
        event.preventDefault();
        const result = negotiateIncomingTransferBid(career, offerId, { fee: Number(fee), sellOnPercent: Number(sellOn), milestoneAppearances: Number(appearances), milestoneFee: Number(milestone) });
        if (result.career !== career) setCareer(result.career);
        setMessage(result.message);
      }}>
        <label>Upfront fee<input type="number" min="1" step="1" required value={fee} onChange={event => setFee(event.target.value)} /></label>
        <label>Percentage of next sale<input type="number" min="0" max="50" step="1" required value={sellOn} onChange={event => setSellOn(event.target.value)} /></label>
        <label>Appearance milestone<input type="number" min="1" max="200" step="1" required value={appearances} onChange={event => setAppearances(event.target.value)} /></label>
        <label>Milestone fee<input type="number" min="0" step="1" required value={milestone} onChange={event => setMilestone(event.target.value)} /></label>
        <button className="button button-secondary" type="submit">Negotiate terms</button>
      </form>
      {message && <p role="status">{message}</p>}
      <div className="inbox-choice-actions"><button className="button button-secondary" onClick={() => decide("Reject")}>Reject</button><button className="button button-primary" onClick={() => decide("Accept")}>Accept current offer</button></div>
    </section>
  </div>;
}
