"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import ClubBroadcastArtwork from "./club-broadcast-artwork";
import { broadcastPhotoViewportPoint, getBroadcastPhotoProfile, type BroadcastPhotoProfile } from "@/lib/broadcast-photo-projection";
import { broadcastViewportPoint } from "@/lib/broadcast-projection";
import type { Club, LiveMatchAction } from "@/lib/game";
import { LIVE_MATCH_ACTION_SECONDS, LIVE_MATCH_SEQUENCE_SECONDS, getLivePlaybackAction, LIVE_SIMULATION_STEP_SECONDS, createLiveSimulationState, interpolateLiveSimulation, resumeLiveSimulationPlaybackClock, stepLiveSimulation } from "@/lib/live-match-simulation";
import type { LiveSimulationPlaybackClock, LiveSimulationPlayer, LiveSimulationState } from "@/lib/live-match-simulation";
import type { Draft } from "./stadium-architect";
import type { MatchSceneMarker } from "./stadium-scene";

type Props = {
  club: Club;
  draft: Draft;
  matchMinute: number;
  matchSpeed: number;
  matchPlaying: boolean;
  matchPlayers: MatchSceneMarker[];
  matchActions: LiveMatchAction[];
  crowdFill: number;
  clubArtwork?: boolean;
};

type PhotoProfile = BroadcastPhotoProfile;
type PhotoSize = { width: number; height: number };

function getPhotoProfile(draft: Draft): PhotoProfile {
  return getBroadcastPhotoProfile(draft);
}

function projectPitchPoint(x: number, z: number, profile: PhotoProfile, size: PhotoSize, clubArtwork: boolean) {
  if (clubArtwork) {
    const point = broadcastViewportPoint(x, z, size.width, size.height);
    return { left: String(point.left / size.width * 100) + "%", top: String(point.top / size.height * 100) + "%" };
  }
  const point = broadcastPhotoViewportPoint(x, z, size.width, size.height, profile);
  return { left: String(point.left / size.width * 100) + "%", top: String(point.top / size.height * 100) + "%" };
}

function getMarkerInk(color: string) {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color.trim());
  if (!match) return "#fff";
  const [red, green, blue] = match.slice(1).map((part) => Number.parseInt(part, 16) / 255);
  const luminance = .2126 * red + .7152 * green + .0722 * blue;
  return luminance > .56 ? "#101720" : "#fff";
}

function smoothstep(value: number, min: number, max: number) {
  const amount = Math.max(0, Math.min(1, (value - min) / Math.max(0.0001, max - min)));
  return amount * amount * (3 - 2 * amount);
}

