"use client";

import { useState } from "react";
import { getTeamTalkOptionId, MANAGER_TEAM_TALK_OPTIONS } from "@/lib/game";
import type { Career, ManagerTeamTalk, TeamTalkPhase } from "@/lib/game";
import { assessTeamTalk } from "@/lib/team-talk-reaction";

const TONES = ["All", "calm", "encourage", "focus", "demand"] as const;
const TONE_LABELS = { All: "All messages", calm: "Calm", encourage: "Supportive", focus: "Tactical", demand: "Demanding", praise: "Praise" };

export function TeamTalkReaction({ career, phase, selected, score, delivered = false }: { career: Career; phase: TeamTalkPhase; selected: ManagerTeamTalk; score?: { for: number; against: number }; delivered?: boolean }) {
  const option = MANAGER_TEAM_TALK_OPTIONS.find(o => o.id === getTeamTalkOptionId(selected)) ?? MANAGER_TEAM_TALK_OPTIONS[1];
  const reaction = assessTeamTalk(career, option.effect, phase, score);
  return <section className="team-talk-reaction" aria-label="Player reaction">
    <div><p className="eyebrow">{delivered ? "PLAYER REACTION" : "EXPECTED PLAYER REACTION"}</p><h3>{reaction.verdict} reception</h3></div>
    <strong>{reaction.overall}<small> / 100</small></strong>
    <div className="team-talk-reaction-bars">{reaction.topics.map(t => <div key={t.label}><span>{t.label}<b>{t.value}</b></span><i role="progressbar" aria-label={t.label} aria-valuenow={t.value} aria-valuemin={0} aria-valuemax={100}><em style={{ width: t.value + "%" }} /></i></div>)}</div>
  </section>;
}

export default function TeamTalkOptions({ phase, selected, onSelect, score, career }: { phase: TeamTalkPhase; selected?: ManagerTeamTalk; onSelect: (talk: ManagerTeamTalk) => void; score?: { for: number; against: number }; career?: Career }) {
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
    {career && selected && <TeamTalkReaction career={career} phase={phase} selected={selected} score={score} />}
  </div>;
}
