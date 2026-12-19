"use client";

import { getDressingRoomConnections, type Career } from "@/lib/game";
import { assessDressingRoom } from "@/lib/dressing-room-assessment";

export function DressingRoomNetwork({ career }: { career: Career }) {
  const links = getDressingRoomConnections(career);
  return <><section className="dressing-room-dashboard panel card-pad" aria-label="Dressing room indicators">
    <div className="card-heading"><div><p className="eyebrow">FIRST TEAM · DRESSING ROOM</p><h3>Squad mood and wellbeing</h3></div></div>
    <div className="dressing-room-bars">{assessDressingRoom(career).map(item => <div key={item.label}>
      <div><strong>{item.label}</strong><b>{item.value}/100</b></div>
      <span className="dressing-room-bar" role="progressbar" aria-label={item.label} aria-valuenow={item.value} aria-valuemin={0} aria-valuemax={100}><i style={{ width: item.value + "%", background: item.value < 45 ? "#e47870" : item.value < 70 ? "#e1b854" : "#50b99a" }} /></span>
      <small>{item.detail}</small>
    </div>)}</div>
  </section><section className="dressing-room-network" aria-label="Dressing room relationships">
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
  </section></>;
}
