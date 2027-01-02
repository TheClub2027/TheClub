"use client";

import { useEffect, useMemo, useRef } from "react";
import { buildMatchRadarReplay, sampleMatchRadarReplay } from "@/lib/match-radar-playback";
import { LIVE_MATCH_ACTION_SECONDS, LIVE_MATCH_SEQUENCE_SECONDS, getLivePlaybackAction, type LiveSimulationPlayer, type LiveSimulationState } from "@/lib/live-match-simulation";
import type { LiveMatchAction } from "@/lib/game";

export type RadarPlayer = LiveSimulationPlayer & { name: string; number: number; color: string; team: "home" | "away" };

export default function MatchRadar({ players, actions, progress, homeName, awayName }: {
  players: RadarPlayer[]; actions: LiveMatchAction[]; progress: number; homeName: string; awayName: string;
}) {
  const previous = useRef<LiveSimulationState | undefined>(undefined);
  // Signatures avoid rebuilding the fixed-step replay on every clock tick.
  const playerKey = JSON.stringify(players);
  const actionKey = JSON.stringify(actions);
  const frames = useMemo(() => buildMatchRadarReplay(players, actions, previous.current), [playerKey, actionKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { previous.current = frames[frames.length - 1]; }, [frames]);
  const view = sampleMatchRadarReplay(frames, progress);
  const current = getLivePlaybackAction(actions, Math.min(1, progress * LIVE_MATCH_SEQUENCE_SECONDS / LIVE_MATCH_ACTION_SECONDS));
  const px = (x: number) => x + 52.5;
  const pz = (z: number) => z + 34;
  return <section className="match-radar" aria-label="Live 2D match pitch">
    <div className="match-radar-heading"><span><i /> LIVE MATCH RADAR</span><small>2D · Tactical view</small></div>
    <svg viewBox="-3 -3 111 74" role="img" aria-label={`${homeName} against ${awayName}, live tactical pitch`}>
      <rect x="-3" y="-3" width="111" height="74" rx="2" fill="#123c2c" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 8.75} y="0" width="8.75" height="68" fill={i % 2 ? "#286346" : "#235b40"} />)}
      <g stroke="#c1dac6" strokeWidth=".48" fill="none" opacity=".9">
        <rect width="105" height="68" /><path d="M52.5 0v68 M0 13.84h16.5v40.32H0 M105 13.84H88.5v40.32H105 M0 24.84h5.5v18.32H0 M105 24.84h-5.5v18.32h5.5" />
        <circle cx="52.5" cy="34" r="9.15"/><path d="M16.5 26.8a9.15 9.15 0 0 1 0 14.4 M88.5 26.8a9.15 9.15 0 0 0 0 14.4" />
        <path d="M0 30.34h-1.8v7.32H0 M105 30.34h1.8v7.32H105" strokeWidth=".7" />
        <circle cx="11" cy="34" r=".35" fill="#c1dac6"/><circle cx="94" cy="34" r=".35" fill="#c1dac6"/><circle cx="52.5" cy="34" r=".38" fill="#c1dac6" />
      </g>
      {players.map(player => { const pos = view.players[player.id]; if (!pos) return null;
        const active = current.action?.playerId === player.id || current.action?.targetPlayerId === player.id;
        return <g key={player.id} transform={`translate(${px(pos.x)} ${pz(pos.z)})`}>
          <title>{player.number}. {player.name}</title>
          {active && <circle r="2.65" fill="none" stroke="#f2db83" strokeWidth=".45"/>}
          <circle r="2.05" fill={player.color} stroke={player.team === "home" ? "#edf7e6" : "#e4eaf1"} strokeWidth=".45" />
          <text y=".8" textAnchor="middle" fontSize="2.25" fontWeight="800" fill={getInk(player.color)}>{player.number}</text>
        </g>;
      })}
      <circle cx={px(view.ball.x) + .25} cy={pz(view.ball.z) + .35} r="1.1" fill="#10251c" opacity=".55" />
      <circle cx={px(view.ball.x)} cy={pz(view.ball.z) - Math.max(0, view.ball.y - .34) * .6} r=".94" fill="#fffdf0" stroke="#19251e" strokeWidth=".32" />
    </svg>
    <div className="match-radar-legend"><span><i className="home" style={{ background: players.find(p => p.team === "home")?.color }}/>{homeName}</span><span><i className="away" style={{ background: players.find(p => p.team === "away")?.color }}/>{awayName}</span></div>
  </section>;
}

function getInk(color: string) {
  const hex = color.replace("#", "");
  if (!/^[\da-f]{6}$/i.test(hex)) return "#fff";
  const [r,g,b] = [0,2,4].map(i => parseInt(hex.slice(i,i+2),16));
  return r * .299 + g * .587 + b * .114 > 145 ? "#10241b" : "#fff";
}
