import type { Stadium } from "./game";
import { defaultStandDesigns, defaultStandRoofs, type StandSide } from "./stadium-designs";
import { estimateStandSeats, includeCornerPlaces, IMPACT_SIDES } from "./stadium-design-impact";

type Project = NonNullable<Stadium["project"]>;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Indicative sequencing. Existing grounds stay open while work moves between stands. */
export function getStadiumWorkSchedule(stadium: Stadium, project: Project | null = stadium.project) {
  if (!project) return null;
  // Older saves may omit totalWeeks. Recover the original quote duration
  // so their progress continues to advance after loading.
  const total = Math.max(1, project.totalWeeks ?? Math.max(2, Math.ceil(project.cost / 850_000), project.weeksLeft));
  const elapsed = clamp(project.progressDays === undefined ? total - project.weeksLeft : project.progressDays / 7, 0, total);
  const progress = elapsed / total;
  if (project.name.startsWith("New stadium ·")) {
    return { total, elapsed, progress, separateGround: true, rows: [], closedSeats: 0 };
  }
  const designs = stadium.standDesigns ?? defaultStandDesigns(stadium.architecture);
  const roofs = stadium.standRoofs ?? defaultStandRoofs(stadium.roof);
  const seats = stadium.standCapacities ? includeCornerPlaces(stadium.capacity, stadium.standCapacities) : estimateStandSeats(stadium.capacity, stadium.standTiers ?? {
    north: stadium.tiers, east: stadium.tiers, south: stadium.tiers, west: stadium.tiers
  }, designs);
  const changed = IMPACT_SIDES.flatMap(side => {
    const u = project.upgrades;
    const work = [
      ...(u.standTiers?.[side] !== undefined && u.standTiers[side] !== (stadium.standTiers?.[side] ?? stadium.tiers) ? ["Tier works"] : []),
      ...(u.standDesigns?.[side] !== undefined && u.standDesigns[side] !== designs[side] ? ["Stand rebuild"] : []),
      ...(u.standCapacities?.[side] !== undefined && u.standCapacities[side] !== (stadium.standCapacities?.[side] ?? seats[side]) ? ["Capacity works"] : []),
      ...(u.standRoofs?.[side] !== undefined && u.standRoofs[side] !== roofs[side] ? ["Roof works"] : [])
    ];
    return work.length ? [{ side, work, seats: seats[side] }] : [];
  });
  // Allow a common preparation and inspection window. Each affected stand has
  // its own work window, weighted by the amount of work specified.
  const weights = changed.map(row => row.work.length);
  const weightTotal = weights.reduce((a, b) => a + b, 0);
  let cursor = .1;
  const rows = changed.map((row, i) => {
    const start = cursor;
    const end = i === changed.length - 1 ? .9 : start + .8 * weights[i] / weightTotal;
    cursor = end;
    const local = clamp((progress - start) / (end - start), 0, 1);
    const closureShare = local < .2 ? .35 * local / .2
      : local < .4 ? .35 + .45 * (local - .2) / .2
      : local < .85 ? .8 : .8 * (1 - local) / .15;
    const status = progress >= end ? "Complete" : progress >= start ? "In progress" : "Upcoming";
    return { ...row, side: row.side as StandSide, start, end, status,
      firstMatchday: Math.min(total, Math.floor(start * total) + 1),
      lastMatchday: Math.max(1, Math.ceil(end * total)),
      closedSeats: status === "In progress" ? Math.round(row.seats * closureShare) : 0,
      peakClosedSeats: Math.round(row.seats * .8) };
  });
  return { total, elapsed, progress, separateGround: false, rows,
    closedSeats: rows.reduce((sum, row) => sum + row.closedSeats, 0) };
}
