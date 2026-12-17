"use client";

import { useState } from "react";
import { CLUB_BADGE_EMBLEMS, CLUB_BADGE_FIELDS, CLUB_BADGE_SHAPES, getClubBadgeDesign, getPlayerDetailedPositions, type Career, type Club, type ClubBadge, type DetailedPosition, type Player } from "@/lib/game";
import { DETAILED_POSITION_ORDER } from "@/lib/detailed-position-order";
import { STAFF_ROLES, type StaffMember } from "@/lib/world-staff-database";
import { editClubIdentity, editClubStaff, editPlayerPositions, type ClubIdentityEdit } from "@/lib/editor-world-records";

export function PlayerPositionEditor({ career, player, setCareer }: { career: Career; player: Player; setCareer: (career: Career) => void }) {
  const current = getPlayerDetailedPositions(player);
  const [primary, setPrimary] = useState<DetailedPosition>(current[0]?.position ?? "CM");
  const [secondary, setSecondary] = useState<DetailedPosition[]>(current.slice(1).map(p => p.position));
  const [notice, setNotice] = useState("");
  return <details className="editor-attribute-details"><summary><strong>Detailed Positions</strong><span>Preferred and competent roles</span></summary>
    <div className="editor-form-grid"><label>Preferred position<select value={primary} onChange={e => setPrimary(e.target.value as DetailedPosition)}>{DETAILED_POSITION_ORDER.map(p => <option key={p}>{p}</option>)}</select></label>
      {[0, 1, 2].map(index => <label key={index}>Competent position {index + 1}<select value={secondary[index] ?? ""} onChange={e => { const next = [...secondary]; next[index] = e.target.value as DetailedPosition; setSecondary(next); }}><option value="">None</option>{DETAILED_POSITION_ORDER.filter(p => p !== primary).map(p => <option key={p}>{p}</option>)}</select></label>)}
    </div><button className="button button-primary" onClick={() => { try { setCareer(editPlayerPositions(career, player.id, primary, secondary.filter(Boolean))); setNotice("Positions saved."); } catch (e) { setNotice(String(e)); } }}>Save positions</button>
    {notice && <p role="status">{notice}</p>}
  </details>;
}

