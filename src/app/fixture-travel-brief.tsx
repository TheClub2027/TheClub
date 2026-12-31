"use client";
import { useState } from "react";
import { awayTravelOperatingCosts, type Career } from "@/lib/game";
import { getSeasonPlan } from "@/lib/season-planning";

export default function FixtureTravelBrief({ career }: { career: Career }) {
  const [open, setOpen] = useState(false);
  const fixtures = getSeasonPlan(career).fixtures;
  const money = (v: number) => "£" + Math.round(v).toLocaleString("en-GB");
  return <section className="panel card-pad fixture-travel-brief">
    <button type="button" className="button button-secondary" aria-expanded={open} onClick={() => setOpen(!open)}>Travel &amp; congestion</button>
    {open && <><p>Rest days exclude match dates. Away costs estimate the travelling party and accommodation using the game’s travel model.</p>
      {fixtures.length ? <table className="tactical-compare"><thead><tr><th>Date</th><th>Opponent</th><th>Rest days</th><th>Travel</th><th>Accommodation</th></tr></thead><tbody>
        {fixtures.map(f => { const cost = f.home ? null : awayTravelOperatingCosts(career, career.clubId, f.homeClubId);
          return <tr key={f.id}><td>{f.date}</td><th>{f.opponent}</th><td>{f.restDays ?? "—"}</td><td>{cost ? money(cost.travel) : "Home"}</td><td>{cost ? money(cost.accommodation) : "—"}</td></tr>; })}
      </tbody></table> : <p>No upcoming fixtures scheduled.</p>}</>}
  </section>;
}
