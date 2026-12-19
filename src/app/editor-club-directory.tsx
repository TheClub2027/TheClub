"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

type DirectoryClub = { id: string; name: string; country: string; leagueId: string; reputation: number };

export function EditorClubDirectory({ clubs, selectedId, onSelect }: {
  clubs: readonly DirectoryClub[]; selectedId: string; onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [league, setLeague] = useState("");
  const [limit, setLimit] = useState(40);
  const countries = useMemo(() => [...new Set(clubs.map(club => club.country))].sort((a,b) => a.localeCompare(b)), [clubs]);
  const leagues = useMemo(() => [...new Set(clubs.filter(c => !country || c.country === country).map(c => c.leagueId))].sort((a,b) => a.localeCompare(b)), [clubs, country]);
  const results = useMemo(() => clubs.filter(club => (!country || club.country === country) && (!league || club.leagueId === league) &&
    `${club.name} ${club.country} ${club.leagueId}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name)), [clubs, country, league, query]);
  return <section className="editor-world-directory" aria-label="World club editor directory">
    <header><div><p className="eyebrow">WORLD DATABASE</p><h2>Club directory</h2></div><span>{results.length.toLocaleString("en-GB")} clubs</span></header>
    <div className="editor-directory-filters"><label><Search size={15}/><input aria-label="Search editor clubs" placeholder="Search clubs or leagues" value={query} onChange={event => { setQuery(event.target.value); setLimit(40); }}/></label>
      <select aria-label="Filter editor clubs by country" value={country} onChange={event => { setCountry(event.target.value); setLeague(""); setLimit(40); }}><option value="">All countries</option>{countries.map(item => <option key={item}>{item}</option>)}</select>
      <select aria-label="Filter editor clubs by league" value={league} onChange={event => { setLeague(event.target.value); setLimit(40); }}><option value="">All leagues</option>{leagues.map(item => <option key={item}>{item}</option>)}</select></div>
    <div className="editor-directory-list">{results.slice(0, limit).map(club => <button type="button" key={club.id} aria-pressed={selectedId === club.id} onClick={() => onSelect(club.id)}><strong>{club.name}</strong><span>{club.country}</span><small>{club.leagueId}</small></button>)}{!results.length && <p>No clubs match these filters.</p>}</div>
    {limit < results.length && <button type="button" className="button button-secondary button-small" onClick={() => setLimit(value => value + 40)}>Show more clubs</button>}
  </section>;
}
