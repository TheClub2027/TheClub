"use client";

import { useState } from "react";
import { getTeamTalkOptionId, MANAGER_TEAM_TALK_OPTIONS } from "@/lib/game";
import type { ManagerTeamTalk, TeamTalkPhase } from "@/lib/game";

const TONES = ["All", "calm", "encourage", "focus", "demand"] as const;
const TONE_LABELS = { All: "All messages", calm: "Calm", encourage: "Supportive", focus: "Tactical", demand: "Demanding", praise: "Praise" };

export default function TeamTalkOptions({ phase, selected, onSelect, score }: { phase: TeamTalkPhase; selected?: ManagerTeamTalk; onSelect: (talk: ManagerTeamTalk) => void; score?: { for: number; against: number } }) {
  const [tone, setTone] = useState<(typeof TONES)[number]>("All");
  const selectedId = getTeamTalkOptionId(selected);
  const phaseKey = phase === "pre-match" ? "preMatch" : phase === "half-time" ? "halfTime" : "postMatch";
  const chosen = MANAGER_TEAM_TALK_OPTIONS.find(option => option.id === selectedId);
  const context = !score ? null : score.for > score.against ? "leading" : score.for < score.against ? "trailing" : "level";
  const suggested = context === "leading" ? ["stay-disciplined", "be-patient", "back-each-other"]
    : context === "trailing" ? ["believe", "win-duels", "attack-space"] : ["first-phase", "keep-ball", "play-brave"];
  return <div className="team-talk-picker" role="group" aria-label={`${phase.replaceAll("-", " ")} team talk`}>
    {context && <div className="team-talk-context"><strong>Team is {context} · {score!.for}–{score!.against}</strong><span>Suggested approaches are marked below. Choose any message that fits the dressing room.</span></div>}
    <div className="team-talk-tones" aria-label="Filter messages by tone">{TONES.map(item => <button type="button" key={item} aria-pressed={tone === item} onClick={() => setTone(item)}>{TONE_LABELS[item]}</button>)}</div>
    <div className={`team-talk-statement-grid team-talk-${phase}`}>
      {MANAGER_TEAM_TALK_OPTIONS.filter(option => tone === "All" || option.effect === tone).map((option) => <button type="button" key={option.id} className={`team-talk-statement ${selectedId === option.id ? "selected" : ""}`} aria-pressed={selectedId === option.id} onClick={() => onSelect(option.id)}>
        <strong>{option.label}</strong><span>“{option[phaseKey]}”</span>{context && suggested.includes(option.id) && <small>Suggested for this score</small>}
      </button>)}
    </div>
    {chosen && <div className="team-talk-preview" aria-live="polite"><small>SELECTED MESSAGE · {TONE_LABELS[chosen.effect].toUpperCase()}</small><strong>“{chosen[phaseKey]}”</strong><span>Reception depends on the result, squad morale and your relationship with the players.</span></div>}
  </div>;
}