export default function MatchBroadcastPhoto({ club, draft, matchMinute, matchSpeed, matchPlaying, matchPlayers, matchActions, crowdFill, clubArtwork = true }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRefs = useRef(new Map<string, HTMLDivElement>());
  const ballRef = useRef<HTMLSpanElement>(null);
  const latestSimulationRef = useRef<LiveSimulationState | null>(null);
  const playbackClockRef = useRef<LiveSimulationPlaybackClock | null>(null);
  const playersRef = useRef(matchPlayers);
  const actionsRef = useRef(matchActions);
  const speedRef = useRef(matchSpeed);
  const playingRef = useRef(matchPlaying);
  const [size, setSize] = useState<PhotoSize>({ width: 1, height: 1 });
  playersRef.current = matchPlayers;
  actionsRef.current = matchActions;
  speedRef.current = matchSpeed;
  playingRef.current = matchPlaying;
  const profile = getPhotoProfile(draft);
  const playerSignature = matchPlayers.map((player) => `${player.id}:${player.instruction}:${player.markPlayerId}:${player.forceFoot}:${JSON.stringify(player.pressTargetIds)}:${player.x}:${player.z}:${player.team}:${player.style}:${player.mentality}:${player.pressingIntensity}:${player.defensiveLine}:${player.passingTempo}:${player.attackingWidth}:${player.defensiveCompactness}:${JSON.stringify(player.tacticalPhasePlan)}`).join("|");
  const actionSignature = matchActions.map((action) => `${action.id}:${action.type}:${action.playerId}:${action.targetPlayerId}:${action.goalkeeperId}:${action.shotOutcome}:${action.x}:${action.y}:${action.targetX}:${action.targetY}`).join("|");
  const imageSource = profile === "roofed" ? "/scenes/match-stand-camera-grand-v1.webp" : profile === "local" ? "/scenes/match-stand-camera-local-v1.webp" : profile === "civic" ? "/scenes/match-stand-camera-civic-v1.webp" : "/scenes/match-stand-camera-v1.webp";
  const stadiumLabelStyle = {
    "--stadium-home-color": club.colors[0],
    "--stadium-accent-color": club.colors[1],
    "--crowd-fill": Math.max(0.2, Math.min(1, crowdFill)),
  } as CSSProperties;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: Math.max(1, entry.contentRect.width), height: Math.max(1, entry.contentRect.height) });
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const players = playersRef.current;
    const actions = actionsRef.current;
    if (!players.length) return;
    const simulationPlayers: LiveSimulationPlayer[] = players.map((player, index) => ({
      id: player.id,
      clubId: player.clubId,
      position: player.position,
      attacksRight: player.attacksRight,
      baseX: player.x,
      baseZ: player.z,
      phase: index * 1.73,
      role: player.role,
      instruction: player.instruction,
      markPlayerId: player.markPlayerId,
      forceFoot: player.forceFoot,
      pressTargetIds: player.pressTargetIds,
      pace: player.pace,
      stamina: player.stamina,
      condition: player.condition,
      style: player.style,
      mentality: player.mentality,
      pressingIntensity: player.pressingIntensity,
      defensiveLine: player.defensiveLine,
      passingTempo: player.passingTempo,
      attackingWidth: player.attackingWidth,
      defensiveCompactness: player.defensiveCompactness,
      tacticalPhasePlan: player.tacticalPhasePlan,
    }));
    const firstAction = actions[0];
    const priorSegmentSimulation = latestSimulationRef.current ?? undefined;
    const startsWithRestart = firstAction?.isPenalty === true || firstAction?.type === "kickoff" || firstAction?.type === "corner" || firstAction?.type === "throw-in" || firstAction?.type === "free-kick";
    const playbackClock = resumeLiveSimulationPlaybackClock(playbackClockRef.current, actionSignature);
    playbackClockRef.current = playbackClock;
    let simulation = createLiveSimulationState(simulationPlayers, firstAction ? { x: firstAction.x, y: firstAction.y } : undefined, priorSegmentSimulation, startsWithRestart);
    latestSimulationRef.current = simulation;
    let previousSimulation: LiveSimulationState = simulation;
    let elapsed = playbackClock.elapsed;
    let remainder = playbackClock.remainder;
    let lastFrame = performance.now();
    let animationFrame = 0;
    let lastDomUpdate = 0;

    const render = (now: number) => {
      animationFrame = window.requestAnimationFrame(render);
      if (!playingRef.current) {
        lastFrame = now;
        return;
      }
      const delta = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      remainder += delta * Math.max(1, Math.min(16, speedRef.current));
      while (remainder >= LIVE_SIMULATION_STEP_SECONDS) {
        remainder -= LIVE_SIMULATION_STEP_SECONDS;
        elapsed += LIVE_SIMULATION_STEP_SECONDS;
        const progress = Math.min(1, elapsed / LIVE_MATCH_ACTION_SECONDS);
        const { action, progress: actionProgress } = getLivePlaybackAction(actions, progress);
        previousSimulation = simulation;
        simulation = stepLiveSimulation(simulation, simulationPlayers, action, actionProgress, LIVE_SIMULATION_STEP_SECONDS, smoothstep(elapsed, LIVE_MATCH_ACTION_SECONDS, LIVE_MATCH_SEQUENCE_SECONDS));
        latestSimulationRef.current = simulation;
        playbackClockRef.current = { actionSignature, elapsed, remainder };
      }

      if (now - lastDomUpdate < 26) return;
      lastDomUpdate = now;
      const view = interpolateLiveSimulation(previousSimulation, simulation, remainder / LIVE_SIMULATION_STEP_SECONDS);
      for (const player of players) {
        const element = playerRefs.current.get(player.id);
        const position = view.players[player.id];
        if (!element || !position) continue;
        const point = projectPitchPoint(position.x, position.z, profile, size, clubArtwork);
        element.style.left = point.left;
        element.style.top = point.top;
      }
      if (ballRef.current) {
        const ball = projectPitchPoint(view.ball.x, view.ball.z, profile, size, clubArtwork);
        ballRef.current.style.left = ball.left;
        ballRef.current.style.top = ball.top;
      }
    };

    animationFrame = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [actionSignature, playerSignature, profile, size, clubArtwork]);

  return <div ref={hostRef} className={`match-broadcast-photo match-broadcast-photo-${profile}`} style={stadiumLabelStyle}>
    {clubArtwork ? <ClubBroadcastArtwork club={club} draft={draft} /> : <img className="match-broadcast-photo-image" src={imageSource} alt="Photographic matchday stadium backdrop" draggable={false} />}
    <div className={clubArtwork ? "club-broadcast-vignette" : "match-broadcast-photo-vignette"} aria-hidden="true" />
    <div className="stadium-match-ground-label"><strong>{club.stadium.name}</strong><span>{club.name} · {club.stadium.capacity.toLocaleString("en-GB")} seats</span></div>
    {!clubArtwork && <svg className="broadcast-ground-signage" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => {
        const x = 320 + index * 86;
        const y = profile === "roofed" ? 463 : profile === "local" ? 471 : profile === "civic" ? 415 : 432;
        return <g key={index}>
          <rect x={x} y={y} width="80" height="8" fill={index % 2 ? "#203743" : club.colors[0]} opacity=".88" />
          <text x={x + 40} y={y + 5.8} textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="5.4" fontWeight="600" fill={index % 2 ? "#f1f4f4" : getMarkerInk(club.colors[0])}>{index % 2 ? "THE CLUB" : club.name.toUpperCase().slice(0, 23)}</text>
        </g>;
      })}
      {draft.scoreboardLevel > 0 && <g transform={`translate(${profile === "roofed" ? 1240 : 1245} ${profile === "roofed" ? 310 : profile === "local" ? 402 : profile === "civic" ? 345 : 337})`}>
        <rect x="-3" y="-3" width="70" height="38" rx="2" fill="#34434b" />
        <rect width="64" height="30" fill="#14242e" />
        <text x="32" y="11" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="7" fill="#dae7eb">{club.name.toUpperCase().slice(0, 15)}</text>
        <text x="32" y="23" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="10" fill="#f6d477">{matchMinute}′</text>
      </g>}
      <g transform={`translate(836 ${profile === "roofed" ? 450 : profile === "local" ? 463 : profile === "civic" ? 407 : 420})`}>
        <rect x="-122" y="-13" width="244" height="25" rx="2" fill={club.colors[0]} stroke={club.colors[1]} strokeWidth="2" />
        <text textAnchor="middle" dominantBaseline="central" fill={getMarkerInk(club.colors[0])} fontFamily="Arial, sans-serif" fontWeight="600" fontSize="15" letterSpacing="1">{(draft.standNames.north ?? club.stadium.name).toUpperCase().slice(0, 30)}</text>
      </g>
    </svg>}
    <span className="stadium-match-photo-ball" ref={ballRef} aria-hidden="true" />
    <div className="stadium-match-photo-players" role="img" aria-label="Live player numbers and positions for both teams">
      {matchPlayers.map((player) => {
        const surname = player.name.trim().split(/\s+/).at(-1) ?? player.name;
        const label = surname.length > 9 ? `${surname.slice(0, 8)}…` : surname;
        const position = projectPitchPoint(player.x, player.z, profile, size, clubArtwork);
        const style = {
          left: position.left,
          top: position.top,
          "--match-team-color": player.color,
          "--match-number-ink": getMarkerInk(player.color),
        } as CSSProperties;
        return <div key={player.id} ref={(element) => { if (element) playerRefs.current.set(player.id, element); else playerRefs.current.delete(player.id); }} className={`stadium-match-photo-player stadium-match-photo-player-${player.team}`} style={style} title={`${player.number}. ${player.name}`}>
          <span className="broadcast-footballer" aria-hidden="true">
            <svg viewBox="0 0 24 42" preserveAspectRatio="xMidYMax meet">
              <ellipse cx="12" cy="39" rx="9" ry="2" fill="#15251b" opacity=".45"/>
              <path d="M9 26l-1 9-3 3m10-12 2 8 3 4" fill="none" stroke="#27343b" strokeWidth="4" strokeLinecap="round"/>
              <path d="M8 31l-1 4m10-4 1 4" stroke="var(--match-team-color)" strokeWidth="3.5" strokeLinecap="round"/>
              <path d="M8 23l-1 6h5l1-5 1 5h5l-2-6Z" fill="#27343b" stroke="#17232a" strokeWidth=".8"/>
              <path d="M7 11l-3 8 2 2 4-7m7-3 3 8-2 2-4-7" fill="#b88b6b" stroke="#8f654e" strokeWidth="1.2" strokeLinecap="round"/>
              <path d="M8 10l4-2 4 2 3 5-3 2 1 8H7l1-8-3-2Z" fill="var(--match-team-color)" stroke="#26343b" strokeWidth=".8"/>
              <path d="M9 11l3 2 3-2" stroke="#e5e4d6" strokeWidth="1.2" fill="none"/>
              <ellipse cx="12" cy="5.7" rx="3.5" ry="4.3" fill="#c59a7a"/>
              <path d="M8.5 5Q8 0 12 1q4 0 3.5 4l-2-2-4 1Z" fill="#44352b"/>
            </svg>
          </span><b>{player.number}</b><small>{label}</small>
        </div>;
      })}
    </div>
    <div className="match-broadcast-caption"><span>LIVE FROM</span><strong>{club.stadium.name}</strong><i>{matchMinute}′ · {Math.round(Math.max(0, Math.min(1, crowdFill)) * 100)}% ATTENDANCE</i></div>
  </div>;
}

