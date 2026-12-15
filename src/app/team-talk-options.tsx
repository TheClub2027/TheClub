"use client";

import { getTeamTalkOptionId, MANAGER_TEAM_TALK_OPTIONS } from "@/lib/game";
import type { ManagerTeamTalk, TeamTalkPhase } from "@/lib/game";

export default function TeamTalkOptions({ phase, selected, onSelect }: { phase: TeamTalkPhase; selected?: ManagerTeamTalk; onSelect: (talk: ManagerTeamTalk) => void }) {
  const selectedId = getTeamTalkOptionId(selected);
  const phaseKey = phase === "pre-match" ? "preMatch" : phase === "half-time" ? "halfTime" : "postMatch";
  return <div className={`team-talk-statement-grid team-talk-${phase}`} role="group" aria-label={`${phase.replaceAll("-", " ")} team talk`}>
    {MANAGER_TEAM_TALK_OPTIONS.map((option) => <button type="button" key={option.id} className={`team-talk-statement ${selectedId === option.id ? "selected" : ""}`} aria-pressed={selectedId === option.id} onClick={() => onSelect(option.id)}>
      <strong>{option.label}</strong><span>“{option[phaseKey]}”</span>
    </button>)}
  </div>;
}