export function ClubIdentityEditor({ career, club, setCareer }: { career: Career; club: Club; setCareer: (career: Career) => void }) {
  const [draft, setDraft] = useState<ClubIdentityEdit>(() => ({ nickname: club.nickname ?? "", badge: club.badge ?? getClubBadgeDesign(club.id, club.colors, club.foundedYear), rivals: club.rivals ?? [], history: club.history ?? [] }));
  const [notice, setNotice] = useState("");
  const [rival, setRival] = useState("");
  const badge = (patch: Partial<ClubBadge>) => setDraft({ ...draft, badge: { ...draft.badge, ...patch } });
  const history = (index: number, patch: Partial<NonNullable<Club["history"]>[number]>) => setDraft({ ...draft, history: draft.history.map((item, i) => i === index ? { ...item, ...patch } : item) });
  return <section className="panel database-pack-panel"><h2>Club Identity & History</h2>
    <div className="editor-form-grid">
      <label>Nickname<input maxLength={60} value={draft.nickname} onChange={e => setDraft({ ...draft, nickname: e.target.value })} /></label>
      <label>Badge shape<select value={draft.badge.shape} onChange={e => badge({ shape: e.target.value as ClubBadge["shape"] })}>{CLUB_BADGE_SHAPES.map(v => <option key={v}>{v}</option>)}</select></label>
      <label>Badge emblem<select value={draft.badge.emblem} onChange={e => badge({ emblem: e.target.value as ClubBadge["emblem"] })}>{CLUB_BADGE_EMBLEMS.map(v => <option key={v}>{v}</option>)}</select></label>
      <label>Badge pattern<select value={draft.badge.field ?? "vertical"} onChange={e => badge({ field: e.target.value as ClubBadge["field"] })}>{CLUB_BADGE_FIELDS.map(v => <option key={v}>{v}</option>)}</select></label>
      <label>Founded<input type="number" min="1800" max="2100" value={draft.badge.foundingYear} onChange={e => badge({ foundingYear: Number(e.target.value) })} /></label>
      <label>Badge primary colour<input type="color" value={draft.badge.colors[0]} onChange={e => badge({ colors: [e.target.value, draft.badge.colors[1]] })} /></label>
      <label>Badge secondary colour<input type="color" value={draft.badge.colors[1]} onChange={e => badge({ colors: [draft.badge.colors[0], e.target.value] })} /></label>
      <label>Badge accent<input type="color" value={draft.badge.accent ?? "#d9ad51"} onChange={e => badge({ accent: e.target.value })} /></label>
      <label>Rival club<select value={rival} onChange={e => setRival(e.target.value)}><option value="">Select club</option>{career.clubs.filter(c => c.id !== club.id && !draft.rivals.includes(c.id)).map(c => <option key={c.id} value={c.id}>{c.name} · {c.country}</option>)}</select></label>
      <button className="button button-secondary" disabled={!rival} onClick={() => { setDraft({ ...draft, rivals: [...draft.rivals, rival] }); setRival(""); }}>Add rival</button>
    </div>
    {draft.rivals.map(id => <p key={id}>{career.clubs.find(c => c.id === id)?.name ?? id} <button className="button button-secondary" onClick={() => setDraft({ ...draft, rivals: draft.rivals.filter(r => r !== id) })}>Remove</button></p>)}
    <h3>Historical Records</h3>
    {draft.history.map((item, index) => <div className="editor-form-grid" key={index}>
      <label>Year<input type="number" value={item.year} onChange={e => history(index, { year: Number(e.target.value) })} /></label>
      <label>Title<input maxLength={100} value={item.title} onChange={e => history(index, { title: e.target.value })} /></label>
      <label>Detail<input maxLength={1000} value={item.detail} onChange={e => history(index, { detail: e.target.value })} /></label>
      <button className="button button-secondary" onClick={() => setDraft({ ...draft, history: draft.history.filter((_, i) => i !== index) })}>Remove record</button>
    </div>)}
    <div className="game-tools-actions"><button className="button button-secondary" onClick={() => setDraft({ ...draft, history: [...draft.history, { year: 2026, title: "", detail: "" }] })}>Add record</button>
      <button className="button button-primary" onClick={() => { try { setCareer(editClubIdentity(career, club.id, draft)); setNotice("Club identity saved."); } catch (e) { setNotice(String(e)); } }}>Save identity</button></div>
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function StaffEditor({ career, club, setCareer }: { career: Career; club: Club; setCareer: (career: Career) => void }) {
  const members = [...(club.staff ?? []), ...(club.board ?? [])];
  const [id, setId] = useState(members[0]?.id ?? "");
  const [draft, setDraft] = useState<StaffMember | undefined>(members[0]);
  const [notice, setNotice] = useState("");
  return <section className="panel database-pack-panel"><h2>Staff & Managers</h2>
    <div className="editor-form-grid"><label>Staff member<select value={id} onChange={e => { setId(e.target.value); setDraft(members.find(m => m.id === e.target.value)); setNotice(""); }}>{members.map(m => <option key={m.id} value={m.id}>{m.name} · {m.role}</option>)}</select></label></div>
    {draft && <><div className="editor-form-grid">
      <label>Name<input value={draft.name} maxLength={60} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
      <label>Role<select value={draft.role} onChange={e => setDraft({ ...draft, role: e.target.value as StaffMember["role"] })}>{STAFF_ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
      {([['age', 'Age', 18, 85], ['ability', 'Ability', 1, 99], ['wage', 'Weekly wage', 0, 1000000]] as const).map(([key, label, min, max]) => <label key={key}>{label}<input type="number" min={min} max={max} value={draft[key]} onChange={e => setDraft({ ...draft, [key]: Number(e.target.value) })} /></label>)}
      {draft.attributes && Object.entries(draft.attributes).map(([key, value]) => <label key={key}>{key.replace(/([A-Z])/g, " $1")}<input type="number" min="1" max="99" value={value} onChange={e => setDraft({ ...draft, attributes: { ...draft.attributes!, [key]: Number(e.target.value) } })} /></label>)}
    </div><button className="button button-primary" onClick={() => { try { setCareer(editClubStaff(career, club.id, id, draft)); setNotice("Staff record saved."); } catch (e) { setNotice(String(e)); } }}>Save staff</button></>}
    {!members.length && <p>No staff records are available for this club.</p>}{notice && <p role="status">{notice}</p>}
  </section>;
}
