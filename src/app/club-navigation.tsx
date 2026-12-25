"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ClubMark, ClubWordmark } from "./brand";

type NavigationItem<T extends string> = { id: T; label: string; icon: LucideIcon; section: string };
type Props<T extends string> = {
  items: NavigationItem<T>[];
  active: T;
  onNavigate: (id: T) => void;
};

const sectionNames: Record<string, string> = { Team: "Squad", "Game Tools": "Settings" };

export default function ClubNavigation<T extends string>({ items, active, onNavigate }: Props<T>) {
  const [menu, setMenu] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLElement>(null);
  const sections = [...new Set(items.map(item => item.section))];
  const current = items.find(item => item.id === active)?.section ?? sections[0];
  const close = () => { setMenu(null); setQuery(""); };
  const navigate = (id: T) => { onNavigate(id); close(); };
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) { setMenu(null); setQuery(""); }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenu(null); setQuery(""); }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, []);
  useEffect(() => { if (menu === "search") root.current?.querySelector<HTMLInputElement>(".club-nav-search-input")?.focus(); }, [menu]);
  useEffect(() => {
    const openSearch = () => setMenu("search");
    window.addEventListener("the-club-search", openSearch);
    return () => window.removeEventListener("the-club-search", openSearch);
  }, []);
  const results = items.filter(item => (item.label + " " + item.section).toLowerCase().includes(query.trim().toLowerCase()));
  return <nav className="club-navigation" ref={root} aria-label="The Club navigation">
    <div className="club-navigation-main">
      <button type="button" className="club-navigation-brand" onClick={() => navigate(items.find(item => item.id === "overview" as T)?.id ?? items[0].id)} aria-label="The Club home"><ClubMark size={30} /><ClubWordmark compact /></button>
      <div className="club-navigation-sections">{sections.map(section =>
        <button type="button" key={section} className={current === section ? "is-current" : ""} aria-expanded={menu === section} onClick={() => { setQuery(""); setMenu(menu === section ? null : section); }}>
          {sectionNames[section] ?? section}<ChevronDown size={12} />
        </button>)}</div>
      <button type="button" className="club-navigation-mobile-menu" aria-label="Browse game sections" aria-expanded={menu === "sections"} onClick={() => { setQuery(""); setMenu(menu === "sections" ? null : "sections"); }}>
        {sectionNames[current] ?? current}<ChevronDown size={14} />
      </button>
      <button type="button" className="club-navigation-search" aria-label="Search game sections" aria-expanded={menu === "search"} onClick={() => setMenu(menu === "search" ? null : "search")}><Search size={16} /></button>
    </div>
    <div className="club-navigation-context" aria-label={current + " pages"}>
      <span>{sectionNames[current] ?? current}</span>
      <div>{items.filter(item => item.section === current).map(({ id, label }) =>
        <button type="button" key={id} aria-current={active === id ? "page" : undefined} onClick={() => navigate(id)}>{label}</button>)}</div>
    </div>
    {menu && <div className="club-navigation-popover">
      <div className="club-navigation-popover-heading"><strong>{menu === "search" ? "Find a section" : menu === "sections" ? "Game sections" : sectionNames[menu] ?? menu}</strong><button type="button" aria-label="Close navigation menu" onClick={close}><X size={15} /></button></div>
      {menu === "search" && <input className="club-nav-search-input" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search game sections" aria-label="Search game sections" />}
      {menu === "sections" && <div className="club-navigation-results">{sections.map(section => <button type="button" key={section} onClick={() => setMenu(section)}>{sectionNames[section] ?? section}<ChevronDown size={14} /></button>)}</div>}
      {menu !== "sections" && <div className="club-navigation-results">{(menu === "search" ? results : items.filter(item => item.section === menu)).map(({ id, label, icon: Icon, section }) =>
        <button type="button" key={id} aria-current={active === id ? "page" : undefined} onClick={() => navigate(id)}><Icon size={16} /><span>{label}</span>{menu === "search" && <small>{sectionNames[section] ?? section}</small>}</button>)}
        {menu === "search" && !results.length && <p>No matching sections.</p>}
      </div>}
    </div>}
  </nav>;
}
