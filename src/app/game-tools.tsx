"use client";

import { useMemo, useState } from "react";
import { getEditorChanges, validateEditorChanges } from "@/lib/editor-review";
import { getCalendarDate } from "@/lib/game";
import { ArrowLeft, Database, Download, Save, Settings2, Users, Wallet } from "lucide-react";
import type { Career, Club, Player, PlayerAttributeKey, Position } from "@/lib/game";
import { CLUB_OPTIONS, editPlayerAttribute, formatMoney, getClubArchiveProfile, getClubFinancialForecast, getClubSackingPoint, getReadableClubLabel, getTransferPlayer } from "@/lib/game";
import type { GameSettings } from "@/lib/game-settings";
import { CURRENCIES } from "@/lib/game-settings";
import { applyDatabasePack, createDatabasePack, parseDatabasePack } from "@/lib/database-packs";
import { exportDatabaseArchive, importDatabaseArchive, parseDatabaseArchiveFiles } from "@/lib/database-pack-archive";
import "./database-packs.css";
import { CompetitionEditor } from "./competition-editor";
import { ClubIdentityEditor, StaffEditor, PlayerPositionEditor } from "./world-editor";
import { browseWorldPlayers, listWorldPlayersForClub, searchWorldDatabase } from "@/lib/world-database";
import { EditorClubDirectory } from "./editor-club-directory";
import { EditorFinanceFields } from "./editor-finance-fields";
import { EditorGroundFields } from "./editor-ground-fields";
import { EditorContractFields } from "./editor-contract-fields";
import { EditorClubStrategy } from "./editor-club-strategy";
import "./editor-workspace.css";
import { StorageHealthPanel } from "./storage-health-panel";

type EditorTab = "Clubs" | "Players" | "Finances" | "Competitions" | "Identity" | "Staff";
const EDITOR_PLAYER_ATTRIBUTES: { key: PlayerAttributeKey; label: string }[] = [
  { key: "pace", label: "Pace" }, { key: "shooting", label: "Shooting" }, { key: "passing", label: "Passing" }, { key: "dribbling", label: "Dribbling" },
  { key: "defending", label: "Defending" }, { key: "physical", label: "Physical" }, { key: "vision", label: "Vision" }, { key: "crossing", label: "Crossing" },
  { key: "finishing", label: "Finishing" }, { key: "tackling", label: "Tackling" }, { key: "strength", label: "Strength" }, { key: "stamina", label: "Stamina" },
  { key: "kicking", label: "Kicking" }, { key: "jumping", label: "Jumping" }, { key: "commandOfArea", label: "Command of area" }, { key: "shotStopping", label: "Shot stopping" }, { key: "reflexes", label: "Reflexes" }, { key: "communication", label: "Communication" },
  { key: "reactions", label: "Reactions" }, { key: "handling", label: "Handling" }, { key: "positioning", label: "Positioning" }, { key: "composure", label: "Composure" },
];

export function EditorStartPanel({ onBack, onPreGame, onInGame }: { onBack: () => void; onPreGame: () => void; onInGame: () => void }) {
  return <section className="game-tools-page editor-entry-page">
    <header className="game-tools-heading"><span className="game-tools-icon"><Database size={20} /></span><div><p className="eyebrow">EDITOR TOOLS</p><h1>Editors</h1><p>Choose when to make changes to the football world.</p></div><button type="button" className="button button-secondary" onClick={onBack}><ArrowLeft size={15} /> Back</button></header>
    <div className="editor-entry-card"><span className="editor-entry-mark"><Database size={22} /></span><div><p className="eyebrow">WORLD DATABASE · FREE</p><h2>Pre-Game Editor</h2><p>Customise the starting database for future careers on this device.</p><div className="editor-start-actions"><button type="button" className="button button-primary" onClick={onPreGame}>Open Pre-Game Editor</button></div></div></div>
    <div className="editor-entry-card"><span className="editor-entry-mark"><Database size={22} /></span><div><p className="eyebrow">LIVE CAREER · £4.99</p><h2>In-Game Editor</h2><p>Edit clubs, players, staff and finances in an existing career. Requires full game access.</p><div className="editor-start-actions"><button type="button" className="button button-secondary" onClick={onInGame}>View In-Game Editor</button></div></div></div>
    <footer className="editor-footer"><span>The In-Game Editor is a one-time purchase. Pre-Game editing is free from the main menu.</span></footer>
  </section>;
}

