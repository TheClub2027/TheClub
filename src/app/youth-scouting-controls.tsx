"use client";
import { developmentOpinion } from "@/lib/development-opinion";

import { getYouthGuardianConsent, getYouthRegistrationEligibility, getYouthScoutingHistory, requestYouthGuardianConsent } from "@/lib/game";
import type { Career } from "@/lib/game";

export function YouthGuardianAction({ career, playerId, setCareer }: { career: Career; playerId: string; setCareer: (career: Career) => void }) {
  const consent = getYouthGuardianConsent(career, playerId);
  const eligibility = getYouthRegistrationEligibility(career, playerId);
  if (!eligibility.fee || career.unemployed || career.ownershipCareer) return null;
  if (!consent && !eligibility.reason.startsWith("Guardian consent")) return null;
  return <div className="youth-consent-control">
    {consent ? <small role="status">Guardian consent · {consent.status}{consent.status === "Pending" ? ` · due ${consent.decisionDate}` : ""}</small>
      : <button type="button" className="button button-secondary button-small" onClick={() => setCareer(requestYouthGuardianConsent(career, playerId))}>Request guardian consent</button>}
  </div>;
}

export function YouthScoutingTimeline({ career, playerId }: { career: Career; playerId: string }) {
  const history = getYouthScoutingHistory(career, playerId);
  if (!history.length) return null;
  return <section className="profile-data-panel youth-scouting-timeline">
    <div className="profile-section-heading"><div><p className="eyebrow">RECRUITMENT FILE</p><h3>Youth scouting history</h3></div><span>{history.length} REPORTS</span></div>
    <p>These are dated scout estimates. Reassess shortlisted prospects to follow their development.</p>
    {history.map(item => <div className="profile-history-row" key={item.reportId ?? item.date}><i /><div><strong>{item.date}</strong><small>Season {item.season} · confidence {item.confidence}%</small></div><span>Est. ability {item.estimatedAbility}<br />{developmentOpinion(item.estimatedPotential, item.confidence)}</span></div>)}
  </section>;
}
