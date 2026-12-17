"use client";

import { getDressingRoomConnections, type Career } from "@/lib/game";

export function DressingRoomNetwork({ career }: { career: Career }) {
  const links = getDressingRoomConnections(career);
  return <section className="dressing-room-network" aria-label="Dressing room relationships">
    <div><p className="eyebrow">PLAYER RELATIONSHIPS</p><h3>Squad connections</h3>
      <p>Connections evolve through shared training and individual personalities.</p></div>
    {(["Friend", "Mentor", "Rival"] as const).map(type => {
      const group = links.filter(link => link.type === type);
      return <details key={type} open={type === "Friend"}><summary>{type === "Friend" ? "Friendships" : type === "Mentor" ? "Mentoring" : "Rivalries"} <span>{group.length}</span></summary>
        {group.length ? group.map(link => <div className="network-row" key={link.playerId + link.linkedPlayerId + link.type}>
          <span>{link.firstName} · {link.secondName}</span><b>{Math.round(link.strength)}%</b>
          <i><em style={{ width: `${link.strength}%` }} /></i>
        </div>) : <p>No connections recorded yet.</p>}
      </details>;
    })}
  </section>;
}
