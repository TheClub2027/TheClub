import type { Career, Club } from "./game";

/** Translate a club's established identity into practical board priorities. */
export function getClubDirection(career: Career, clubId = career.clubId) {
  const club = career.clubs.find(c => c.id === clubId);
  if (!club?.dna) return null;
  const dna = club.dna;
  const priorities = [
    { title: "Football identity", value: dna.tacticalIdentity, measure: `${club.tacticalFamiliarity ?? 55}/100 tactical familiarity`, action: "Review tactics and training" },
    { title: "Recruitment", value: dna.recruitmentPolicy, measure: `£${club.transferBudget.toLocaleString("en-GB")} available`, action: "Set recruitment priorities" },
    { title: "Academy", value: dna.academyTradition, measure: `Level ${club.academyLevel}/20`, action: "Review youth development" },
    { title: "Supporters", value: dna.supporterIdentity, measure: `${club.supporterConfidence}/100 confidence`, action: "Review supporter relations" },
    { title: "Spending", value: dna.spendingPolicy, measure: `£${club.balance.toLocaleString("en-GB")} cash balance`, action: "Review financial forecasts" },
  ];
  return { strength: dna.identityStrength, preferredManager: dna.preferredManager, priorities };
}
