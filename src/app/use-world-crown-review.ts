"use client";
import { useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Career, SeasonAward } from "../lib/game";
import { awardDisplayName } from "../lib/competition-names";

/** Commit a completed review against the latest state, preserving intervening play. */
export function applyWorldCrownReview(career: Career, season: number, award: SeasonAward | null): Career {
  if (!career.pendingWorldCrownSeasons?.includes(season)) return career;
  const awards = (career.awardHistory ?? []).filter(a => !(a.season === season && a.leagueId === "career-world"));
  if (award) awards.push(award);
  const news = career.news.filter(n => n.id !== "world-crown-review-s" + season && n.id !== "season-award-" + (career.awardHistory ?? []).find(a => a.season === season && a.leagueId === "career-world")?.id);
  if (award) news.unshift({ id: "world-crown-review-s" + season, date: "01 Jul",
    headline: award.playerName + " wins " + awardDisplayName(award.award),
    body: award.playerName + " of " + award.clubName + " takes the World Crown after " + award.appearances +
      " league appearances, " + award.goals + " goals and " + award.assists + " assists. The review considered recorded seasons across the football world.",
    type: "award", source: "World Football Review", reliability: 98, relatedPlayerIds: [award.playerId], relatedClubIds: [award.clubId] });
  const errors = { ...career.worldCrownReviewErrors };
  delete errors[season];
  return { ...career, worldCrownReviewErrors: errors, awardHistory: awards, news, pendingWorldCrownSeasons: career.pendingWorldCrownSeasons.filter(s => s !== season),
    pendingWorldCrownCandidates: (career.pendingWorldCrownCandidates ?? []).filter(a => a.season !== season) };
}

/** Clear a failed review so the saved season can be retried. */
export function retryWorldCrownReview(career: Career, season: number): Career {
  if (!career.pendingWorldCrownSeasons?.includes(season) || !career.worldCrownReviewErrors?.[season]) return career;
  const errors = { ...career.worldCrownReviewErrors };
  delete errors[season];
  return { ...career, worldCrownReviewErrors: errors };
}

/** Small worker batches keep the interface usable and release reconstructed rosters between countries. */
export function useWorldCrownReview(career: Career | null, setCareer: Dispatch<SetStateAction<Career | null>>) {
  const id = career?.id;
  const season = career?.pendingWorldCrownSeasons?.[0];
  const reviewError = season === undefined ? undefined : career?.worldCrownReviewErrors?.[season];
  useEffect(() => {
    if (!id || season === undefined || !career || reviewError) return;
    const summaries = (career.worldLeagueHistory ?? []).filter(s => s.season === season);
    let winner = (career.pendingWorldCrownCandidates ?? []).find(a => a.season === season)
      ?? (career.awardHistory ?? []).find(a => a.season === season && a.leagueId === "career-world");
    let cursor = 0, worker: Worker | undefined, cancelled = false, fallback = typeof Worker === "undefined", timer: ReturnType<typeof setTimeout> | undefined;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      if (!cancelled) setCareer(current => current?.id === id ? applyWorldCrownReview(current, season, winner ?? null) : current);
    };
    const useFallback = () => {
      if (watchdog) clearTimeout(watchdog);
      worker?.terminate(); worker = undefined; fallback = true;
      if (!cancelled) timer = setTimeout(run, 50);
    };
    const run = async () => {
      if (cancelled) return;
      if (cursor >= summaries.length) { finish(); return; }
      if (fallback) {
        try {
          const { worldCrownAward } = await import("../lib/world-crown");
          if (cancelled) return;
          winner = worldCrownAward({ season, summaries: summaries.slice(cursor, cursor + 1), activeWinner: winner }) ?? winner;
          cursor++;
          timer = setTimeout(run, 50);
        } catch {
          // Preserve the pending season and let the manager explicitly retry.
          if (!cancelled) setCareer(current => current?.id === id && current.pendingWorldCrownSeasons?.includes(season)
            ? { ...current, worldCrownReviewErrors: { ...current.worldCrownReviewErrors, [season]: "The season review could not finish." } } : current);
        }
        return;
      }
      try {
        worker = new Worker(new URL("./world-crown.worker.ts", import.meta.url));
        worker.onmessage = (event: MessageEvent<{ award?: SeasonAward | null; error?: string }>) => {
          if (watchdog) clearTimeout(watchdog);
          worker?.terminate();
          if (cancelled) return;
          if (event.data.error) { useFallback(); return; }
          if (event.data.award) winner = event.data.award;
          cursor += 8;
          timer = setTimeout(run, 30);
        };
        worker.onerror = () => { useFallback(); };
        watchdog = setTimeout(useFallback, 120000);
        worker.postMessage({ season, summaries: summaries.slice(cursor, cursor + 8), activeWinner: winner });
      } catch { useFallback(); }
    };
    timer = setTimeout(run, 500);
    return () => { cancelled = true; if (timer) clearTimeout(timer); if (watchdog) clearTimeout(watchdog); worker?.terminate(); };
    // Snapshot once per pending season; unrelated game actions must not restart the review.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, season, reviewError, setCareer]);
}
