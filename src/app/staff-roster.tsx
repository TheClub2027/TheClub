"use client";
import { useState } from "react";
import { BriefcaseBusiness, ChevronDown, GraduationCap, HeartPulse, Search, Shield, Users, Dumbbell } from "lucide-react";
import { getClub, getClubResponsibilities, getStaffCapacity, setClubResponsibility, type Career } from "@/lib/game";
import type { StaffMember, StaffRole } from "@/lib/world-staff-database";
import { staffMoraleAdjustment } from "@/lib/football-stakeholders";
import { StaffPortrait } from "./player-portrait";
import StaffProfileDialog from "./staff-profile-dialog";
const groups: { title: string; description: string; icon: typeof Users; roles: StaffRole[] }[] = [
  { title:"Football leadership", description:"Club direction and first-team leadership", icon:Shield, roles:["Sporting Director","Technical Director","First-Team Manager","Assistant Manager"] },
  { title:"First-team coaching", description:"Specialist training and match preparation", icon:Dumbbell, roles:["First-Team Coach","Defending Coach","Attacking Coach","Midfield Coach","Possession Coach","Counter-Attack Coach","Pressing Coach","Goalkeeping Coach","Fitness Coach"] },
  { title:"Recruitment & analysis", description:"Scouting, recruitment and performance analysis", icon:Search, roles:["Head of Recruitment","Head Scout","Scout","Recruitment Analyst","Data Analyst"] },
  { title:"Medical & performance", description:"Treatment, rehabilitation and workload", icon:HeartPulse, roles:["Head Physio","Physio","Sports Scientist"] },
  { title:"Reserve team", description:"Reserve squad leadership and coaching", icon:Users, roles:["Reserve Team Manager","Reserve Assistant Manager","Youth Coach"] },
  { title:"Under 21s", description:"Senior transition and development", icon:GraduationCap, roles:["U21 Manager","U21 Assistant Manager","U21 Coach"] },
  { title:"Under 18s & academy", description:"Youth pathway and scholarship development", icon:GraduationCap, roles:["Academy Director","Youth Team Manager","U18 Manager","U18 Assistant Manager","U18 Coach"] }
];
export default function StaffRoster({ career, setCareer, recruit, renew, release, request }: {
  career: Career; setCareer: (c: Career) => void; recruit: (r: StaffRole, replace?: boolean) => void;
  renew: (p: StaffMember) => void; release: (id: string, name: string) => void; request: (r: StaffRole) => void;
}) {
  const [open, setOpen] = useState<string[]>(["Football leadership","First-team coaching"]);
  const [personId, setPersonId] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const club = getClub(career);
  const people = [...(club.staff ?? []), ...(club.board ?? [])];
  const duties = getClubResponsibilities(career);
  const toggle = (title: string) => setOpen(current => current.includes(title) ? current.filter(t => t !== title) : [...current,title]);
  return <div className="staff-roster-desk">
    {groups.map(group => {
      const Icon = group.icon;
      const capacities = group.roles.filter(r => r !== "First-Team Manager").map(r => getStaffCapacity(club,r));
      const filled = capacities.reduce((n,c) => n+c.filled,0), limit = capacities.reduce((n,c) => n+c.limit,0);
      return <section key={group.title} className="staff-roster-group">
        <button type="button" className="staff-roster-group-head" aria-expanded={open.includes(group.title)} onClick={() => toggle(group.title)}>
          <Icon size={18}/><span><strong>{group.title}</strong><small>{group.description}</small></span><b>{filled}/{limit} filled</b><ChevronDown size={16} className={open.includes(group.title) ? "turned" : ""}/>
        </button>
        {open.includes(group.title) && <div className="staff-roster-roles">{group.roles.map(role => {
          if (role === "First-Team Manager") return <div className="staff-roster-role" key={role}><div className="staff-roster-role-title"><strong>First-team manager</strong><small>Current manager</small></div><div className="staff-roster-role-content"><div className="staff-roster-person"><StaffPortrait id={career.id} name={career.manager} age={45}/><span>{career.manager}</span><b>{career.managerReputation}</b><small>Current manager</small></div></div></div>;
          const capacity = getStaffCapacity(club,role);
          const members = people.filter(p => p.role === role);
          return <div className="staff-roster-role" key={role}>
            <div className="staff-roster-role-title"><strong>{role === "Sporting Director" ? "Director of Football" : role}</strong><small>{capacity.filled}/{capacity.limit} slots</small></div>
            <div className="staff-roster-role-content">
            {members.map(p => <div key={p.id}>
              <div className="staff-roster-person"><StaffPortrait id={p.id} name={p.name} age={p.age} sourcePlayerId={p.formerPlayerId} className="people-person-avatar"/><button type="button" className="staff-profile-link" onClick={() => setProfileId(p.id)}>{p.name}</button><b title="Staff ability">{p.ability}</b>
                <button type="button" className="staff-duty-button" aria-expanded={personId === p.id} onClick={() => setPersonId(personId === p.id ? null : p.id)}><BriefcaseBusiness size={13}/> Roles and responsibilities</button>
              </div>
              {personId === p.id && <div className="staff-duty-panel"><strong>{p.name} · Responsibilities</strong><p>Morale {p.morale ?? 65}/100 · Effective ability adjustment {staffMoraleAdjustment(p.morale) > 0 ? "+" : ""}{staffMoraleAdjustment(p.morale)}. Workload and qualifications also affect delegated duties.</p><p>Tick a duty to make this person its lead. Use the selector to reassign it.</p>
                {duties.filter(d => d.options.some(o => o.id === p.id)).map(d => <div className="staff-duty-row" key={d.id}>
                  <label><input type="checkbox" checked={d.assigned?.id === p.id} onChange={e => setCareer(setClubResponsibility(career,d.id,e.target.checked ? p.id : null))}/><span>{d.title}<small>{d.brief}</small></span></label>
                  <select aria-label={"Reassign " + d.title} value={d.assigned?.id ?? ""} onChange={e => setCareer(setClubResponsibility(career,d.id,e.target.value || null))}><option value="">Manager / unassigned</option>{d.options.map(o => <option key={o.id} value={o.id}>{o.name} · {o.role}</option>)}</select>
                </div>)}
                {!duties.some(d => d.options.some(o => o.id === p.id)) && <p>No delegatable duties are currently available for this role.</p>}
                <div className="staff-duty-actions"><button onClick={() => renew(p)}>Renew contract</button><button onClick={() => release(p.id,p.name)}>Release</button></div>
              </div>}
            </div>)}
            {capacity.vacant > 0 && <div className="staff-vacancy"><span>{capacity.vacant} vacant {capacity.vacant === 1 ? "slot" : "slots"}</span><button onClick={() => recruit(role)}>Recruit</button></div>}
            <div className="staff-duty-actions">{capacity.filled > 0 && <button onClick={() => recruit(role,true)}>Find replacement</button>}{role !== "Sporting Director" && <button onClick={() => request(role)}>Request places</button>}</div>
            </div>
          </div>;
        })}</div>}
      </section>;
    })}
    {profileId && people.find(p => p.id === profileId) && <StaffProfileDialog person={people.find(p => p.id === profileId)!} onClose={() => setProfileId(null)} />}
  </div>;
}
