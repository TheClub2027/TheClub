import type { MediaPerson } from "@/lib/media-personalities";
import { StaffPortrait } from "./player-portrait";

/** The active correspondent has their own portrait and position in the room. */
export default function JournalistScene({ person, question, caption, tunnel = false, index = 0 }: {
  person: MediaPerson; question: string; caption: string; tunnel?: boolean; index?: number;
}) {
  return <section className={`journalist-scene ${tunnel ? "is-tunnel" : "is-press-room"}`} aria-label={tunnel ? "Stadium tunnel interview" : "Press room question"}>
    <div className="journalist-scene-stage" aria-hidden="true" style={{ "--speaker-position": `${18 + (index % 4) * 19}%` } as React.CSSProperties}>
      {!tunnel && <img src="/press-room-audience.webp" alt="" />}
      {tunnel && <div className="tunnel-architecture"><span>PLAYER TUNNEL</span><i /></div>}
      <div className="journalist-standing"><StaffPortrait id={"journalist-" + person.id.split("-")[1]} name={person.name} size="large" age={35 + (Number(person.id.split("-")[1]) * 7 % 29)} /><i className="journalist-mic" /></div>
      <span className="journalist-on-air">● ON AIR</span>
    </div>
    <div className="journalist-question" aria-live="polite">
      <small>{caption}</small><strong>{person.name} <span>· {person.outlet}</span></strong>
      <h3>{question}</h3>
    </div>
  </section>;
}
