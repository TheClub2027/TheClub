"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Club, LiveMatchAction } from "@/lib/game";
import { LIVE_MATCH_ACTION_SECONDS, LIVE_MATCH_SEQUENCE_SECONDS, LIVE_SIMULATION_STEP_SECONDS, createLiveSimulationState, interpolateLiveSimulation, resumeLiveSimulationPlaybackClock, stepLiveSimulation } from "@/lib/live-match-simulation";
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
};

type PhotoProfile = "terrace" | "roofed";
type PhotoSize = { width: number; height: number };

function getPhotoProfile(draft: Draft): PhotoProfile {
  const maximumTier = Math.max(...Object.values(draft.standTiers));
  return draft.capacity >= 15_000 || maximumTier >= 2 ? "roofed" : "terrace";
}

function projectPitchPoint(x: number, z: number, profile: PhotoProfile, size: PhotoSize) {
  const sourceWidth = profile === "roofed" ? 1600 : 1664;
  const sourceHeight = profile === "roofed" ? 900 : 1110;
  const coverScale = Math.max(size.width / sourceWidth, size.height / sourceHeight);
  const renderedWidth = sourceWidth * coverScale;
  const renderedHeight = sourceHeight * coverScale;
  const cropX = (renderedWidth - size.width) / 2;
  const cropY = (renderedHeight - size.height) / 2;
  const length = Math.max(0, Math.min(1, (x + 52.5) / 105));
  const width = Math.max(0, Math.min(1, (z + 34) / 68));

  // These four touchline corners are measured against the supplied broadcast
  // photos. The image is only the broadcast camera; coordinates still come
  // from the live simulation on the club's saved pitch.
  // Touchline bounds measured on the source photographs. The terrace photo
  // has a noticeably lower far touchline than the roofed bowl; sharing one
  // trapezoid makes every player appear too low on small grounds.
  const farLeft = profile === "roofed" ? 0.405 : 0.315;
  const farRight = profile === "roofed" ? 0.405 : 0.315;
  const nearLeft = profile === "roofed" ? 0.778 : 0.744;
  const nearRight = profile === "roofed" ? 0.778 : 0.744;
  const sourceX = 0.018 + length * 0.964;
  const farY = farLeft + (farRight - farLeft) * length;
  const nearY = nearLeft + (nearRight - nearLeft) * length;
  const sourceY = farY + (nearY - farY) * width;
  const left = (sourceX * renderedWidth - cropX) / size.width;
  const top = (sourceY * renderedHeight - cropY) / size.height;
  return { left: `${left * 100}%`, top: `${top * 100}%` };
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

export default function MatchBroadcastPhoto({ club, draft, matchMinute, matchSpeed, matchPlaying, matchPlayers, matchActions, crowdFill }: Props) {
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
  const playerSignature = matchPlayers.map((player) => `${player.id}:${player.x}:${player.z}:${player.team}:${player.style}:${player.mentality}:${player.pressingIntensity}:${player.defensiveLine}:${player.passingTempo}:${player.attackingWidth}:${player.defensiveCompactness}:${JSON.stringify(player.tacticalPhasePlan)}`).join("|");
  const actionSignature = matchActions.map((action) => `${action.id}:${action.type}:${action.playerId}:${action.targetPlayerId}:${action.goalkeeperId}:${action.shotOutcome}:${action.x}:${action.y}:${action.targetX}:${action.targetY}`).join("|");
  const imageSource = profile === "roofed" ? "/scenes/match-broadcast-v1.webp" : "/scenes/match-broadcast-lower-tier-v1.png";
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
        const actionIndex = actions.length ? Math.min(actions.length - 1, Math.floor(progress * actions.length)) : -1;
        const action = actionIndex >= 0 ? actions[actionIndex] : undefined;
        const actionProgress = action ? (progress >= 1 ? 1 : progress * actions.length - actionIndex) : 0;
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
        const point = projectPitchPoint(position.x, position.z, profile, size);
        element.style.left = point.left;
        element.style.top = point.top;
      }
      if (ballRef.current) {
        const ball = projectPitchPoint(view.ball.x, view.ball.z, profile, size);
        ballRef.current.style.left = ball.left;
        ballRef.current.style.top = ball.top;
      }
    };

    animationFrame = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [actionSignature, playerSignature, profile, size]);

  return <div ref={hostRef} className={`match-broadcast-photo match-broadcast-photo-${profile}`} style={stadiumLabelStyle}>
    <img className="match-broadcast-photo-image" src={imageSource} alt="Photographic matchday stadium backdrop" draggable={false} />
    <div className="match-broadcast-photo-vignette" aria-hidden="true" />
    <div className="stadium-match-ground-label"><strong>{club.stadium.name}</strong><span>{club.name} · {club.stadium.capacity.toLocaleString("en-GB")} seats</span></div>
    <div className="match-broadcast-club-banner" aria-label={`${club.name} stand at ${club.stadium.name}`}>
      <span>{club.stadium.name}</span><strong>{club.name}</strong>
    </div>
    <div className="match-photo-identity-rail" aria-hidden="true"><span />{club.name}<b>HOME GROUND</b></div>
    <span className="stadium-match-photo-ball" ref={ballRef} aria-hidden="true" />
    <div className="stadium-match-photo-players" role="img" aria-label="Live player numbers and positions for both teams">
      {matchPlayers.map((player) => {
        const surname = player.name.trim().split(/\s+/).at(-1) ?? player.name;
        const label = surname.length > 9 ? `${surname.slice(0, 8)}…` : surname;
        const position = projectPitchPoint(player.x, player.z, profile, size);
        const style = {
          left: position.left,
          top: position.top,
          "--match-team-color": player.color,
          "--match-number-ink": getMarkerInk(player.color),
        } as CSSProperties;
        return <div key={player.id} ref={(element) => { if (element) playerRefs.current.set(player.id, element); else playerRefs.current.delete(player.id); }} className={`stadium-match-photo-player stadium-match-photo-player-${player.team}`} style={style} title={`${player.number}. ${player.name}`}>
          <b>{player.number}</b><small>{label}</small>
        </div>;
      })}
    </div>
    <div className="match-broadcast-caption"><span>LIVE FROM</span><strong>{club.stadium.name}</strong><i>{matchMinute}′ · {Math.round(Math.max(0, Math.min(1, crowdFill)) * 100)}% ATTENDANCE</i></div>
  </div>;
}

