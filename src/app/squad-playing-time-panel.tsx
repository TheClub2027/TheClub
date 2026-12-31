import type { Player } from "@/lib/game";
import type { PlayingTimeReview } from "@/lib/squad-playing-time";

export function PlayerPlayingTime({ review }: { review?: PlayingTimeReview }) {
  if (!review) return null;
  return <section className="profile-data-panel playing-time-panel">
    <div className="profile-section-heading"><div><p className="eyebrow">SQUAD ROLE</p><h3>Playing time</h3></div><span>{review.status}</span></div>
    <div className="profile-stat-grid">
      <div><strong>{review.matches ? Math.round(review.share * 100) + "%" : "—"}</strong><span>Minutes share</span></div>
      <div><strong>{Math.round(review.target * 100)}%</strong><span>Role target</span></div>
      <div><strong>{review.starts} / {review.matches}</strong><span>Starts / eligible matches</span></div>
    </div>
    <small>Last six recorded competitive opportunities · {review.substituteAppearances} substitute appearances · {review.minutes} minutes. {review.status === "Insufficient evidence" ? "Three eligible matches are needed for an assessment." : "Injuries, suspensions and approved leave are excluded."}</small>
  </section>;
}

export function SquadPlayingTime({ players, reviews, onPlayer }: {
  players: readonly Player[]; reviews: ReadonlyMap<string, PlayingTimeReview>; onPlayer: (id: string) => void;
}) {
  const rows = players.filter(p => !p.retired && (!p.squadLevel || p.squadLevel === "First team"))
    .map(player => ({ player, review: reviews.get(player.id)! })).filter(row => row.review)
    .sort((a, b) => Number(b.review.status === "Below expectation") - Number(a.review.status === "Below expectation") || b.review.target - a.review.target);
  return <section className="panel squad-workspace-panel playing-time-panel">
    <div className="profile-section-heading"><div><p className="eyebrow">SQUAD MANAGEMENT</p><h2>Playing time review</h2></div></div>
    <p>Compare agreed roles with minutes over the last six eligible competitive matches.</p>
    <div className="playing-time-table"><table><thead><tr><th>Player</th><th>Role</th><th>Starts</th><th>Subs</th><th>Minutes</th><th>Share / target</th><th>Assessment</th></tr></thead>
      <tbody>{rows.map(({ player, review }) => <tr key={player.id}><td><button className="player-profile-link" onClick={() => onPlayer(player.id)}>{player.name}</button></td>
        <td>{review.role}</td><td>{review.starts}</td><td>{review.substituteAppearances}</td><td>{review.minutes}</td>
        <td>{review.matches ? Math.round(review.share * 100) + "%" : "—"} / {Math.round(review.target * 100)}%</td>
        <td className={review.status === "Below expectation" ? "playing-time-warning" : ""}>{review.status}</td></tr>)}</tbody></table></div>
  </section>;
}
