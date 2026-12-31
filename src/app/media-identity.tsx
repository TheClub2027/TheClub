import { getMediaPerson, mediaHash, type MediaPerson } from "@/lib/media-personalities";
import { StaffPortrait } from "./player-portrait";

export function MediaIdentity({ person, outlet }: { person?: MediaPerson | null; outlet: string }) {
  const hash = mediaHash(outlet);
  const colors = ["#216d85", "#6b414f", "#526747", "#715b32", "#415d91", "#705188"];
  const initials = outlet.split(/\s+/).filter(w => !["The", "of", "and"].includes(w)).slice(0, 2).map(w => w[0]).join("");
  return <span style={{display:"inline-flex", alignItems:"center", gap:8}}>
    {person && <StaffPortrait id={"staff-" + (Number(person.id.split("-")[1]) + (person.role === "Pundit" ? 5000 : 0))} name={person.name} size="small"/>}
    <span aria-label={outlet + " logo"} style={{display:"inline-grid", placeItems:"center", width:38, height:32, borderRadius:5,
      background:colors[hash % colors.length], color:"#fff", fontSize:13, fontWeight:700, border:"1px solid #ffffff40"}}>{initials}</span>
    {person && <span><strong>{person.name}</strong><br/><small>{outlet} · {person.role}{person.country ? " · " + person.country : ""}</small></span>}
  </span>;
}

export function mediaPersonFromId(id: string) {
  const match = /^(journalist|pundit)-(\d+)$/.exec(id);
  return match ? getMediaPerson(match[1] === "journalist" ? "Journalist" : "Pundit", Number(match[2])) : null;
}
