import type { Stadium } from "@/lib/game";
import { constructionPaymentSchedule, forecastConstructionPayments, getConstructionFinance } from "@/lib/stadium-finance";
import { getStadiumWorkSchedule } from "@/lib/stadium-construction-plan";

export default function StadiumWorkSchedule({ stadium, project, today, proposed = false }: {
  stadium: Stadium; project: NonNullable<Stadium["project"]>; today: string; proposed?: boolean;
}) {
  const schedule = getStadiumWorkSchedule(stadium, project);
  const finance = getConstructionFinance(project);
  const payments = constructionPaymentSchedule(finance.total);
  const forecast = forecastConstructionPayments(project, [], today);
  let unpaidIndex = 0;
  const milestones = payments.map((payment, index) => {
    const paid = finance.paid >= payments.slice(0, index + 1).reduce((n, p) => n + p.amount, 0);
    return paid ? "Paid" : index === 0 ? "On approval" : forecast[unpaidIndex++]?.date ?? "Upcoming";
  });
  if (!schedule) return null;
  return <section className="stadium-work-schedule" aria-label="Stand construction schedule">
    <header><div><small>CONSTRUCTION SEQUENCING</small><strong>{proposed ? "Proposed stand programme" : "Live stand programme"}</strong></div>
      <span>{schedule.total} weeks</span></header>
    <div className="construction-payment-plan"><strong>Funding schedule</strong><small>{proposed ? "30% on commissioning · 40% halfway · 30% at handover" : `£${finance.paid.toLocaleString("en-GB")} paid · £${Math.max(0, finance.total - finance.paid).toLocaleString("en-GB")} outstanding`}</small>
      {payments.map((payment, index) => <div key={payment.label}><span>{payment.label}</span><b>£{payment.amount.toLocaleString("en-GB")}</b><small>{proposed ? ["On approval", "Halfway", "Handover"][index] : milestones[index]}</small></div>)}
      {!proposed && finance.stalled && <p role="status">Work paused pending the next payment. Restore club funds to resume.</p>}
      {proposed && <p>The board requires the full quote to be affordable. Cash is paid at the milestones shown.</p>}
    </div>
    {schedule.separateGround ? <p>The new ground is built on a separate site. The current stadium stays available.</p>
      : schedule.rows.length ? <>
        <p>Indicative sequence. Seating restrictions move between stands as work progresses.</p>
        <div className="work-schedule-rows">{schedule.rows.map(row => <article key={row.side}>
          <div><strong>{row.side[0].toUpperCase() + row.side.slice(1)} stand</strong><small>{row.work.join(" · ")}</small></div>
          <div className="work-schedule-track" aria-label={`Weeks ${row.firstMatchday} to ${row.lastMatchday}`}>
            <span style={{ left: `${row.start * 100}%`, width: `${(row.end - row.start) * 100}%` }} />
            {!proposed && <i style={{ left: `${schedule.progress * 100}%` }} />}
          </div>
          <div><strong>{proposed ? `Wk ${row.firstMatchday}–${row.lastMatchday}` : row.status}</strong>
            <small>{proposed ? `Up to ${row.peakClosedSeats.toLocaleString("en-GB")} seats closed` : `${row.closedSeats.toLocaleString("en-GB")} seats closed now`}</small></div>
        </article>)}</div>
      </> : <p>No stand closures are scheduled for this project.</p>}
  </section>;
}
