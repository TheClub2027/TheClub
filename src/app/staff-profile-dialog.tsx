"use client";
import { useEffect } from "react";
import type { StaffMember } from "@/lib/world-staff-database";
import { StaffPortrait } from "./player-portrait";

export default function StaffProfileDialog({ person, onClose }: { person: StaffMember; onClose: () => void }) {
  useEffect(() => { const handle = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", handle); return () => window.removeEventListener("keydown", handle); }, [onClose]);
  const attributes = [["Coaching", "coaching"], ["Tactical knowledge", "tacticalKnowledge"], ["Man management", "manManagement"], ["Judging ability", "judgingAbility"], ["Judging potential", "judgingPotential"], ["Fitness", "fitness"], ["Physiotherapy", "physiotherapy"], ["Scouting", "scouting"], ["Negotiation", "negotiation"], ["Youth development", "youthDevelopment"]] as const;
  return <div className="staff-profile-backdrop" onClick={onClose}><section className="staff-profile-dialog" role="dialog" aria-modal="true" aria-label={`${person.name} staff profile`} onClick={e => e.stopPropagation()}><header><StaffPortrait id={person.id} name={person.name} age={person.age} sourcePlayerId={person.formerPlayerId} size="large"/><div><small>STAFF PROFILE</small><h2>{person.name}</h2><p>{person.role} · {person.age} years · {person.nationality}</p></div><b>{person.ability}<small>OVERALL</small></b><button type="button" aria-label="Close staff profile" onClick={onClose}>×</button></header><p>{person.focus} · {person.experience} years of experience · £{person.wage.toLocaleString("en-GB")}/week</p><h3>Professional attributes</h3><div className="staff-attribute-grid">{attributes.map(([label, key]) => { const value = person.attributes?.[key] ?? person.ability; return <div key={key}><span>{label}</span><strong>{value}</strong><i><b style={{ width: `${value}%` }}/></i></div>; })}</div></section></div>;
}