export function SettingsPanel({ settings, onChange, onBack, inCareer = false }: {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
  onBack: () => void;
  inCareer?: boolean;
}) {
  const set = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => onChange({ ...settings, [key]: value });
  return <section className="game-tools-page">
    <header className="game-tools-heading"><span className="game-tools-icon"><Settings2 size={20} /></span><div><p className="eyebrow">GAME PREFERENCES</p><h1>Settings</h1><p>Set how The Club displays the world and runs matchdays.</p></div><button className="button button-secondary" onClick={onBack}><ArrowLeft size={15} /> Back</button></header>
    <div className="game-settings-grid">
      <label className="game-setting-card"><span><strong>Currency</strong><small>Display club budgets and values in your chosen currency.</small></span><select value={settings.currency} onChange={(event) => set("currency", event.target.value as GameSettings["currency"])}>{CURRENCIES.map((currency) => <option key={currency.code} value={currency.code}>{currency.label}</option>)}</select><em>Converted from the game’s base pound values using fixed in-game rates.</em></label>
      <label className="game-setting-card"><span><strong>Date format</strong><small>Fixtures, birthdays and season dates.</small></span><select value={settings.dateFormat} onChange={(event) => set("dateFormat", event.target.value as GameSettings["dateFormat"])}><option value="UK">DD/MM · UK</option><option value="US">MM/DD · US</option><option value="ISO">YYYY-MM-DD · ISO</option></select></label>
      <label className="game-setting-card"><span><strong>Time format</strong><small>Kick-off times in the match centre.</small></span><select value={settings.timeFormat} onChange={(event) => set("timeFormat", event.target.value as GameSettings["timeFormat"])}><option>24-hour</option><option>12-hour</option></select></label>
      <label className="game-setting-card"><span><strong>Measurement units</strong><small>Pitch dimensions and ground measurements.</small></span><select value={settings.units} onChange={(event) => set("units", event.target.value as GameSettings["units"])}><option>Metric</option><option>Imperial</option></select></label>
      <label className="game-setting-card"><span><strong>Career difficulty</strong><small>Sets opening budgets and board confidence in a new career.</small></span><select value={settings.difficulty} onChange={(event) => set("difficulty", event.target.value as GameSettings["difficulty"])}><option>Relaxed</option><option>Standard</option><option>Challenging</option></select></label>
      <label className="game-setting-card"><span><strong>Interface density</strong><small>Adjust spacing on this device.</small></span><select value={settings.density ?? "Compact"} onChange={e => set("density", e.target.value as GameSettings["density"])}><option>Compact</option><option>Comfortable</option></select></label>
      <label className="game-setting-toggle"><span><strong>Reduce motion</strong><small>Disable decorative interface animation.</small></span><input type="checkbox" checked={!!settings.reducedMotion} onChange={e => set("reducedMotion", e.target.checked)} /><i /></label>
      <label className="game-setting-toggle"><span><strong>Higher contrast</strong><small>Strengthen text and panel borders.</small></span><input type="checkbox" checked={!!settings.highContrast} onChange={e => set("highContrast", e.target.checked)} /><i /></label>
      <div className="settings-density-preview" data-density={settings.density ?? "Compact"}><small>Layout preview</small><span>Player name <b>Condition 94%</b></span><span>Second player <b>Condition 88%</b></span></div>
      <label className="game-setting-toggle"><span><strong>Automatic saving</strong><small>Save changes to this browser as you play.</small></span><input type="checkbox" checked={settings.autosave} onChange={(event) => set("autosave", event.target.checked)} /><i /></label>
    </div>
    <StorageHealthPanel />
    <div className="game-tools-foot"><Save size={15} /> Settings save automatically on this device{inCareer ? " and apply to the current career" : ""}.</div>
  </section>;
}

