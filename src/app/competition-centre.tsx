"use client";
import { useEffect, useMemo, useState } from "react";
import { type Career, CLUB_OPTIONS, getTable, getLeagueSeasonArchive, getInternationalTables } from "@/lib/game";
import { internationalGoalLeaders } from "@/lib/international-overview";
import { ENGLISH_LEAGUES, ENGLISH_REGIONAL_FEEDERS, leagueDefinition } from "@/lib/league-pyramid";
import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES } from "@/lib/world-leagues";
import { aggregateCompetitionLeaders, archivedLeagueLeaders, competitionRegion, liveLeagueLeaders, overviewLeagues, rankCompetitionLeaders, selectOverviewLeague, type CompetitionLeader } from "@/lib/competition-overview";
import { continentalStandings, continentalPhase } from "@/lib/continental-format";
import { continentalOverviewData, indexContinentalFixtures } from "@/lib/continental-overview";
import { awardDisplayName, competitionDisplayName } from "@/lib/competition-names";
import { backgroundMonthlyAwards, backgroundSeasonManagerAward } from "@/lib/background-monthly-awards";
import { backgroundManagersForSeason } from "@/lib/background-manager-identities";
import { CompetitionBadge } from "./competition-honours";
import { ContinentalOverviewCard } from "./continental-overview-card";
import { CompetitionLeaderboards } from "./competition-leaderboards";
import { RegionalLeagueCard } from "./regional-league-card";
import { RegionalCupDirectory } from "./regional-cup-directory";
import { regionalArchivedTables, regionalOpeningTables, type RegionalTableRow } from "@/lib/regional-competition-tables";
import { regionalNews } from "@/lib/regional-news";
import type { MonthlyFootballAward } from "@/lib/competition-rewards";
import type { HistoricalManagerAward } from "@/lib/historical-football";

const leagues = [...ENGLISH_LEAGUES, ...ENGLISH_REGIONAL_FEEDERS, ...WORLD_LEAGUES];
const regions = ["World", ...new Set(WORLD_COUNTRIES.map(c => c.continent))];
const regionTitles: Record<string, string> = { World: "World", Europe: "European", Asia: "Asian", Africa: "African",
  "North America": "North American", "South America": "South American", Oceania: "Oceania" };
const metrics = [["goals", "Goals"], ["assists", "Assists"], ["cleanSheets", "Clean sheets"], ["rating", "Best ratings"]] as const;
type Metric = typeof metrics[number][0];
type OverviewDesk = "overview" | "leagues" | "cups" | "awards" | "news";
type Props = { career: Career; mode: "overview" | "awards"; initialRegion?: string; onLeague: (id: string) => void; onPlayer: (id: string) => void; onClub: (id: string) => void; onNews: () => void; onFixtures: () => void };

