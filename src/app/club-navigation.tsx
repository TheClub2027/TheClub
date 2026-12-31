"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ClubMark, ClubWordmark } from "./brand";

type NavigationItem<T extends string> = { id: T; label: string; icon: LucideIcon; section: string };
type Props<T extends string> = {
  items: NavigationItem<T>[];
  active: T;
  onNavigate: (id: T) => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
};
const sectionNames: Record<string, string> = { Team: "Squad", "Game Tools": "Settings" };

export default function ClubNavigation<T extends string>({ items, active, onNavigate, mobileOpen, onMobileOpenChange }: Props<T>) {
  const sections = [...new Set(items.map(item => item.section))];
  const current = items.find(item => item.id === active)?.section ?? sections[0];
  const [expanded, setExpanded] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const setMobileOpen = onMobileOpenChange;
  const [query, setQuery] = useState("");
  const root = useRef<HTMLElement>(null);
  const close = () => { setSearchOpen(false); setMobileOpen(false); setQuery(""); };
  const navigate = (id: T) => { onNavigate(id); setExpanded(null); close(); };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setSearchOpen(false); setMobileOpen(false); setQuery(""); }
    };
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) { setSearchOpen(false); setMobileOpen(false); setQuery(""); }
    };
    const openSearch = () => { setSearchOpen(true); setMobileOpen(true); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("the-club-search", openSearch);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("the-club-search", openSearch);
    };
  }, [onMobileOpenChange]);
  useEffect(() => { if (searchOpen) root.current?.querySelector<HTMLInputElement>("input")?.focus(); }, [searchOpen]);
  const results = items.filter(item => (item.label + " " + item.section).toLowerCase().includes(query.trim().toLowerCase()));
  return <nav className={"club-navigation" + (mobileOpen ? " mobile-open" : "")} ref={root} aria-label="Club workspace navigation">
    <div className="club-rail-brand">
      <button type="button" className="club-navigation-brand" aria-label="The Club home" onClick={() => { const home = items.find(item => item.id === "overview" as T); if (home) navigate(home.id); }}><ClubMark size={36} /><ClubWordmark compact /></button>
      <button type="button" className="club-rail-toggle" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => { setMobileOpen(!mobileOpen); setSearchOpen(false); }}>{mobileOpen ? <X size={19} /> : <Menu size={19} />}</button>
    </div>
    <div className="club-rail-content">
      <button type="button" className="club-rail-search" aria-expanded={searchOpen} onClick={() => { setSearchOpen(!searchOpen); setQuery(""); }}><Search size={16} /><span>Find a workspace</span><kbd>⌘ K</kbd></button>
      {searchOpen ? <div className="club-rail-search-results">
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search workspaces" aria-label="Search workspaces" />
        <button type="button" onClick={() => { setSearchOpen(false); setQuery(""); }}><X size={14} /> Close search</button>
        {results.map(({ id, label, icon: Icon }) => <button type="button" key={id} onClick={() => navigate(id)}><Icon size={15} />{label}</button>)}
        {!results.length && <p>No matching workspaces.</p>}
      </div> : <div className="club-rail-sections">{sections.map(section => {
        const open = (expanded ?? current) === section;
        const SectionIcon = items.find(item => item.section === section)?.icon;
        return <div className="club-rail-section" key={section}>
          <button type="button" className={"club-rail-heading" + (current === section ? " current-section" : "")} aria-expanded={open} onClick={() => setExpanded(open ? "" : section)}>
            <span>{SectionIcon && <SectionIcon size={15} />}{sectionNames[section] ?? section}</span><ChevronDown size={14} />
          </button>
          {open && <div className="club-rail-links">{items.filter(item => item.section === section).map(({ id, label, icon: Icon }) =>
            <button type="button" key={id} aria-current={active === id ? "page" : undefined} onClick={() => navigate(id)}><Icon size={16} /><span>{label}</span></button>)}</div>}
        </div>;
      })}</div>}
    </div>
  </nav>;
}