function DatabaseEditorWorkspace({ career, setCareer, onBack, preGame = false }: {
  career: Career;
  setCareer: (career: Career) => void;
  onBack: () => void;
  preGame?: boolean;
}) {
  const [tab, setTab] = useState<EditorTab>("Clubs");
  const [clubId, setClubId] = useState(career.clubId);
  const [playerQuery, setPlayerQuery] = useState("");
  const [selectedPlayerId, setSelectedPlayerId] = useState(career.players[0]?.id ?? "");
  const [worldPlayerId, setWorldPlayerId] = useState("");
  const [worldLookup, setWorldLookup] = useState("");
  const [worldResults, setWorldResults] = useState<{ id: string; name: string; clubName: string }[]>([]);
  const [worldPage, setWorldPage] = useState(0);
  const [worldBrowseQuery, setWorldBrowseQuery] = useState("");
  const worldBrowse = useMemo(() => tab === "Players"
    ? worldBrowseQuery.trim() ? searchWorldDatabase(worldBrowseQuery, "All players", worldPage, 40) : browseWorldPlayers(worldPage, 40)
    : null, [tab, worldBrowseQuery, worldPage]);
  const [rosterClubId, setRosterClubId] = useState(career.clubId);
  const [rosterGroup, setRosterGroup] = useState<"First team" | "Reserve team" | "Academy">("First team");
  const localRoster = career.players.filter(item => item.clubId === rosterClubId && item.squadLevel === rosterGroup && !item.retired);

  const worldRoster = useMemo(() => tab === "Players" ? listWorldPlayersForClub(rosterClubId, rosterGroup, "", 0, 100) : { players: [], hasMore: false, total: 0 }, [tab, rosterClubId, rosterGroup]);
  const loadWorldPlayer = (id: string) => {
    const found = getTransferPlayer(career, id);
    if (!found) return;
    if (!career.players.some(item => item.id === id)) setCareer({ ...career, players: [...career.players, found] });
    setSelectedPlayerId(id); setWorldPlayerId(id);
  };
  const [packName, setPackName] = useState("Club database pack");
  const [packCreator, setPackCreator] = useState(career.manager);
  const [packDescription, setPackDescription] = useState("");
  const [packNotice, setPackNotice] = useState("");
  const [pendingPack, setPendingPack] = useState<ReturnType<typeof parseDatabasePack> | null>(null);
  const [packUndo, setPackUndo] = useState<{ before: Career; after: Career } | null>(null);
  const club = useMemo(() => getClubArchiveProfile(career, clubId), [career, clubId]);
  const selectClub = (id: string) => {
    if (!career.clubs.some(item => item.id === id) && !career.editorClubOverrides?.[id]) {
      setCareer({ ...career, editorClubOverrides: { ...career.editorClubOverrides, [id]: getClubArchiveProfile(career, id) } });
    }
    setClubId(id);
  };
  const filteredPlayers = useMemo(() => career.players.filter((player) => !playerQuery.trim() || `${player.name} ${player.nationality ?? ""} ${player.clubId ?? ""}`.toLowerCase().includes(playerQuery.trim().toLowerCase())).slice(0, 200), [career.players, playerQuery]);
  const player = career.players.find((item) => item.id === selectedPlayerId) ?? filteredPlayers[0];
  const financialForecast = useMemo(() => getClubFinancialForecast(career, club.id, 10), [career, club.id]);

  const updateClub = (patch: Partial<Club>) => {
    const next = { ...career, clubs: [...career.clubs] };
    const index = next.clubs.findIndex(item => item.id === club.id);
    if (index >= 0) next.clubs[index] = { ...club, ...patch };
    else next.editorClubOverrides = { ...career.editorClubOverrides, [club.id]: { ...club, ...patch } };
    setCareer(next);
  };
  const updateFinance = (key: "balance" | "transferBudget" | "wageBudget" | "debt", value: number) => updateClub({ [key]: Number.isFinite(value) ? Math.max(0, value) : 0 });
  const moveEditedPlayer = (destinationId: string) => {
    if (!player || (player.clubId ?? "") === destinationId) return;
    const next = structuredClone(career);
    const current = next.players.find(item => item.id === player.id);
    if (!current) return;
    const destination = destinationId ? getClubArchiveProfile(next, destinationId) : null;
    if (destination && !next.clubs.some(item => item.id === destination.id)) next.clubs.push(destination);
    current.clubHistory = (current.clubHistory ?? []).map(record => record.toSeason === null ? { ...record, toSeason: next.season } : record);
    current.clubId = destination?.id ?? null;
    current.contractYears = destination ? Math.max(1, current.contractYears) : 0;
    if (destination) current.clubHistory.push({ clubId: destination.id, clubName: destination.name, country: destination.country, fromSeason: next.season, toSeason: null, squadLevel: current.squadLevel ?? "First team", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
    setCareer(next);
  };
  const updatePlayer = (patch: Partial<Player>) => {
    const next = { ...career, players: career.players.map(item => item.id === player?.id ? { ...item, ...patch } : item) };
    setCareer(next);
  };
  const exportCareer = () => {
    const blob = new Blob([JSON.stringify(career, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${club.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-database.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const exportPack = (allClubs: boolean) => {
    try {
      const pack = createDatabasePack(career, allClubs ? career.clubs.map(c => c.id) : [club.id],
        { name: packName.trim() || "Club database pack", creator: packCreator.trim() || "Unknown", description: packDescription.trim() });
      const archive = exportDatabaseArchive(pack);
      const url = URL.createObjectURL(new Blob([new Uint8Array(archive).buffer], { type: "application/zip" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "the-club-" + pack.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".zip";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setPackNotice("Pack exported.");
    } catch (error) { setPackNotice(String(error)); }
  };

  return <section className="game-tools-page">
    <header className="game-tools-heading"><span className="game-tools-icon"><Database size={20} /></span><div><p className="eyebrow">{preGame ? "WORLD DATABASE" : "LIVE CAREER DATABASE"}</p><h1>{preGame ? "Pre-Game Editor" : "In-Game Editor"}</h1><p>Stage changes and review them before applying.</p></div><div className="game-tools-actions"><button className="button button-secondary" onClick={exportCareer}><Download size={15} /> Export database</button><button className="button button-secondary" onClick={onBack}><ArrowLeft size={15} /> Back</button></div></header>
    <div className="editor-toolbar"><div className="filter-tabs">{(["Clubs", "Players", "Finances", "Competitions", "Identity", "Staff"] as EditorTab[]).map((entry) => <button key={entry} className={tab === entry ? "selected" : ""} onClick={() => setTab(entry)}>{entry}</button>)}</div><span>{career.clubs.length} clubs · {career.players.length.toLocaleString("en-GB")} player records</span></div>
    <details className="panel database-pack-panel"><summary>Community Database Packs</summary>
      <h2>Community Database Packs</h2>
      <p>Export club, player, staff and league edits as a ZIP archive, or import a ZIP or JSON pack. Review the contents before applying changes to this career. Only share data you have permission to use.</p>
      <div className="editor-form-grid">
        <label>Pack name<input maxLength={100} value={packName} onChange={e => setPackName(e.target.value)} /></label>
        <label>Creator<input maxLength={100} value={packCreator} onChange={e => setPackCreator(e.target.value)} /></label>
        <label className="editor-wide">Description<textarea maxLength={2000} value={packDescription} onChange={e => setPackDescription(e.target.value)} /></label>
      </div>
      <div className="game-tools-actions">
        <button className="button button-secondary" onClick={() => exportPack(false)}>Export selected club</button>
        <button className="button button-secondary" onClick={() => exportPack(true)}>Export all clubs</button>
        <label className="button button-secondary">Import folder<input type="file" multiple {...{ webkitdirectory: "" }} className="pack-file-input" onChange={async e => {
          const selected = Array.from(e.target.files ?? []); e.target.value = "";
          if (!selected.length) return;
          try {
            if (selected.reduce((sum, file) => sum + file.size, 0) > 100_000_000) throw new Error("Folder exceeds the 100 MB limit.");
            const entries: Record<string, Uint8Array> = {};
            for (const file of selected) {
              const parts = file.webkitRelativePath.split("/");
              if (parts.length !== 2 || entries[parts[1]]) throw new Error("Use one folder with data files at its root.");
              entries[parts[1]] = new Uint8Array(await file.arrayBuffer());
            }
            setPendingPack(parseDatabaseArchiveFiles(entries)); setPackNotice("");
          } catch (error) { setPendingPack(null); setPackNotice(error instanceof Error ? error.message : "Unable to read folder."); }
        }} /></label>
        <label className="button button-secondary">Import pack<input type="file" accept=".zip,.json,application/zip,application/json" className="pack-file-input" onChange={async e => {
          const file = e.target.files?.[0]; e.target.value = "";
          if (!file) return;
          try {
            if (file.size > 100_000_000) throw new Error("Pack exceeds the 100 MB limit.");
            const pack = file.name.toLowerCase().endsWith(".zip")
              ? importDatabaseArchive(new Uint8Array(await file.arrayBuffer()))
              : parseDatabasePack(JSON.parse(await file.text()));
            setPendingPack(pack); setPackNotice("");
          } catch (error) { setPendingPack(null); setPackNotice(error instanceof Error ? error.message : "Unable to read pack."); }
        }} /></label>
      </div>
      {pendingPack && <div className="inline-notice"><span>{pendingPack.name} · {pendingPack.creator} · {pendingPack.clubs.length} clubs · {pendingPack.players.length} players. {pendingPack.description}</span>
        <button className="button button-primary" onClick={() => {
          const result = applyDatabasePack(career, pendingPack);
          setPackUndo({ before: career, after: result.career });
          setCareer(result.career); setPendingPack(null);
          setPackNotice("Imported " + result.appliedClubs + " clubs and " + result.appliedPlayers + " players, " + result.appliedStaff + " staff and " + result.appliedCompetitions + " competition changes. " + result.skipped + " unmatched records skipped.");
        }}>Apply to career</button><button className="button button-secondary" onClick={() => setPendingPack(null)}>Cancel</button></div>}
      {packNotice && <p role="status">{packNotice}</p>}
      {packUndo && career === packUndo.after && <button type="button" className="button button-secondary" onClick={() => {
        setCareer(packUndo.before); setPackUndo(null); setPackNotice("Database import reverted.");
      }}>Undo last import</button>}
    </details>
    {tab === "Identity" && <ClubIdentityEditor key={club.id} career={career} club={club} setCareer={setCareer} />}
    {tab === "Staff" && <StaffEditor key={club.id} career={career} club={club} setCareer={setCareer} />}
    {tab === "Competitions" && <CompetitionEditor career={career} setCareer={setCareer} preGame={preGame} />}
    {tab === "Players" && <section className="editor-world-directory" aria-label="Worldwide player database">
      <header><div><p className="eyebrow">WORLD DATABASE</p><h2>All players</h2></div><span>{worldBrowse?.total.toLocaleString("en-GB")} records</span></header>
      <label>Search worldwide players<input type="search" value={worldBrowseQuery} placeholder="Player or club name" onChange={event => { setWorldBrowseQuery(event.target.value); setWorldPage(0); }} /></label>
      <div className="editor-world-player-list">{worldBrowse?.players.map(item => <button type="button" key={item.id} aria-pressed={selectedPlayerId === item.id} onClick={() => loadWorldPlayer(item.id)}>
        <strong>{item.name}</strong><span>{item.clubName}</span><small>{item.position} · {item.age}</small>
      </button>)}</div>
      <div className="editor-world-pagination"><button type="button" disabled={!worldPage} onClick={() => setWorldPage(page => page - 1)}>Previous</button><span>Page {worldPage + 1}</span><button type="button" disabled={!worldBrowse?.hasMore} onClick={() => setWorldPage(page => page + 1)}>Next</button></div>
    </section>}
    {tab !== "Players" && tab !== "Competitions" && <><EditorClubDirectory clubs={[...CLUB_OPTIONS.map(item => career.clubs.find(c => c.id === item.id) ?? career.editorClubOverrides?.[item.id] ?? item), ...career.clubs.filter(item => !CLUB_OPTIONS.some(c => c.id === item.id))]} selectedId={club.id} onSelect={selectClub} /><div className="editor-club-select"><strong>{getReadableClubLabel(career, club.id, club.name)} · {club.leagueId}</strong></div></>}
    {tab === "Clubs" && <div className="editor-form-grid">
      <label>Club name<input value={club.name} maxLength={60} onChange={(event) => updateClub({ name: event.target.value, shortName: event.target.value.slice(0, 3).toUpperCase() })} /></label>
      <label>Town / city<input value={club.city} maxLength={48} onChange={(event) => updateClub({ city: event.target.value })} /></label>
      <label>Country<input value={club.country} maxLength={48} onChange={(event) => updateClub({ country: event.target.value })} /></label>
      <label>Region<input value={club.region} maxLength={48} onChange={(event) => updateClub({ region: event.target.value })} /></label>
      <label>Club reputation<input type="number" min="1" max="100" value={club.reputation} onChange={(event) => updateClub({ reputation: Math.max(1, Math.min(100, Number(event.target.value))) })} /></label>
      <label>Season target · top<input type="number" min="1" value={club.targetPosition} onChange={(event) => updateClub({ targetPosition: Math.max(1, Number(event.target.value)) })} /></label>
      <label>Board sacking pressure point<input type="number" min="35" max="100" value={getClubSackingPoint(club)} onChange={(event) => updateClub({ managerSackingPoint: Math.max(35, Math.min(100, Math.round(Number(event.target.value)))) })} /><small>Hidden from normal career screens · lower values mean a shorter board fuse.</small></label>
      <label>Stadium name<input value={club.stadium.name} maxLength={60} onChange={(event) => updateClub({ stadium: { ...club.stadium, name: event.target.value } })} /></label>
      <label>Stadium capacity<input type="number" min="100" value={club.stadium.capacity} onChange={(event) => updateClub({ stadium: { ...club.stadium, capacity: Math.max(100, Number(event.target.value)) } })} /></label>
      <label>Founded Year<input type="number" min="1800" max="2100" value={club.foundedYear ?? 1900} onChange={e => updateClub({ foundedYear: Math.max(1800, Math.min(2100, Number(e.target.value))) })} /></label>
      <label>Nickname<input maxLength={60} value={club.nickname ?? ""} onChange={e => updateClub({ nickname: e.target.value })} /></label>
      {(["academyLevel", "trainingLevel", "scoutLevel"] as const).map(key => <label key={key}>{({ academyLevel: "Academy Level", trainingLevel: "Training Level", scoutLevel: "Scouting Level" })[key]}<input type="number" min="1" max="20" value={club[key]} onChange={e => updateClub({ [key]: Math.max(1, Math.min(20, Math.round(Number(e.target.value)))) })} /></label>)}
      {(["boardTrust", "supporterConfidence"] as const).map(key => <label key={key}>{key === "boardTrust" ? "Board Trust" : "Supporter Confidence"}<input type="number" min="0" max="100" value={club[key]} onChange={e => updateClub({ [key]: Math.max(0, Math.min(100, Number(e.target.value))) })} /></label>)}
      <label>Stadium Opened<input type="number" min="1800" max="2100" value={club.stadium.openedYear ?? 1950} onChange={e => updateClub({ stadium: { ...club.stadium, openedYear: Math.max(1800, Math.min(2100, Number(e.target.value))) } })} /></label>
      <label>Floodlight Level<input type="number" min="0" max="5" value={club.stadium.floodlights} onChange={e => updateClub({ stadium: { ...club.stadium, floodlights: Math.max(0, Math.min(5, Number(e.target.value))) } })} /></label>
      <label>Pitch Quality<input type="number" min="1" max="5" value={club.stadium.pitchQuality} onChange={e => updateClub({ stadium: { ...club.stadium, pitchQuality: Math.max(1, Math.min(5, Number(e.target.value))) } })} /></label>
      <label>Home colour<input type="color" value={club.colors[0]} onChange={(event) => updateClub({ colors: [event.target.value, club.colors[1]] })} /></label>
      <label>Second colour<input type="color" value={club.colors[1]} onChange={(event) => updateClub({ colors: [club.colors[0], event.target.value] })} /></label>
      <label className="editor-wide">Club history<textarea rows={3} value={club.bio ?? ""} onChange={(event) => updateClub({ bio: event.target.value })} /></label>
      <div className="editor-wide"><EditorGroundFields stadium={club.stadium} onChange={stadium => updateClub({ stadium })} /></div>
      <div className="editor-wide"><EditorClubStrategy club={club} onChange={updateClub} /></div>
    </div>}
    {tab === "Players" && <div className="editor-player-layout"><div className="editor-player-list"><label>Browse club roster<select value={rosterClubId} onChange={event => { const id = event.target.value; setRosterClubId(id); setSelectedPlayerId(career.players.find(item => item.clubId === id && item.squadLevel === rosterGroup)?.id ?? ""); }}>{[...CLUB_OPTIONS.map(item => career.clubs.find(c => c.id === item.id) ?? item), ...career.clubs.filter(item => !CLUB_OPTIONS.some(c => c.id === item.id))].sort((a,b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name)).map(item => <option key={item.id} value={item.id}>{item.name} · {item.country}</option>)}</select></label><label>Squad<select value={rosterGroup} onChange={event => { const group = event.target.value as typeof rosterGroup; setRosterGroup(group); setSelectedPlayerId(career.players.find(item => item.clubId === rosterClubId && item.squadLevel === group)?.id ?? ""); }}>{["First team", "Reserve team", "Academy"].map(group => <option key={group}>{group}</option>)}</select></label>{localRoster.map(item => <button type="button" key={item.id} className={selectedPlayerId === item.id ? "selected" : ""} onClick={() => setSelectedPlayerId(item.id)}><span><strong>{item.name}</strong><small>{item.position} · {item.age}</small></span></button>)}{worldRoster.players.filter(item => !localRoster.some(local => local.id === item.id)).map(item => <button type="button" key={item.id} className={selectedPlayerId === item.id ? "selected" : ""} onClick={() => loadWorldPlayer(item.id)}><span><strong>{item.name}</strong><small>{item.position} · {item.age} · {item.clubName}</small></span></button>)}<label className="editor-search"><Users size={15} /><input placeholder="Search players in this career" value={playerQuery} onChange={(event) => { setPlayerQuery(event.target.value); setSelectedPlayerId(""); }} /></label><form onSubmit={event => { event.preventDefault(); if (worldLookup.trim()) setWorldResults(searchWorldDatabase(worldLookup.trim(), "All players", 0, 30).players); }}><label>Worldwide player search<input value={worldLookup} onChange={event => setWorldLookup(event.target.value)} placeholder="Player name or club" /></label><button type="submit">Search world</button></form>{worldResults.map(item => <button type="button" key={item.id} className={worldPlayerId === item.id ? "selected" : ""} onClick={() => loadWorldPlayer(item.id)}><span><strong>{item.name}</strong><small>{item.clubName}</small></span></button>)}{playerQuery.trim() && filteredPlayers.map((item) => <button key={item.id} className={item.id === player?.id ? "selected" : ""} onClick={() => setSelectedPlayerId(item.id)}><span><strong>{item.name}</strong><small>{item.position} · {item.age} · {item.clubId ? getReadableClubLabel(career, item.clubId) : "Free agent"}</small></span><b>{item.overall}</b></button>)}</div>{player && <div className="editor-form-grid editor-player-form">
      <label>Registered club<select aria-label="Player registered club" value={player.clubId ?? ""} onChange={event => moveEditedPlayer(event.target.value)}><option value="">Free agent</option>{[...CLUB_OPTIONS].sort((a,b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name)).map(item => <option key={item.id} value={item.id}>{getReadableClubLabel(career, item.id, item.name)} · {item.country}</option>)}</select></label>
      <label>Player name<input value={player.name} maxLength={48} onChange={(event) => updatePlayer({ name: event.target.value, nameLocaleVersion: 1 })} /></label>
      <label>Age<input type="number" min="5" max="50" value={player.age} onChange={(event) => updatePlayer({ age: Math.max(5, Math.min(50, Number(event.target.value))) })} /></label>
      <label>Nationality<input value={player.nationality ?? "English"} maxLength={48} onChange={(event) => updatePlayer({ nationality: event.target.value, nameLocaleVersion: 1 })} /></label>
      <label>Position<select value={player.position} onChange={(event) => updatePlayer({ position: event.target.value as Position, editorPositionOrder: undefined, detailedPositionProficiency: undefined, preferredPositions: undefined, positionProficiency: undefined })}>{["GK", "DEF", "MID", "FWD"].map((position) => <option key={position}>{position}</option>)}</select></label>
      <label>Ability<input type="number" min="1" max="99" value={player.overall} onChange={(event) => updatePlayer({ overall: Math.max(1, Math.min(99, Number(event.target.value))) })} /></label>
      <label>Potential<input type="number" min={player.overall} max="99" value={Math.max(player.overall, player.potential)} onChange={(event) => updatePlayer({ potential: Math.max(player.overall, Math.min(99, Number(event.target.value))) })} /></label>
      <label>Wage / week<input type="number" min="0" value={player.wage} onChange={(event) => updatePlayer({ wage: Math.max(0, Number(event.target.value)) })} /></label>
      <label>Contract years<input type="number" min="0" max="8" value={player.contractYears} onChange={(event) => updatePlayer({ contractYears: Math.max(0, Math.min(8, Number(event.target.value))) })} /></label>
      <label>Market Value (£)<input type="number" min="0" max="1000000000" value={player.value} onChange={e => updatePlayer({ value: Math.max(0, Math.min(1_000_000_000, Number(e.target.value))) })} /></label>
      <label>Squad Level<select value={player.squadLevel ?? "First team"} onChange={e => updatePlayer({ squadLevel: e.target.value as Player["squadLevel"] })}>{["First team", "Reserves", "U21", "U18", "Academy"].map(level => <option key={level}>{level}</option>)}</select></label>
      <label>Morale<input type="number" min="0" max="100" value={player.morale} onChange={e => updatePlayer({ morale: Math.max(0, Math.min(100, Number(e.target.value))) })} /></label>
      <label>Condition<input type="number" min="0" max="100" value={player.condition ?? 100} onChange={e => updatePlayer({ condition: Math.max(0, Math.min(100, Number(e.target.value))) })} /></label>
      <label>Preferred Foot<select value={player.preferredFoot ?? "Right"} onChange={e => updatePlayer({ preferredFoot: e.target.value as Player["preferredFoot"] })}>{["Left", "Right", "Both"].map(foot => <option key={foot}>{foot}</option>)}</select></label>
      <label>Birth Date<input type="date" value={player.dateOfBirth ?? ""} onChange={e => updatePlayer({ dateOfBirth: e.target.value || undefined })} /></label>
      <label>Birth Place<input value={player.birthPlace ?? ""} maxLength={60} onChange={e => updatePlayer({ birthPlace: e.target.value })} /></label>
      <label>Injury<input value={player.injury ?? ""} maxLength={80} placeholder="Fit" onChange={e => updatePlayer({ injury: e.target.value || null })} /></label>
      <label>Injury Weeks<input type="number" min="0" max="104" value={player.injuryWeeksRemaining ?? 0} onChange={e => updatePlayer({ injuryWeeksRemaining: Math.max(0, Math.min(104, Number(e.target.value))) })} /></label>
      {(["transferListed", "loanListed"] as const).map(key => <label key={key}>{key === "transferListed" ? "Transfer Listed" : "Loan Listed"}<input type="checkbox" checked={Boolean(player[key])} onChange={e => updatePlayer({ [key]: e.target.checked })} /></label>)}
      <label>Preferred Flank<select value={player.preferredFlank ?? "Either"} onChange={e => updatePlayer({ preferredFlank: e.target.value as Player["preferredFlank"] })}>{["Left", "Right", "Either"].map(flank => <option key={flank}>{flank}</option>)}</select></label>
      <label>Training Focus<input value={player.trainingFocus} maxLength={60} onChange={e => updatePlayer({ trainingFocus: e.target.value })} /></label>
      <label>Personality<select value={player.personality ?? "Professional"} onChange={e => updatePlayer({ personality: e.target.value as Player["personality"] })}>{["Professional", "Ambitious", "Team-first", "Reserved", "Fiery", "Natural leader"].map(value => <option key={value}>{value}</option>)}</select></label>
      {(["professionalism", "leadership", "overallProgress"] as const).map(key => <label key={key}>{({ professionalism: "Professionalism", leadership: "Leadership", overallProgress: "Progress To Next Ability (%)" })[key]}
        <input type="number" min="0" max="100" value={player[key] ?? 50} onChange={e => updatePlayer({ [key]: Math.max(0, Math.min(100, Math.round(Number(e.target.value)))) })} />
      </label>)}
      <label>Contract Role<select value={player.contractRole ?? "First team"} onChange={e => updatePlayer({ contractRole: e.target.value as Player["contractRole"] })}>{["Prospect", "Rotation", "First team", "Important", "Star"].map(role => <option key={role}>{role}</option>)}</select></label>
      <label>Club Selling Price Override<input type="number" min="0" max="1000000000" step="1" value={player.editorSellingPrice ?? ""} placeholder="Automatic" onChange={event => {
        const amount = Number(event.target.value);
        updatePlayer({ editorSellingPrice: Number.isSafeInteger(amount) && amount > 0 ? Math.min(1_000_000_000, amount) : undefined });
      }} /><small>Private editor setting · leave blank for automatic pricing.</small>
        <button type="button" className="button button-secondary" onClick={() => updatePlayer({ editorSellingPrice: undefined })}>Reset to automatic</button>
      </label>
      <PlayerPositionEditor key={player.id} career={career} player={player} setCareer={setCareer} />
      <div className="editor-wide"><EditorContractFields player={player} onChange={updatePlayer} /></div>
      <details className="editor-attribute-details">
        <summary><strong>Player attributes</strong><span>22 ratings · 0–99</span></summary>
        <div className="editor-attribute-grid">{EDITOR_PLAYER_ATTRIBUTES.map(({ key, label }) => <label key={key}><span><strong>{label}</strong><b>{player.attributes?.[key] ?? 50}</b></span><input type="range" min="0" max="99" step="1" aria-label={`${label} attribute`} value={player.attributes?.[key] ?? 50} onChange={(event) => setCareer(editPlayerAttribute(career, player.id, key, Number(event.target.value)))} /></label>)}</div>
      </details>
      <div className="editor-player-note">ID {player.id} · face identity stays tied to this player record.</div>
    </div>}</div>}
    {tab === "Finances" && <div className="editor-finances-workspace">
      <EditorFinanceFields club={club} onChange={updateClub} />
      <div className="editor-finance-grid">
        <div className="editor-finance-copy"><span className="game-tools-icon"><Wallet size={19} /></span><p className="eyebrow">CLUB ACCOUNTS</p><h2>{getReadableClubLabel(career, club.id, club.name)}</h2><p>Opening cash and budgets are editable. The forecast uses the current league, squad costs, debt rules, sponsor value and stadium assets.</p></div>
        <div className="editor-form-grid"><label>Club balance<input type="number" min="0" step="10000" value={club.balance} onChange={(event) => updateFinance("balance", Number(event.target.value))} /><small>{formatMoney(club.balance)}</small></label><label>Transfer budget<input type="number" min="0" step="10000" value={club.transferBudget} onChange={(event) => updateFinance("transferBudget", Number(event.target.value))} /><small>{formatMoney(club.transferBudget)}</small></label><label>Weekly wage budget<input type="number" min="0" step="1000" value={club.wageBudget} onChange={(event) => updateFinance("wageBudget", Number(event.target.value))} /><small>{formatMoney(club.wageBudget)} / week</small></label><label>Current debt<input type="number" min="0" step="10000" value={club.debt} onChange={(event) => updateFinance("debt", Number(event.target.value))} /><small>{formatMoney(club.debt)} outstanding</small></label></div>
      </div>
      <section className="editor-forecast panel"><div className="card-heading"><div><p className="eyebrow">TEN-SEASON OUTLOOK</p><h2>Projected income, expenditure & debt</h2></div><Wallet size={18} /></div><p className="editor-forecast-note">Model assumes the club stays in this division with its current squad and facilities, renews sponsor deals at current value, and makes no transfers or new loans. Income grows by 2% annually; wages by 3%.</p><div className="editor-forecast-scroll"><table className="editor-forecast-table"><thead><tr><th>SEASON</th><th>EXPECTED INCOME</th><th>EXPECTED EXPENDITURE</th><th>NET</th><th>CLOSING CASH</th><th>DEBT</th></tr></thead><tbody>{financialForecast.map((year, index) => <tr key={year.year}><th scope="row">{year.year}/{String(year.year + 1).slice(-2)}</th><td>{formatMoney(year.income)}</td><td>{formatMoney(year.expenditure)}</td><td className={year.net >= 0 ? "positive" : "negative"}>{year.net >= 0 ? "+" : "−"}{formatMoney(Math.abs(year.net))}</td><td>{formatMoney(year.closingBalance)}</td><td>{formatMoney(year.closingDebt)}</td></tr>)}</tbody></table></div></section>
    </div>}
    <footer className="editor-footer"><span><Save size={14} /> Review and apply staged changes using the change panel above.</span></footer>
  </section>;
}

export function DatabaseEditor({ career, setCareer, onBack, preGame = false }: {
  career: Career; setCareer: (career: Career) => void; onBack: () => void; preGame?: boolean;
}) {
  const [draft, setDraft] = useState(career);
  const [review, setReview] = useState(false);
  const [undo, setUndo] = useState<{ before: Career; after: Career } | null>(null);
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const changes = useMemo(() => getEditorChanges(career, draft), [career, draft]);
  const errors = useMemo(() => changes.length ? validateEditorChanges(draft) : [], [draft, changes.length]);
  const apply = () => {
    if (!changes.length || errors.length) return;
    const next = { ...draft, editorAudit: [...(career.editorAudit ?? []), { date: getCalendarDate(career), changes: changes.slice(0, 100) }].slice(-50) };
    setUndo({ before: career, after: next }); setCareer(next); setDraft(next);
    setReview(false); setNotice("Changes applied and recorded in the audit history."); setRevision(n => n + 1);
  };
  const undoLast = () => {
    if (!undo || changes.length || career !== undo.after) return;
    const audit = [...(undo.after.editorAudit ?? [])];
    if (audit.length) audit[audit.length - 1] = { ...audit[audit.length - 1], undone: true };
    const restored = { ...undo.before, editorAudit: audit };
    setCareer(restored); setDraft(restored); setUndo(null); setReview(false);
    setNotice("Last change reverted."); setRevision(n => n + 1);
  };
  const leave = () => {
    if (changes.length) { setReview(true); setNotice("Apply or discard your staged changes before leaving."); return; }
    onBack();
  };
  return <>
    <section className="editor-review-bar" aria-label="Editor change review">
      <strong>{changes.length} staged changes</strong>
      <button type="button" disabled={!changes.length} onClick={() => setReview(v => !v)} aria-expanded={review}>Review changes</button>
      <button type="button" disabled={!changes.length} onClick={() => { setDraft(career); setReview(false); setNotice("Staged changes discarded."); setRevision(n => n + 1); }}>Discard</button>
      <button type="button" disabled={!undo || !!changes.length || career !== undo.after} onClick={undoLast}>Undo last apply</button>
      {review && <div className="editor-review-details">
        {errors.map((error,i) => <p role="alert" key={i}>{error}</p>)}
        {changes.slice(0, 100).map((c,i) => <div key={i}><b>{c.area} · {c.name}</b><span>{c.field}</span><span>{c.before.slice(0, 100)} → {c.after.slice(0, 100)}</span></div>)}
        {changes.length > 100 && <p>Showing the first 100 changes.</p>}
        <button type="button" disabled={!changes.length || !!errors.length} onClick={apply}>Apply reviewed changes</button>
      </div>}
      {!!career.editorAudit?.length && <details><summary>Audit history</summary>{career.editorAudit.slice().reverse().map((a,i) => <p key={i}>{a.date} · {a.changes.length} recorded changes{a.undone ? " · Reverted" : ""}</p>)}</details>}
      {notice && <p role="status">{notice}</p>}
    </section>
    <DatabaseEditorWorkspace key={revision} career={draft} setCareer={setDraft} onBack={leave} preGame={preGame} />
  </>;
}
