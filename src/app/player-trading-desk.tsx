"use client";

import { useMemo, useState } from "react";
import type { Career } from "@/lib/game";
import { getPlayerTradingReport, type PlayerTradingRow } from "@/lib/player-trading-report";

const money = (value: number | null) => value === null ? "—" : `${value < 0 ? "−" : ""}£${Math.round(Math.abs(value)).toLocaleString("en-GB")}`;
const signed = (value: number | null) => value === null ? "—" : `${value > 0 ? "+" : ""}${money(value)}`;

export default function PlayerTradingDesk({ career, clubIds, onPlayerProfile }: { career: Career; clubIds: string[]; onPlayerProfile?: (id: string) => void }) {
  const [selectedClub, setSelectedClub] = useState("");
  const [view, setView] = useState<"At Club" | "Sold">("At Club");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"name" | "purchasePrice" | "valuation" | "soldPrice" | "profit">("profit");
  const [ascending, setAscending] = useState(false);
  const clubId = clubIds.includes(selectedClub) ? selectedClub : clubIds[0];
  const report = useMemo(() => clubId ? getPlayerTradingReport(career, clubId) : null, [career, clubId]);
  const rows = useMemo(() => {
    if (!report) return [];
    return (view === "At Club" ? report.current : report.sold).filter(row => row.name.toLowerCase().includes(query.toLowerCase().trim()))
      .slice().sort((a, b) => {
        const first = a[sort], second = b[sort];
        if (first === null) return second === null ? a.name.localeCompare(b.name) : 1;
        if (second === null) return -1;
        const order = typeof first === "string" && typeof second === "string" ? first.localeCompare(second) : Number(first) - Number(second);
        return (ascending ? order : -order) || a.name.localeCompare(b.name);
      });
  }, [report, view, query, sort, ascending]);
  if (!report) return <p>No club is available for this report.</p>;
  const changeSort = (field: typeof sort) => { if (sort === field) setAscending(!ascending); else { setSort(field); setAscending(field === "name"); } };
  const columns: Array<[typeof sort, string]> = [["name", "Player"], ["purchasePrice", "Purchase Price"], [view === "At Club" ? "valuation" : "soldPrice", view === "At Club" ? "Current Valuation" : "Sold Price"], ["profit", view === "At Club" ? "Unrealised P/L" : "Realised P/L"]];
  return <section className="panel player-trading-desk" aria-label="Player trading report">
    <header><div><p className="eyebrow">PLAYER TRADING</p><h2>Player Profit, Loss &amp; Valuation</h2><p>Review acquisition costs, current values and completed sales for each club.</p></div>
      {clubIds.length > 1 && <label>Club<select value={clubId} onChange={e => setSelectedClub(e.target.value)}>{clubIds.map(id => <option key={id} value={id}>{career.clubs.find(c => c.id === id)?.name ?? id}</option>)}</select></label>}</header>
    <div className="player-trading-metrics">{[["Current Squad Value", money(report.currentValue)], ["Known Purchase Costs", money(report.knownPurchaseCost)], ["Unrealised P/L", signed(report.unrealised)], ["Realised P/L", signed(report.realised)]].map(([title, value]) => <article key={title}><span>{title}</span><strong>{value}</strong></article>)}</div>
    <p className="player-trading-note">Profit and loss totals include known purchase costs only. {report.unknownCurrentCosts} current players and {report.unknownSoldCosts} sold players have no recorded purchase price. Values are estimates and sales use recorded transfer fees.</p>
    <div className="player-trading-controls"><div role="group" aria-label="Player trading view">{(["At Club", "Sold"] as const).map(item => <button key={item} aria-pressed={view === item} onClick={() => { setView(item); if (sort === "valuation" || sort === "soldPrice") setSort(item === "At Club" ? "valuation" : "soldPrice"); }}>{item === "Sold" ? "Sold Players" : "Current Players"}</button>)}</div>
      <label>Search Players<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Player name" /></label></div>
    <div className="player-trading-table-wrap"><table><caption className="sr-only">{view} player trading records</caption><thead><tr>{columns.map(([field, title]) => <th key={field} scope="col" aria-sort={sort === field ? ascending ? "ascending" : "descending" : "none"}><button onClick={() => changeSort(field)}>{title} {sort === field ? ascending ? "↑" : "↓" : "↕"}</button></th>)}<th scope="col">Transfer Details</th></tr></thead>
      <tbody>{rows.map((row: PlayerTradingRow, index) => <tr key={`${row.playerId}-${row.season}-${index}`}><th scope="row">{onPlayerProfile && view === "At Club" ? <button onClick={() => onPlayerProfile(row.playerId)}>{row.name}</button> : row.name}</th>
        <td data-label="Purchase Price">{money(row.purchasePrice)}</td><td data-label={view === "At Club" ? "Current Valuation" : "Sold Price"}>{money(view === "At Club" ? row.valuation : row.soldPrice)}</td><td data-label={view === "At Club" ? "Unrealised P/L" : "Realised P/L"} className={row.profit === null ? "" : row.profit < 0 ? "negative" : "positive"}>{signed(row.profit)}</td>
        <td data-label="Transfer Details">{row.otherClub ?? "No recorded purchase"}{row.season !== null && <small> · Season {row.season}</small>}</td></tr>)}</tbody></table></div>
    {!rows.length && <p>No matching {view === "At Club" ? "current players" : "sales"} recorded.</p>}
  </section>;
}
