import type { Stadium } from "./game";
import { defaultStandDesigns } from "./stadium-designs";
import { estimateStandSeats, includeCornerPlaces, IMPACT_SIDES } from "./stadium-design-impact";
import { getStadiumWorkSchedule } from "./stadium-construction-plan";

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Indicative entry planning, not a certified safety calculation. Assumes a
 * 30-minute peak with 55% of spectators arriving during that period. */
export function getStadiumEntryPlan(stadium: Stadium, expectedAttendance = stadium.capacity) {
  const tiers = stadium.standTiers ?? { north: stadium.tiers, east: stadium.tiers, south: stadium.tiers, west: stadium.tiers };
  const designs = stadium.standDesigns ?? defaultStandDesigns(stadium.architecture);
  const seats = stadium.standCapacities ? includeCornerPlaces(stadium.capacity, stadium.standCapacities) : estimateStandSeats(stadium.capacity, tiers, designs);
  const work = getStadiumWorkSchedule(stadium);
  const security = clamp(stadium.securityLevel ?? 1, 0, 5);
  const concourse = clamp(stadium.concourseLevel ?? 1, 0, 5);
  const roads = clamp(stadium.siteRoadLevel ?? 0, 0, 5);
  const peakMinutes = 30, peakShare = .55;
  const seatsPerLane = 500;
  const peoplePerLaneMinute = 10 + security * .8;
  // Wider approaches are built for larger grounds. Concourse upgrades add
  // lanes rather than increasing the number of seats served by each lane.
  const crossingWidth = (3.5 + roads * 1.1) * clamp(Math.sqrt(Math.max(5000, stadium.capacity) / 20000), .85, 2.2);
  const crossingPerStand = Math.floor(crossingWidth * (32 + roads * 2) * peakMinutes);
  const stands = IMPACT_SIDES.map(side => {
    const closed = work?.rows.find(row => row.side === side)?.closedSeats ?? 0;
    const available = Math.max(0, seats[side] - closed);
    const baseLanes = available ? Math.max(1, Math.ceil(available / seatsPerLane)) : 0;
    const lanes = baseLanes + Math.floor(baseLanes * concourse * .12);
    const peakThroughput = Math.floor(lanes * peoplePerLaneMinute * peakMinutes);
    return { side, seats: available, lanes, peakThroughput, crossingThroughput: available ? crossingPerStand : 0 };
  });
  const totalSeats = stands.reduce((n, s) => n + s.seats, 0);
  const lanes = stands.reduce((n, s) => n + s.lanes, 0);
  const turnstileThroughput = stands.reduce((n, s) => n + s.peakThroughput, 0);
  // Four approaches cross the perimeter service road. Better road works
  // provide wider protected crossings and reduce conflict with vehicles.
  const crossingThroughput = stands.reduce((n, s) => n + s.crossingThroughput, 0);
  // Each stand has its own approach. Spare capacity at one entrance cannot
  // automatically clear a queue at another stand.
  const entryLimit = stands.reduce((n, s) => n + Math.min(s.seats, Math.floor(Math.min(s.peakThroughput, s.crossingThroughput) / peakShare)), 0);
  const demand = Math.max(0, Math.min(totalSeats, expectedAttendance));
  const peakDemand = Math.ceil(demand * peakShare);
  const standForecasts = stands.map(s => {
    const demand = Math.ceil(peakDemand * (totalSeats ? s.seats / totalSeats : 0));
    const throughput = Math.min(s.peakThroughput, s.crossingThroughput);
    const queue = Math.max(0, demand - throughput);
    return { ...s, demand, throughput, queue, constraint: s.peakThroughput < s.crossingThroughput ? "Turnstiles" as const : "Road crossings" as const };
  });
  const queue = standForecasts.reduce((n, s) => n + s.queue, 0);
  const turnstileLoss = stands.reduce((n, s) => n + Math.max(0, s.seats - s.peakThroughput / peakShare), 0);
  const crossingLoss = stands.reduce((n, s) => n + Math.max(0, s.seats - s.crossingThroughput / peakShare), 0);
  const bottleneck = entryLimit >= totalSeats ? "Seating" : turnstileLoss > crossingLoss ? "Turnstiles" : "Road crossings";
  return { stands, standForecasts, lanes, totalSeats, peakMinutes, peakShare, turnstileThroughput, crossingThroughput,
    crossingWidth, entryLimit, peakDemand, queue, bottleneck };
}
