"use client";
import ContextualInterviews from "./contextual-interviews";
import { MediaIdentity } from "./media-identity";
import { useState } from "react";
import { getMediaOffice, getNewsroomArchive, recordMediaOfficeAction, type Career } from "@/lib/game";
import { getMediaPerson } from "@/lib/media-personalities";
import { analyseConversation } from "@/lib/conversation-analysis";
import { requestConversation } from "@/lib/request-conversation";

export default function MediaOffice({ career, setCareer }: { career: Career; setCareer: (c: Career) => void }) {
  const [action, setAction] = useState<"Statement" | "Apology" | "Ban" | "Reply">("Statement");
  const [message, setMessage] = useState("");
  const [person, setPerson] = useState("");
  const [article, setArticle] = useState("");
  const [notice, setNotice] = useState("");
  const [publishing, setPublishing] = useState(false);
  const office = getMediaOffice(career);
  const journalists = Object.values(career.mediaRelationships ?? {}).filter(r => r.clubId === career.clubId)
    .map(r => getMediaPerson("Journalist", Number(r.personId.replace("journalist-", "")))).filter(p => p !== null);
  return <section className="media-office" aria-label="Media Office">
    <div className="media-office-summary"><div><p className="eyebrow">Media Office</p><h2>Press Sentiment</h2><strong>{office.score} / 100</strong><p>Attention {office.attention} / 100 · 7-day change {office.change > 0 ? "+" : ""}{office.change}</p></div>
      <div className="media-sentiment-track" role="meter" aria-label="Media sentiment" aria-valuemin={0} aria-valuemax={100} aria-valuenow={office.score}><i style={{ left: `${office.score}%` }} /></div>
      <div className="media-trend" aria-label="Seven day sentiment trend">{office.trend.map(d => <span key={d.date} title={`${d.date}: ${d.score}`} style={{ height: `${Math.max(8, d.score)}%` }} />)}</div></div>
    <div className="media-office-drivers"><h3>{office.coverage.tier} Coverage</h3><p>{office.coverage.frequency} · {office.coverage.drivers.join(" · ")}</p><h3>Recent Drivers</h3>{office.drivers.length ? office.drivers.map(e => <details key={e.id}><summary>{e.date} · {e.kind}</summary><p>{e.detail}</p><small>Sentiment {e.sentiment > 0 ? "+" : ""}{e.sentiment}</small></details>) : <p>No recorded media events yet.</p>}</div>
    {journalists.length > 0 && <div className="media-office-drivers"><h3>Press Relationships</h3>{journalists.slice(0, 6).map(p => {
      const relationship = career.mediaRelationships?.[`${career.clubId}:${p.id}`];
      return <p key={p.id}><MediaIdentity person={p} outlet={p.outlet}/> · Trust {relationship?.trust ?? 50}/100</p>;
    })}</div>}
    <ContextualInterviews career={career} setCareer={setCareer} />
    <form onSubmit={async e => { e.preventDefault(); if (publishing) return; setPublishing(true);
      const result = await requestConversation("statement", action, message);
      const reaction = result.followUp;
      const next = recordMediaOfficeAction(career, action, message, person, article, reaction);
      if (next !== career) { setCareer(next); setMessage(""); setNotice("Press office update published."); }
      else setNotice("This update could not be published or was already recorded.");
      setPublishing(false);
    }}>
      <h3>Press Office Actions</h3><label>Action<select value={action} onChange={e => setAction(e.target.value as typeof action)}><option>Statement</option><option>Apology</option><option>Ban</option><option>Reply</option></select></label>
      {action === "Reply" && <label>Article<select required value={article} onChange={e => setArticle(e.target.value)}><option value="">Select an article</option>{getNewsroomArchive(career).slice(0, 40).map(item => <option key={item.id} value={item.id}>{item.headline}</option>)}</select></label>}
      {action === "Ban" && <label>Journalist<select required value={person} onChange={e => setPerson(e.target.value)}><option value="">Select a journalist</option>{journalists.filter(p => !office.banned.includes(p.id)).map(p => <option key={p.id} value={p.id}>{p.name} · {p.outlet}</option>)}</select></label>}
      <label>Public Message<textarea required maxLength={280} value={message} onChange={e => setMessage(e.target.value)} /></label>
      {message.trim() && <p className="conversation-preview" role="status">Likely reception · {analyseConversation(message).summary}</p>}
      <button className="button button-secondary" disabled={publishing || !message.trim() || action === "Ban" && !person || action === "Reply" && !article}>{publishing ? "Publishing…" : "Publish"}</button><span role="status">{notice}</span>
    </form>
  </section>;
}