export function CompetitionCentre({ career, mode, initialRegion = "World", onLeague, onPlayer, onClub, onNews, onFixtures }: Props) {
  const [region, setRegion] = useState(initialRegion);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [desk, setDesk] = useState<OverviewDesk>("overview");
  const [selected, setSelected] = useState("");
  const [focusLeague, setFocusLeague] = useState("");
  const [metric, setMetric] = useState<Metric>("goals");
  const [rankingScope, setRankingScope] = useState<"all" | "league" | "continental">("all");
  const [explorerKey, setExplorerKey] = useState("");
  const [domesticExplorerOpen, setDomesticExplorerOpen] = useState(false);
  const [season, setSeason] = useState(career.season);
  const [background, setBackground] = useState<CompetitionLeader[]>([]);
  const [review, setReview] = useState("idle");
  const [cupName, setCupName] = useState("");
  const [tableLimit, setTableLimit] = useState(24);
  const [overviewTablesOpen, setOverviewTablesOpen] = useState(false);
  const [overviewTableLimit, setOverviewTableLimit] = useState(12);
  const [openedCountries, setOpenedCountries] = useState<string[]>([]);
  const [snapshots, setSnapshots] = useState<Record<string, { round: number; rows: RegionalTableRow[] }>>({});
  const [standingsStatus, setStandingsStatus] = useState("");
  const [liveBackground, setLiveBackground] = useState<CompetitionLeader[]>([]);
  const [liveReview, setLiveReview] = useState(false);
  const [leaderPreview, setLeaderPreview] = useState<CompetitionLeader | null>(null);
  const [regionalAwards, setRegionalAwards] = useState<MonthlyFootballAward[]>([]);
  const [regionalManagerAward, setRegionalManagerAward] = useState<HistoricalManagerAward>();
  const openLeagueDetail = (id: string) => {
    setDesk("leagues");
    setQuery("");
    setSelected(id);
    setFocusLeague(id);
  };
  useEffect(() => {
    if (!focusLeague) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("regional-desk-" + focusLeague)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setFocusLeague("");
    });
    return () => cancelAnimationFrame(frame);
  }, [focusLeague, region]);
  const current = season === career.season;
  const matches = useMemo(() => overviewLeagues(leagues, region, query).filter(l => !country || l.country === country), [region, query, country]);
  const regionCountries = useMemo(() => WORLD_COUNTRIES.filter(c => region === "World" || c.continent === region)
    .map(c => c.country).sort(), [region]);
  const chosen = matches.find(l => l.id === selected) ?? matches[0];
  const activeIds = useMemo(() => new Set(career.clubs.map(c => c.leagueId)), [career.clubs]);
  const clubNames = useMemo(() => new Map([...WORLD_CLUB_SEEDS.map(c => [c.short, c.name] as const), ...CLUB_OPTIONS.map(c => [c.id, c.name] as const), ...career.clubs.map(c => [c.id, c.name] as const)]), [career.clubs]);
  const playerIndex = useMemo(() => new Map(career.players.map(p => [p.id, p])), [career.players]);
  const archivedTables = useMemo(() => regionalArchivedTables(career, season, region, clubNames), [career.worldLeagueHistory, career.leagueHistory, season, region, clubNames]);
  const openingTables = useMemo(() => current && career.round <= 1 ? regionalOpeningTables(career.worldLeagueOverrides) : new Map<string, RegionalTableRow[]>(),
    [current, career.round, career.worldLeagueOverrides]);
  const activeTables = useMemo(() => current ? new Map([...activeIds].map(id => [id, getTable(career, id)])) : new Map<string, RegionalTableRow[]>(),
    [current, activeIds, career]);
  const tableFor = (id: string) => current
    ? activeIds.has(id) ? activeTables.get(id) : snapshots[id]?.rows ?? openingTables.get(id)
    : archivedTables.get(id);
  const live = useMemo(() => liveLeagueLeaders(career.fixtures, career.players, season, playerIndex), [career.fixtures, career.players, season, playerIndex]);
  useEffect(() => {
    setBackground([]);
    if (mode !== "overview" || desk !== "overview" || current) { setReview("idle"); return; }
    const summaries = (career.worldLeagueHistory ?? []).filter(s => s.season === season &&
      (region === "World" || competitionRegion(WORLD_COUNTRIES[s.countryIndex]?.country ?? "") === region));
    if (!summaries.length) { setReview("done"); return; }
    let cancelled = false, cursor = 0, worker: Worker | undefined, timer: ReturnType<typeof setTimeout> | undefined;
    setReview("loading");
    const run = async () => {
      if (cancelled) return;
      if (cursor >= summaries.length) { setReview("done"); return; }
      const batch = summaries.slice(cursor, cursor + 4);
      const accept = (rows: CompetitionLeader[]) => {
        if (cancelled) return;
        setBackground(prev => [...prev, ...rows]); cursor += batch.length;
        timer = setTimeout(run, 30);
      };
      try {
        if (typeof Worker === "undefined") {
          const { backgroundCompetitionLeaders } = await import("@/lib/competition-archive-leaders");
          accept(backgroundCompetitionLeaders(batch)); return;
        }
        worker = new Worker(new URL("./competition-leaders.worker.ts", import.meta.url));
        worker.onmessage = (e: MessageEvent<{ leaders?: CompetitionLeader[]; error?: string }>) => {
          worker?.terminate();
          if (e.data.error) { setReview("partial"); return; }
          accept(e.data.leaders ?? []);
        };
        worker.onerror = () => { worker?.terminate(); setReview("partial"); };
        worker.postMessage(batch);
      } catch { if (!cancelled) setReview("partial"); }
    };
    timer = setTimeout(run, 100);
    return () => { cancelled = true; if (timer) clearTimeout(timer); worker?.terminate(); };
  }, [career.worldLeagueHistory, current, mode, desk, region, season]);
  // Searching the league directory should not change the regional leaderboards.
  const regionIds = useMemo(() => new Set(overviewLeagues(leagues, region, "").map(l => l.id)), [region]);
  const countryLeagueIds = useMemo(() => country ? new Set(leagues.filter(l => l.country === country).map(l => l.id)) : regionIds, [country, regionIds]);
  const activeArchived = useMemo(() => current ? [] : (career.leagueHistory ?? []).filter(a => a.season === season && regionIds.has(a.leagueId)).flatMap(archivedLeagueLeaders), [career.leagueHistory, current, season, regionIds]);
  const archived = useMemo(() => chosen && !current
    ? (mode === "awards" || desk === "awards") ? getLeagueSeasonArchive(career, chosen.id, season)
      : (career.leagueHistory ?? []).find(a => a.leagueId === chosen.id && a.season === season)
    : undefined, [career, chosen, current, season, mode, desk]);
  const monthly = useMemo(() => {
    if (current && chosen && !activeIds.has(chosen.id)) return regionalAwards;
    const start = `${2025 + season}-07`, end = `${2026 + season}-07`;
    const rows = (career.monthlyAwards ?? []).filter(a => a.leagueId === chosen?.id && a.month >= start && a.month < end);
    if (archived) {
      const summary = (career.worldLeagueHistory ?? []).find(s => s.season === season && s.tables?.some(t => t.leagueId === chosen?.id));
      if (summary) return backgroundMonthlyAwards(archived, summary.rosterMarketVersion ?? 1, backgroundManagersForSeason(career.managerHistory ?? [], season));
    }
    return rows;
  }, [career.monthlyAwards, career.worldLeagueHistory, career.managerHistory, chosen, archived, season, current, activeIds, regionalAwards]);
  const honours = (career.awardHistory ?? []).filter(a => a.season === season && (a.leagueId === "career-world" || a.leagueId.startsWith("career-continent-"))
    && (region === "World" || a.leagueId === `career-continent-${region.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`));
  const clubCountries = useMemo(() => new Map([...WORLD_CLUB_SEEDS.map(c => [c.short, c.country] as const), ...CLUB_OPTIONS.map(c => [c.id, c.country] as const),
    ...career.clubs.map(c => [c.id, c.country] as const)]), [career.clubs]);
  const competitionRegions = useMemo(() => new Map([
    ...[...(career.continentalCompetitions ?? []), ...(career.continentalHistory ?? [])].map(c => [c.name, c.continent] as const),
    ...[...(career.domesticCup ? [career.domesticCup] : []), ...(career.domesticCupHistory ?? [])]
      .flatMap(c => { const region = competitionRegion(c.country); return region ? [[c.name, region] as const] : []; }),
  ]), [career.continentalCompetitions, career.continentalHistory, career.domesticCup, career.domesticCupHistory]);
  const worldNews = useMemo(() => regionalNews(career.news, region, season, clubCountries, career.season, competitionRegions),
    [career.news, region, season, clubCountries, career.season, competitionRegions]);
  const scopedNews = useMemo(() => country ? regionalNews(career.news, region, season, clubCountries, career.season, competitionRegions, country) : worldNews,
    [country, career.news, region, season, clubCountries, career.season, competitionRegions, worldNews]);
  const yearOptions = [...new Set([career.season, ...(career.leagueHistory ?? []).map(h => h.season), ...(career.worldLeagueHistory ?? []).map(h => h.season)])].sort((a,b) => b-a);
  const topLeagues = useMemo(() => {
    const strength = new Map<string, { total: number; count: number }>();
    // Club directory reputation is a stable measure of league strength.
    const directory = new Map(WORLD_CLUB_SEEDS.map(c => [c.short, { leagueId: c.leagueId, reputation: c.reputation }]));
    for (const c of CLUB_OPTIONS) directory.set(c.id, { leagueId: c.leagueId, reputation: c.reputation });
    for (const c of career.clubs) directory.set(c.id, { ...directory.get(c.id)!, leagueId: c.leagueId, reputation: c.reputation });
    for (const club of directory.values()) { const s = strength.get(club.leagueId) ?? { total: 0, count: 0 }; s.total += club.reputation; s.count++; strength.set(club.leagueId, s); }
    return matches.filter(l => l.tier === 1).sort((a,b) => {
      const x = strength.get(a.id), y = strength.get(b.id);
      return (y ? y.total/y.count : 55) - (x ? x.total/x.count : 55) || a.name.localeCompare(b.name);
    }).slice(0,10);
  }, [career.clubs, matches]);
  const remainingOverviewLeagues = useMemo(() => {
    const featured = new Set(topLeagues.map(l => l.id));
    return matches.filter(l => !featured.has(l.id)).sort((a, b) =>
      a.country.localeCompare(b.country) || a.tier - b.tier || a.name.localeCompare(b.name));
  }, [matches, topLeagues]);
  const explorerLeague = matches.find(l => `league:${l.id}` === explorerKey)
    ?? (!explorerKey || explorerKey.startsWith("league:") ? topLeagues[0] ?? matches[0] : undefined);
  // Open a useful league desk immediately, including when a region is opened directly.
  const deskLeague = selectOverviewLeague(matches, topLeagues, selected);
  const requestedCountries = useMemo(() => {
    if (desk !== "overview" && desk !== "leagues") return "";
    const visible = desk === "overview" ? [...topLeagues, ...(explorerLeague ? [explorerLeague] : []), ...(overviewTablesOpen ? remainingOverviewLeagues.slice(0, overviewTableLimit) : [])] : desk === "leagues" ? [...matches.slice(0, tableLimit), ...(deskLeague ? [deskLeague] : [])] : [];
    const needed = visible.filter(l => !activeIds.has(l.id)).map(l => l.country);
    return [...new Set([...topLeagues.filter(l => !activeIds.has(l.id)).map(l => l.country), ...openedCountries.filter(c => regionCountries.includes(c)), ...needed])]
      .filter(country => leagues.some(l => l.country === country && !activeIds.has(l.id))).join("|");
  }, [openedCountries, topLeagues, matches, tableLimit, deskLeague, explorerLeague, activeIds, desk, regionCountries, overviewTablesOpen, overviewTableLimit, remainingOverviewLeagues]);
  const leaderCountries = useMemo(() => WORLD_COUNTRIES.filter(c => (region === "World" || c.continent === region)
    && (!country || c.country === country) && leagues.some(l => l.country === c.country && !activeIds.has(l.id))).map(c => c.country).join("|"), [region, country, activeIds]);
  useEffect(() => {
    setRegionalAwards([]);
    setRegionalManagerAward(undefined);
    if ((mode !== "awards" && desk !== "awards") || !current || !chosen || activeIds.has(chosen.id) || career.round <= 1 || typeof Worker === "undefined") return;
    const worker = new Worker(new URL("./regional-leaders.worker.ts", import.meta.url));
    worker.onmessage = (event: MessageEvent<{ awards?: MonthlyFootballAward[]; manager?: HistoricalManagerAward }>) => { setRegionalAwards(event.data.awards ?? []); setRegionalManagerAward(event.data.manager); worker.terminate(); };
    worker.onerror = () => worker.terminate();
    worker.postMessage({ mode: "awards", country: chosen.country, leagueId: chosen.id, season, round: career.round - 1,
      beforeMonth: (career.calendarDate ?? `${2025 + season}-07-01`).slice(0,7), overrides: career.worldLeagueOverrides ?? {}, changes: career.managerHistory ?? [] });
    return () => worker.terminate();
  }, [mode, desk, current, chosen, activeIds, season, career.round, career.calendarDate, career.worldLeagueOverrides, career.managerHistory]);
  useEffect(() => {
    setSnapshots({});
  }, [season, career.round, career.worldLeagueOverrides]);
  useEffect(() => {
    setStandingsStatus("");
    if (!current || mode !== "overview" || career.round <= 1 || !requestedCountries || typeof Worker === "undefined") return;
    const countries = requestedCountries.split("|");
    let index = 0;
    const worker = new Worker(new URL("./regional-standings.worker.ts", import.meta.url));
    setStandingsStatus("Loading league standings…");
    const send = () => { if (index < countries.length) worker.postMessage({ country: countries[index++], season, round: Math.max(0, career.round - 1), overrides: career.worldLeagueOverrides ?? {} }); else { setStandingsStatus(""); worker.terminate(); } };
    worker.onmessage = (event: MessageEvent<{ tables: { leagueId: string; round: number; rows: RegionalTableRow[] }[] }>) => {
      if ((event.data as { error?: boolean }).error) { setStandingsStatus("Some league standings could not be loaded. Change the region or season to retry."); worker.terminate(); return; }
      const tables = (event.data.tables ?? []).filter(t => !activeIds.has(t.leagueId));
      if (tables.length) setSnapshots(previous => ({ ...previous, ...Object.fromEntries(tables.map(t => [t.leagueId, t])) }));
      send();
    };
    worker.onerror = () => { setStandingsStatus("Some league standings could not be loaded. Change the region or season to retry."); worker.terminate(); };
    send();
    return () => worker.terminate();
  }, [current, mode, requestedCountries, season, career.round, career.worldLeagueOverrides, activeIds]);
  useEffect(() => {
    setLiveBackground([]);
    if (!current || mode !== "overview" || desk !== "overview" || career.round <= 1 || typeof Worker === "undefined") { setLiveReview(false); return; }
    const countries = leaderCountries.split("|").filter(Boolean);
    if (!countries.length) { setLiveReview(false); return; }
    let index = 0;
    let batch: CompetitionLeader[] = [];
    const worker = new Worker(new URL("./regional-leaders.worker.ts", import.meta.url));
    setLiveReview(true);
    const send = () => {
      if (index === countries.length) { setLiveReview(false); worker.terminate(); return; }
      worker.postMessage({ country: countries[index++], season, round: career.round - 1, overrides: career.worldLeagueOverrides ?? {} });
    };
    worker.onmessage = (event: MessageEvent<{ leaders: CompetitionLeader[] }>) => {
      batch.push(...(event.data.leaders ?? []).filter(p => !activeIds.has(p.leagueId)));
      if (index % 8 === 0 || index === countries.length) {
        const ready = batch; batch = [];
        setLiveBackground(previous => [...previous, ...ready]);
      }
      send();
    };
    worker.onerror = () => { setLiveReview(false); worker.terminate(); };
    send();
    return () => worker.terminate();
  }, [current, mode, desk, leaderCountries, season, career.round, career.worldLeagueOverrides, activeIds]);
  const continental = useMemo(() => (current ? career.continentalCompetitions ?? [] : career.continentalHistory ?? [])
    .filter(c => !country && c.season === season && (c.scope ?? "continental") === "continental" && (region === "World" || c.continent === region)), [career.continentalCompetitions, career.continentalHistory, current, season, region, country]);
  const domesticCompetitions = useMemo(() => (current ? career.continentalCompetitions ?? [] : career.continentalHistory ?? [])
    .filter(c => c.season === season && c.scope && c.scope !== "continental" && (region === "World" || c.continent === region) && (!country || c.country === country)),
  [career.continentalCompetitions, career.continentalHistory, current, season, region, country]);
  const managedDomestic = useMemo(() => (current ? (career.domesticCup ? [career.domesticCup] : []) : career.domesticCupHistory ?? [])
    .filter(c => c.season === season && (region === "World" || competitionRegion(c.country) === region) && (!country || c.country === country))
    .map(c => ({ ...c, continent: competitionRegion(c.country) as import("@/lib/world-leagues").WorldContinent,
      scope: "national-cup" as const, entrants: [] })), [current, career.domesticCup, career.domesticCupHistory, season, region, country]);
  const cups = useMemo(() => (current ? career.continentalCompetitions ?? [] : career.continentalHistory ?? [])
    .filter(c => c.season === season && (region === "World" || c.continent === region) && (!country || c.country === country) && (c.scope ?? "continental") !== "champions-shield"), [career.continentalCompetitions, career.continentalHistory, current, season, region, country]);
  const cup = cups.find(c => c.name === cupName) ?? cups[0];
  const continentalFixturesByName = useMemo(() => indexContinentalFixtures(career.continentalFixtures ?? [], season), [career.continentalFixtures, season]);
  const countryRegions = useMemo(() => new Map(WORLD_COUNTRIES.map(c => [c.country, c.continent])), []);
  const internationalFixtures = useMemo(() => (current ? career.internationalFixtures ?? [] : career.internationalArchive ?? [])
    .filter(f => !country && f.season === season && (region === "World" || f.confederation === region || f.confederation === "World"
      && [f.homeCountry, f.awayCountry].some(c => countryRegions.get(c) === region))),
    [current, career.internationalFixtures, career.internationalArchive, season, region, countryRegions, country]);
  const internationalGroups = useMemo(() => getInternationalTables({ ...career, internationalFixtures })
    .filter(g => region === "World" || g.confederation === region), [career, internationalFixtures, region]);
  const internationalScorers = useMemo(() => internationalGoalLeaders(internationalFixtures, career.players,
    region === "World" ? undefined : new Set(WORLD_COUNTRIES.filter(c => c.continent === region).map(c => c.country))),
  [internationalFixtures, career.players, region]);
  const cupFixtures = useMemo(() => !cup ? [] : current ? continentalFixturesByName.get(cup.name) ?? [] : cup.matches ?? [], [cup, current, continentalFixturesByName]);
  const cupTable = useMemo(() => cup?.format === "league-phase" ? continentalStandings(cup.entrants.map(e => e.clubId), cupFixtures.filter(f => f.competitionPhase === "league")) : [], [cup, cupFixtures]);
  const cupLeaders = useMemo(() => cup ? continentalOverviewData(cup, cupFixtures, career.players, season, metric, playerIndex).leaders : [], [cupFixtures, cup, career.players, season, metric, playerIndex]);
  const leagueDirectory = matches.slice(0, tableLimit).map(l => ({ league: l, rows: tableFor(l.id) }));
  const leagueHighlights = useMemo(() => {
    const grouped = new Map<string, CompetitionLeader[]>();
    for (const player of [...live, ...liveBackground, ...background, ...activeArchived]) {
      const rows = grouped.get(player.leagueId) ?? [];
      rows.push(player);
      grouped.set(player.leagueId, rows);
    }
    return new Map([...grouped].map(([id, rows]) => [id, metrics.map(([key]) => rankCompetitionLeaders(rows, key)[0])]));
  }, [live, liveBackground, background, activeArchived]);
  const explorerRows = useMemo(() => {
    if (!explorerLeague) return [];
    const archive = (career.leagueHistory ?? []).find(a => a.season === season && a.leagueId === explorerLeague.id);
    return !current && archive ? archivedLeagueLeaders(archive)
      : [...live, ...liveBackground, ...activeArchived, ...background].filter(p => p.leagueId === explorerLeague.id);
  }, [explorerLeague, career.leagueHistory, season, current, live, liveBackground, activeArchived, background]);
  const explorerCups = useMemo(() => [...continental, ...domesticCompetitions, ...managedDomestic], [continental, domesticCompetitions, managedDomestic]);
  const explorerCup = explorerCups.find(c => `cup:${c.name}` === explorerKey);
  const continentalRecords = useMemo(() => continental.flatMap(c => continentalOverviewData(c,
    current ? continentalFixturesByName.get(c.name) ?? [] : c.matches ?? [], career.players, season, metric, playerIndex).records),
    [continental, current, continentalFixturesByName, career.players, season, metric, playerIndex]);
  const rankingRecords = useMemo(() => {
    const archivedIds = new Set(activeArchived.map(p => p.leagueId));
    const leagueRecords = (current ? [...live, ...liveBackground] : [...activeArchived, ...background.filter(p => !archivedIds.has(p.leagueId))])
      .filter(p => regionIds.has(p.leagueId) && countryLeagueIds.has(p.leagueId));
    if (rankingScope === "league") return aggregateCompetitionLeaders(leagueRecords);
    if (rankingScope === "continental") return aggregateCompetitionLeaders(continentalRecords);
    const cupRecords = cups.flatMap(c => continentalOverviewData(c, current
      ? continentalFixturesByName.get(c.name) ?? [] : c.matches ?? [], career.players, season, "goals", playerIndex).records);
    const domestic = (current ? (career.domesticCup && (region === "World" || competitionRegion(career.domesticCup.country) === region) ? career.domesticCupFixtures ?? [] : [])
      : (career.domesticCupHistory ?? []).filter(c => region === "World" || competitionRegion(c.country) === region).flatMap(c => c.matches ?? []))
      .filter(f => f.season === season).map(f => ({ ...f, competition: "league" as const, leagueId: f.competitionName ?? "National Cup" }));
    return aggregateCompetitionLeaders([...leagueRecords, ...cupRecords, ...liveLeagueLeaders(domestic, career.players, season, playerIndex)]);
  }, [cups, current, continentalFixturesByName, career.domesticCup, career.domesticCupFixtures, career.domesticCupHistory, career.players, season, region, country, live, liveBackground, activeArchived, background, regionIds, countryLeagueIds, playerIndex, rankingScope, continentalRecords]);
  const rankings = useMemo(() => new Map(metrics.map(([key]) => [key, rankCompetitionLeaders(rankingRecords, key)])), [rankingRecords]);
  const combinedLeaders = rankings.get(metric) ?? [];
  const archivedBackground = archived && (career.worldLeagueHistory ?? []).find(s => s.season === season && s.tables?.some(t => t.leagueId === chosen?.id));
  const managerAward = current && chosen && !activeIds.has(chosen.id) ? regionalManagerAward
    : archived && archivedBackground ? backgroundSeasonManagerAward(archived, backgroundManagersForSeason(career.managerHistory ?? [], season)) : undefined;
  const recordedManagerAwards = (career.managerAwardHistory ?? []).filter(a => a.leagueId === chosen?.id && a.season === season);
  const openLeader = (p: CompetitionLeader) => {
    if (!playerIndex.has(p.id)) setLeaderPreview(p);
    else onPlayer(p.id);
  };
  return <section className="panel competition-centre" style={{padding: 12}}>
    <div className="section-heading"><div><p className="eyebrow">COMPETITION OFFICE</p><h2>{mode === "awards" ? "Awards" : `${regionTitles[region] ?? region} overview`}</h2></div></div>
    {leaderPreview && <dialog open className="panel" aria-label="Player competition record" style={{ position: "fixed", top: "20%", maxWidth: "min(90vw, 480px)", zIndex: 1000 }}>
      <button className="text-button" onClick={() => setLeaderPreview(null)}>Close record</button>
      <h4>{leaderPreview.name}</h4><p>{clubNames.get(leaderPreview.clubId) ?? leaderPreview.clubId} · {leagues.find(l => l.id === leaderPreview.leagueId)?.name ?? competitionDisplayName(leaderPreview.leagueId)}</p>
      <p>{leaderPreview.appearances} appearances · {leaderPreview.goals} goals · {leaderPreview.assists} assists · {leaderPreview.cleanSheets} clean sheets · Rating {leaderPreview.rating?.toFixed(2) ?? "—"}</p>
    </dialog>}
    <nav aria-label="Competition regions" style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>{regions.map(r => <button key={r} aria-pressed={region === r} className={region === r ? "button button-primary" : "button button-secondary"}
      onClick={() => { setRegion(r); setCountry(""); setSelected(""); setExplorerKey(""); setQuery(""); setRankingScope("all"); setTableLimit(24); setOverviewTableLimit(12); setOverviewTablesOpen(false); setCupName(""); setDesk("overview"); }}>{r === "World" ? "World" : (regionTitles[r] ?? r) + " overview"}</button>)}</nav>
    <div style={{display:"flex", gap:8, flexWrap:"wrap", alignItems:"end", marginBottom:12}}>
      <label>Region<br/><select className="compact-select" value={region} onChange={e => { setRegion(e.target.value); setCountry(""); setSelected(""); setExplorerKey(""); setQuery(""); setRankingScope("all"); setOverviewTableLimit(12); setOverviewTablesOpen(false); setTableLimit(24); setCupName(""); setDesk("overview"); }}>{regions.map(r => <option key={r}>{r}</option>)}</select></label>
      <label>Season<br/><select className="compact-select" value={season} onChange={e => { setSeason(Number(e.target.value)); setExplorerKey(""); }}>{yearOptions.map(s => <option key={s} value={s}>{2025+s}/{String(2026+s).slice(-2)}</option>)}</select></label>
      <label>League country<br/><select className="compact-select" value={country} onChange={e => { setCountry(e.target.value); setSelected(""); setExplorerKey(""); setQuery(""); setRankingScope(e.target.value ? "league" : "all"); setTableLimit(24); if (mode === "overview") setDesk("leagues"); }}><option value="">All countries</option>{regionCountries.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Find country or league<br/><input className="compact-select" placeholder="Search competitions" value={query} onChange={e => {setQuery(e.target.value);setSelected("");setTableLimit(24); if (mode === "overview" && e.target.value) setDesk("leagues");}} /></label>
    </div>
    {mode === "overview" && <>
      <nav aria-label="Overview sections" style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>{([ ["overview", "Overview"], ["leagues", "League tables"], ["cups", "Cups & internationals"], ["awards", "Awards"], ["news", "News"] ] as const).map(([id, label]) =>
        <button key={id} aria-pressed={desk === id} className={desk === id ? "button button-primary" : "button button-secondary"} onClick={() => setDesk(id)}>{label}</button>)}</nav>
      {desk === "overview" && <>
      <section aria-label="Competition explorer" className="panel" style={{ padding: 8, marginBottom: 8 }}>
        <div className="section-heading"><div><p className="eyebrow">COMPETITION EXPLORER</p>
          <h3>{region === "World" ? "World" : regionTitles[region] ?? region} competition desk</h3></div>
          <label>Competition<br/><select className="compact-select" value={explorerCup ? `cup:${explorerCup.name}` : explorerLeague ? `league:${explorerLeague.id}` : ""}
            onChange={e => setExplorerKey(e.target.value)}>
            <optgroup label="Domestic leagues">{[...matches].sort((a,b) => a.country.localeCompare(b.country) || a.tier-b.tier || a.name.localeCompare(b.name))
              .map(l => <option key={l.id} value={`league:${l.id}`}>{l.country} · {competitionDisplayName(l.name)}</option>)}</optgroup>
            {!!continental.length && <optgroup label="Continental club cups">{continental.map(c =>
              <option key={c.name} value={`cup:${c.name}`}>{competitionDisplayName(c.name)}</option>)}</optgroup>}
            {!!(domesticCompetitions.length || managedDomestic.length) && <optgroup label="Domestic cups">{[...domesticCompetitions, ...managedDomestic].map(c =>
              <option key={c.name} value={`cup:${c.name}`}>{c.country} · {competitionDisplayName(c.name)}</option>)}</optgroup>}
          </select></label>
        </div>
        {explorerLeague && <>
          <div className="section-heading"><div><strong>{competitionDisplayName(explorerLeague.name)}</strong> <small>· {explorerLeague.country} · Tier {explorerLeague.tier}</small></div>
            <button className="text-button" onClick={() => onLeague(explorerLeague.id)}>Open league</button></div>
          {tableFor(explorerLeague.id)?.length ? <div className="data-table-wrap" style={{ maxHeight: 260, overflow: "auto" }}>
            <table className="data-table"><thead><tr><th>Pos</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th></tr></thead>
              <tbody>{tableFor(explorerLeague.id)!.map((r,i) => <tr key={r.clubId || r.club}><td>{i+1}</td>
                <td>{r.clubId ? <button className="text-button" onClick={() => onClub(r.clubId)}>{r.club}</button> : r.club}</td>
                <td>{r.played}</td><td>{r.wins ?? "—"}</td><td>{r.draws ?? "—"}</td><td>{r.losses ?? "—"}</td>
                <td>{r.goalsFor}</td><td>{r.goalsAgainst}</td><td>{r.goalsFor-r.goalsAgainst}</td><td><strong>{r.points}</strong></td></tr>)}</tbody>
            </table></div> : <p><small>{current && career.round <= 1 ? "Season has not started." : standingsStatus || "Standings have not been recorded yet."}</small></p>}
          <CompetitionLeaderboards key={explorerLeague.id + ":" + season} rows={explorerRows} clubNames={clubNames} onPlayer={openLeader}
            status={liveReview || review === "loading" ? "Loading additional player records…" : undefined}/>
        </>}
        {explorerCup && <ContinentalOverviewCard key={explorerCup.name + ":" + season} competition={explorerCup} career={career} current={current}
          season={season} clubNames={clubNames} playerIndex={playerIndex} onClub={onClub} onPlayer={openLeader}
          fixturesOverride={current ? explorerCup.name === career.domesticCup?.name ? career.domesticCupFixtures ?? []
            : continentalFixturesByName.get(explorerCup.name) ?? [] : explorerCup.matches ?? []} initiallyOpen/>}
        {!explorerLeague && !explorerCup && <p>No competitions match these filters.</p>}
        <details className="panel" style={{ padding: 8, marginTop: 8 }} onToggle={e => setDomesticExplorerOpen(e.currentTarget.open)}>
          <summary>Domestic cups by country</summary>
          {domesticExplorerOpen && <RegionalCupDirectory key={`overview:${region}:${season}:${country}`} career={career} region={region} season={season}
            clubNames={clubNames} selectedCountry={country}/>}
        </details>
      </section>
      <section aria-label="Combined competition rankings">
        <h3>{country || (region === "World" ? "World" : regionTitles[region] ?? region)} player rankings · Top 20</h3>
        <label>Competition scope <select className="compact-select" value={rankingScope} onChange={e => setRankingScope(e.target.value as typeof rankingScope)}>
          {!country && <option value="all">All competitions</option>}<option value="league">Domestic leagues</option>{!country && <option value="continental">Continental club cups</option>}
        </select></label>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,160px),1fr))",gap:6,marginTop:8}}>
          {metrics.map(([id,label]) => {
            const leader = rankings.get(id)?.[0];
            return <button key={id} type="button" aria-pressed={metric === id} className={metric === id ? "button button-primary" : "button button-secondary"}
              style={{textAlign:"left",display:"grid",gap:3,padding:8}} onClick={() => setMetric(id)}>
              <small>{label}</small><strong>{leader?.name ?? "No record yet"}</strong>
              {leader && <small>{leader[id]?.toFixed(id === "rating" ? 2 : 0)} · {clubNames.get(leader.clubId) ?? leader.clubId}</small>}
            </button>;
          })}
        </div>
        <p><small>Recorded performances are combined for each player. Ratings are weighted by appearances.</small></p>
        {(liveReview || review === "loading") && <p role="status"><small>Loading additional competition records…</small></p>}
        {review === "partial" && <p role="status"><small>Some archived records could not be loaded.</small></p>}
        {combinedLeaders.length ? <div className="data-table-wrap" style={{maxHeight:320,overflow:"auto"}}><table className="data-table"><thead><tr><th>Pos</th><th>Player</th><th>Competition</th><th>Apps</th><th>Goals</th><th>Assists</th><th>CS</th><th>Rating</th></tr></thead><tbody>
          {combinedLeaders.map((p,i) => <tr key={p.id}><td>{i+1}</td><td><button className="text-button" onClick={() => openLeader(p)}>{p.name}</button></td><td>{competitionDisplayName(p.leagueId)}</td><td>{p.appearances}</td><td>{p.goals}</td><td>{p.assists}</td><td>{p.cleanSheets}</td><td>{p.rating?.toFixed(2) ?? "—"}</td></tr>)}
        </tbody></table></div> : <p>No qualifying competition evidence recorded yet.</p>}
      </section>
      <h3>{country ? `${country} top-tier leagues` : query.trim() ? "Matching top-tier leagues" : `Top 10 ${region === "World" ? "world" : region} leagues`}</h3>
      <p><small>Ranked by average club reputation.</small></p>
      {current && career.round <= 1 && <p><small>Pre-season tables are shown alphabetically until results are recorded.</small></p>}
      <div className="regional-league-grid">{topLeagues.map((l,i) => {
        const rows = tableFor(l.id);
        const highlights = leagueHighlights.get(l.id);
        return <article className="panel regional-league-card" key={l.id}><header><span className="regional-rank">{String(i+1).padStart(2,"0")}</span><div><button className="text-button" onClick={() => openLeagueDetail(l.id)}>{competitionDisplayName(l.name)}</button><small>{l.country}</small></div></header>
          {!rows?.length && <small>{current && career.round <= 1 ? "Season has not started" : "Standings pending"}</small>}{current && snapshots[l.id] && <div><small>Round {snapshots[l.id].round} · background simulation</small></div>}
          {!!rows?.length && <div className="data-table-wrap" style={{maxHeight: 220, overflow: "auto"}}>
            <table className="data-table"><thead><tr><th>Pos</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>
              {rows.map((r,j) => <tr key={r.clubId || r.club}><td>{j+1}</td><td>{r.clubId ? <button className="text-button" onClick={() => onClub(r.clubId)}>{r.club}</button> : r.club}</td>
                <td>{r.played}</td><td>{r.goalsFor-r.goalsAgainst}</td><td>{r.points}</td></tr>)}
            </tbody></table></div>}
          {highlights?.some(Boolean) && <div>{metrics.map(([key, label], index) => { const leader = highlights[index]; return leader && <div key={key}><small>{label} · </small><button className="text-button" onClick={() => openLeader(leader)}>{leader.name}</button> <strong>{leader[key]?.toFixed(key === "rating" ? 2 : 0)}</strong></div>; })}</div>}
          <div><button className="text-button" onClick={() => openLeagueDetail(l.id)}>League dashboard</button> · <button className="text-button" onClick={() => onLeague(l.id)}>Open league</button></div></article>;
      })}</div>
      {!!remainingOverviewLeagues.length && <section aria-label="More regional league tables" className="panel" style={{padding:8, marginTop:8}}>
        <button type="button" className="button button-secondary" aria-expanded={overviewTablesOpen}
          onClick={() => setOverviewTablesOpen(open => !open)}>{overviewTablesOpen ? "▾" : "▸"} All remaining league tables · {remainingOverviewLeagues.length}</button>
        {overviewTablesOpen && <>
          <p><small>Browse other countries and divisions in {region === "World" ? "the world" : region}. Open a league for its player leaders.</small></p>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,340px),1fr))",gap:8,alignItems:"start"}}>
            {remainingOverviewLeagues.slice(0, overviewTableLimit).map(league => <RegionalLeagueCard key={league.id}
              league={league} career={career} season={season} rows={tableFor(league.id)} round={current ? snapshots[league.id]?.round : undefined}
              active={activeIds.has(league.id)} live={live} clubNames={clubNames} onClub={onClub} onPlayer={openLeader} onLeague={onLeague}
              focused={false} onOpen={() => { if (current) setOpenedCountries(p => p.includes(league.country) ? p : [...p, league.country]); }} />)}
          </div>
          {remainingOverviewLeagues.length > overviewTableLimit && <button type="button" className="button button-secondary"
            onClick={() => setOverviewTableLimit(n => n + 12)}>Show 12 more leagues</button>}
        </>}
      </section>}
      <section aria-label="Regional news highlights" className="panel" style={{padding:8, marginTop:8}}>
        <div className="section-heading"><h3>{region === "World" ? "World news" : `${regionTitles[region] ?? region} news`}</h3>
          <button className="text-button" onClick={() => setDesk("news")}>All news</button></div>
        {scopedNews.slice(0,3).map(n => <div key={n.id}><strong>{n.headline}</strong> <small>· {n.date}</small></div>)}
        {!scopedNews.length && <small>No stories recorded for this season yet.</small>}
      </section>
      {!!continental.length && <section aria-label="Continental club cups" className="panel" style={{padding:8, marginTop:8}}>
        <div className="section-heading"><h3>{region === "World" ? "Continental club cups" : `${regionTitles[region] ?? region} club cups`}</h3>
          <button className="text-button" onClick={() => setDesk("cups")}>All cups</button></div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,190px),1fr))",gap:6}}>
          {continental.map(c => <ContinentalOverviewCard key={`${c.season}:${c.name}`} competition={c} career={career}
            current={current} season={season} clubNames={clubNames} playerIndex={playerIndex} onClub={onClub} onPlayer={openLeader}
            fixturesOverride={current ? continentalFixturesByName.get(c.name) ?? [] : c.matches ?? []} compact/>)}
        </div>
      </section>}
      </>}
      {desk === "cups" && <>
      <RegionalCupDirectory key={region + ":" + season} career={career} region={region} season={season} clubNames={clubNames} selectedCountry={country}/>
      {!!continental.length && <section aria-label="Continental competitions">
        <h3>{region === "World" ? "Continental competitions" : `${region} continental competitions`}</h3>
        {continental.map(c => <ContinentalOverviewCard key={`${c.season}:${c.name}`} competition={c} career={career} current={current} season={season} clubNames={clubNames} playerIndex={playerIndex} onClub={onClub} onPlayer={openLeader} fixturesOverride={current ? continentalFixturesByName.get(c.name) ?? [] : c.matches ?? []} initiallyOpen/>)}
      </section>}
      {!!(domesticCompetitions.length || managedDomestic.length) && <section aria-label="Domestic competition standings">
        <h3>Domestic cups &amp; shields</h3>
        {managedDomestic.map(c => <ContinentalOverviewCard key={`${c.season}:${c.name}`} competition={c} career={career} current={current} season={season}
          clubNames={clubNames} playerIndex={playerIndex} onClub={onClub} onPlayer={openLeader}
          fixturesOverride={current ? career.domesticCupFixtures ?? [] : c.matches ?? []}/>)}
        {domesticCompetitions.map(c => <ContinentalOverviewCard key={`${c.season}:${c.name}`} competition={c} career={career} current={current} season={season}
          clubNames={clubNames} playerIndex={playerIndex} onClub={onClub} onPlayer={openLeader}
          fixturesOverride={current ? continentalFixturesByName.get(c.name) ?? [] : c.matches ?? []}/>)}
      </section>}
      {cup && <><h3>{region === "World" ? "Continental & cup" : region} competitions</h3>
        <h4>Combined continental leaders · {metrics.find(m => m[0] === metric)?.[1]}</h4>
        {rankCompetitionLeaders(continentalRecords, metric).length ? <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Pos</th><th>Player</th><th>Competition</th><th>Apps</th><th>Goals</th><th>Assists</th><th>CS</th><th>Rating</th></tr></thead><tbody>{rankCompetitionLeaders(continentalRecords, metric).map((p,i) => <tr key={p.leagueId+":"+p.id}><td>{i+1}</td><td><button className="text-button" onClick={() => openLeader(p)}>{p.name}</button></td><td>{competitionDisplayName(p.leagueId)}</td><td>{p.appearances}</td><td>{p.goals}</td><td>{p.assists}</td><td>{p.cleanSheets}</td><td>{p.rating?.toFixed(2) ?? "—"}</td></tr>)}</tbody></table></div> : <p>No continental player match evidence recorded yet.</p>}
        <label>Competition <select className="compact-select" value={cup.name} onChange={e => setCupName(e.target.value)}>{cups.map(c => <option key={c.name} value={c.name}>{competitionDisplayName(c.name)} · {c.country ?? c.continent}</option>)}</select></label>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:8,marginTop:8}}>
          {cup.format === "league-phase" && <article className="panel" style={{padding:8}}><h4>League phase standings</h4><div className="data-table-wrap" style={{maxHeight:320,overflow:"auto"}}><table className="data-table"><thead><tr><th>Pos</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>{cupTable.map((r,i) => <tr key={r.id}><td>{i+1}</td><td><button className="text-button" onClick={() => onClub(r.id)}>{clubNames.get(r.id) ?? r.id}</button></td><td>{r.played}</td><td>{r.goalsFor-r.goalsAgainst}</td><td>{r.points}</td></tr>)}</tbody></table></div></article>}
          <article className="panel" style={{padding:8}}><h4>Competition leaders · {metrics.find(m => m[0] === metric)?.[1]}</h4>
            {cupLeaders.map((p,i) => <div key={p.id}>{i+1}. <button className="text-button" onClick={() => openLeader(p)}>{p.name}</button> · {p[metric]?.toFixed(metric === "rating" ? 2 : 0)}</div>)}
            {!cupLeaders.length && <small>No recorded player match evidence yet.</small>}
          </article>
          <article className="panel" style={{padding:8}}><h4>Recent results</h4>{cupFixtures.filter(f => f.played).sort((a,b) => b.date.localeCompare(a.date)).slice(0,8).map(f => <div key={f.id}>{clubNames.get(f.homeClubId) ?? f.homeClubId} {f.homeGoals}–{f.awayGoals} {clubNames.get(f.awayClubId) ?? f.awayClubId} <small>· {f.competitionPhase === "league" ? "League phase" : cup.leagueRounds ? continentalPhase(f.competitionRound ?? 1,cup.leagueRounds) : `Round ${f.competitionRound}`}</small></div>)}
            {!cupFixtures.some(f => f.played) && <small>No results recorded yet.</small>}</article>
        </div></>}
      {!!internationalFixtures.length && <><h3>International competitions · {region}</h3>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:8}}>
          {internationalGroups.map(g => <details className="panel" key={g.group} style={{padding:8}}><summary>{g.group} · Nations League</summary>
            <table className="data-table"><thead><tr><th>Country</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>{g.standings.map(s => <tr key={s.country}><td>{s.country}</td><td>{s.played}</td><td>{s.goalDifference}</td><td>{s.points}</td></tr>)}</tbody></table>
          </details>)}
          <article className="panel" style={{padding:8}}><h4>International top scorers</h4>
            {internationalScorers.map((s,i) => <div key={s.id}>{i+1}. <button className="text-button" onClick={() => onPlayer(s.id)}>{s.name}</button> · {s.country} · {s.goals}</div>)}
            {!internationalScorers.length && <small>No international goals recorded yet.</small>}
          </article>
          <article className="panel" style={{padding:8}}><h4>Recent international results</h4>
            {internationalFixtures.filter(f => f.played).sort((a,b) => b.date.localeCompare(a.date)).slice(0,8).map(f => <div key={f.id}>{f.homeCountry} {f.homeGoals}–{f.awayGoals} {f.awayCountry} <small>· {f.competition}</small></div>)}
            {!internationalFixtures.some(f => f.played) && <small>No results recorded yet.</small>}
          </article>
        </div></>}
      </>}
      {desk === "leagues" && <>
      <section aria-label="League desk">
        <h3>League desk</h3>
        <div style={{display:"flex", gap:8, alignItems:"end", flexWrap:"wrap", marginBottom:8}}>
          <label>Inspect a league<br/><select className="compact-select" value={deskLeague?.id ?? ""} onChange={e => openLeagueDetail(e.target.value)}>
            {!deskLeague && <option value="">No matching leagues</option>}{matches.map(l => <option key={l.id} value={l.id}>{competitionDisplayName(l.name)} · {l.country}</option>)}
          </select></label>
        </div>
        {deskLeague && <RegionalLeagueCard key={`${deskLeague.id}:${season}`} league={deskLeague} career={career} season={season}
          rows={tableFor(deskLeague.id)}
          round={current ? snapshots[deskLeague.id]?.round : undefined} active={activeIds.has(deskLeague.id)} live={live} clubNames={clubNames}
          onClub={onClub} onPlayer={openLeader} onLeague={onLeague} focused={false} initiallyOpen
          onOpen={() => { if (current) setOpenedCountries(p => p.includes(deskLeague.country) ? p : [...p, deskLeague.country]); }} />}
      </section>
      <h3>{country || (region === "World" ? "World" : regionTitles[region] ?? region)} league tables</h3>
      <p>Open any league to inspect its full standings. Tables appear when results have been recorded.</p>
      {standingsStatus && <p role="status"><small>{standingsStatus}</small></p>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%, 340px),1fr))",gap:8,alignItems:"start"}}>
        {leagueDirectory.map(({league, rows}) => <RegionalLeagueCard key={league.id} league={league} career={career} season={season}
          rows={rows} round={current ? snapshots[league.id]?.round : undefined} active={activeIds.has(league.id)}
          live={live} clubNames={clubNames} onClub={onClub} onPlayer={openLeader} onLeague={onLeague} focused={focusLeague === league.id}
          onOpen={() => { if (current) setOpenedCountries(p => p.includes(league.country) ? p : [...p, league.country]); }} />)}
      </div>
      {matches.length > tableLimit && <button className="button button-secondary" onClick={() => setTableLimit(n => n + 24)}>Show more league tables · {matches.length - tableLimit} remaining</button>}
      </>}
      {desk === "news" && <>
      <h3>{country ? `${country} news` : region === "World" ? "World news" : `${region} news`}</h3>{scopedNews.map(n => <details className="panel" style={{padding: 8}} key={n.id}>
        <summary><strong>{n.headline}</strong> <small>· {n.date}</small></summary>
        <p>{n.body}</p>{n.source && <small>{n.source}</small>}
      </details>)}
      {!scopedNews.length && <p>No stories recorded for this selection yet.</p>}
      <button className="text-button" onClick={onNews}>Open newsroom</button>
      </>}
    </>}
    {(mode === "awards" || desk === "awards") && <section aria-label="League honours">
      <label>Competition <select className="compact-select" value={chosen?.id ?? ""} onChange={e => setSelected(e.target.value)}>{matches.map(l => <option key={l.id} value={l.id}>{competitionDisplayName(l.name)} · {l.country}</option>)}</select></label>
      {chosen && <><CompetitionBadge name={chosen.name}/><h4>Monthly awards</h4>
        {monthly.slice().reverse().map(a => <article key={a.id}><strong>{awardDisplayName(a.kind)}</strong> · {a.winnerName} · {a.month}{a.team && <details><summary>Selected XI</summary>{a.team.map(p => <div key={p.playerId}>{p.position} · {p.playerName}</div>)}</details>}</article>)}
        {!monthly.length && <p>No completed monthly awards recorded.</p>}
        <h4>Season honours</h4>{(career.awardHistory ?? []).filter(a => a.leagueId === chosen.id && a.season === season).map(a => <article key={a.id}>{awardDisplayName(a.award)} · {a.playerName}</article>)}
        {recordedManagerAwards.map(a => <article key={a.id}>{awardDisplayName(a.award)} · {a.managerName}</article>)}
        {archived?.playerAwards?.map(a => <article key={a.id}>{awardDisplayName(a.award)} · {a.playerName}</article>)}
        {managerAward && !recordedManagerAwards.some(a => a.id === managerAward.id) && <article>{awardDisplayName(managerAward.award)} · {managerAward.managerName}</article>}
        {archived?.teamOfSeason?.length === 11 && <details><summary>Team of the Season</summary>{archived.teamOfSeason.map(p => <div key={p.playerId}>{p.position} · {p.playerName}</div>)}</details>}
      </>}
    </section>}
    {(mode === "awards" || desk === "awards") && <><h3>{region === "World" ? "World & continental honours" : `${regionTitles[region] ?? region} honours`}</h3>{honours.map(a => <article key={a.id}><strong>{awardDisplayName(a.award)}</strong> · {a.leagueName} · {a.playerName}</article>)}
      {region === "World" && (career.worldTeamOfSeason ?? []).filter(t => t.season === season).map(t => <details key={t.season}><summary>World Team of the Season</summary>{t.players.map(p => <div key={p.playerId}>{p.position} · {p.playerName} · {p.clubName}</div>)}</details>)}
      {!honours.length && <p>Yearly honours are published after the season review.</p>}
      <h3>Cup honours</h3>{cups.filter(c => c.awards?.length).map(c => <details key={c.name}><summary>{competitionDisplayName(c.name)}</summary>{c.awards!.map(a => <div key={a.id}>{awardDisplayName(a.award)} · {a.playerName}</div>)}</details>)}
      {!cups.some(c => c.awards?.length) && <p>Cup honours are published when the competition finishes.</p>}</>}
    <button className="button button-secondary" onClick={onFixtures}>Competition fixtures & cups</button>
  </section>;
}
