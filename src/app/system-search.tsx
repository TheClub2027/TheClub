"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown } from "lucide-react";
import { ENGLISH_LEAGUES, ENGLISH_CLUB_SEEDS } from "@/lib/league-pyramid";
import { WORLD_LEAGUES, WORLD_CLUB_SEEDS } from "@/lib/world-leagues";
import { searchWorldDatabase } from "@/lib/world-database";
import type { Career } from "@/lib/game";

type Result = { id: string; label: string; detail: string; kind: "Page" | "Player" | "Club" | "League" };
export default function SystemSearch({ career, pages, onPage, onPlayer, onClub, onLeague }: {
  career: Career; pages: { id: string; label: string; section: string }[];
  onPage: (id: string) => void; onPlayer: (id: string) => void;
  onClub: (id: string) => void; onLeague: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<Result[]>([]);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const q = query.trim().toLocaleLowerCase();
  const directory = useMemo(() => {
    const clubs = new Map([...ENGLISH_CLUB_SEEDS.map(c => ({...c,id:c.short})), ...WORLD_CLUB_SEEDS.map(c=>({...c,id:c.short})), ...career.clubs].map(c=>[c.id,c]));
    return { clubs: [...clubs.values()], leagues: [...ENGLISH_LEAGUES,...WORLD_LEAGUES] };
  }, [career.clubs]);
  const local = useMemo<Result[]>(() => {
    if (q.length < 2) return [];
    const match = (s: string) => s.toLocaleLowerCase().includes(q);
    return [
      ...pages.filter(p=>match(p.label+" "+p.section)).slice(0,4).map(p=>({id:p.id,label:p.label,detail:p.section,kind:"Page" as const})),
      ...career.players.filter(p=>!p.retired && match(p.name)).slice(0,6).map(p=>({id:p.id,label:p.name,detail:p.position,kind:"Player" as const})),
      ...directory.clubs.filter(c=>match(c.name+" "+c.city)).slice(0,5).map(c=>({id:c.id,label:c.name,detail:c.city,kind:"Club" as const})),
      ...directory.leagues.filter(l=>match(l.name+" "+l.country)).slice(0,4).map(l=>({id:l.id,label:l.name,detail:l.country,kind:"League" as const}))
    ];
  }, [q, pages, career.players, directory]);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==="k") {e.preventDefault(); input.current?.focus(); setOpen(true);} };
    const outside = (e: PointerEvent) => {if (!root.current?.contains(e.target as Node)) setOpen(false);};
    window.addEventListener("keydown",shortcut); document.addEventListener("pointerdown",outside);
    return () => {window.removeEventListener("keydown",shortcut); document.removeEventListener("pointerdown",outside);};
  }, []);
  useEffect(() => {
    setRemote([]);
    if (!open || q.length < 3) return;
    const timer = window.setTimeout(() => {
      const excluded = new Set(career.players.map(p=>p.id));
      const found = searchWorldDatabase("", "All players", 0, 8, {nameQuery:q, excludePlayerIds:excluded});
      setRemote(found.players.map(p=>({id:p.id,label:p.name,detail:p.position+" · "+p.nationality,kind:"Player"})));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [q, open, career.players]);
  const results = [...local, ...remote];
  function select(r: Result) {
    if (r.kind==="Page") onPage(r.id);
    if (r.kind==="Player") onPlayer(r.id);
    if (r.kind==="Club") onClub(r.id);
    if (r.kind==="League") onLeague(r.id);
    setOpen(false); setQuery(""); input.current?.blur();
  }
  return <div className="system-search" ref={root}>
    <label><Search size={15}/><input ref={input} type="search" value={query} aria-label="Search the football world" placeholder="Search the world" role="combobox" aria-expanded={open} aria-controls="system-search-results"
      onFocus={()=>setOpen(true)} onChange={e=>{setQuery(e.target.value);setActive(0);setOpen(true);}}
      onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);input.current?.blur();} else if(e.key==="ArrowDown"){e.preventDefault();setActive(n=>Math.min(n+1,results.length-1));} else if(e.key==="ArrowUp"){e.preventDefault();setActive(n=>Math.max(0,n-1));} else if(e.key==="Enter" && results[active]){e.preventDefault();select(results[active]);}}}/><kbd>⌘ K</kbd></label>
    {open && <div id="system-search-results" className="system-search-results" role="listbox">
      {q.length<2 ? <p>Search players, clubs, leagues and pages.</p> : results.length ? results.map((r,i)=><button type="button" role="option" aria-selected={active===i} key={r.kind+r.id} onMouseEnter={()=>setActive(i)} onClick={()=>select(r)}><span><strong>{r.label}</strong><small>{r.detail}</small></span><em>{r.kind}</em></button>) : <p>No matching results yet.</p>}
    </div>}
  </div>;
}

export function GameMenu({ onSave, onExit, onSettings, onHelp }: {onSave:()=>void;onExit:()=>void;onSettings:()=>void;onHelp:()=>void}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(()=>{ const close=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node) && ref.current)ref.current.open=false;};
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape" && ref.current)ref.current.open=false;};
    document.addEventListener("pointerdown",close);document.addEventListener("keydown",key);
    return ()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",key);};},[]);
  const run=(fn:()=>void)=>{if(ref.current)ref.current.open=false;fn();};
  return <details className="game-menu" ref={ref}><summary aria-label="Game menu" title="Game menu"><ChevronDown size={18}/></summary>
    <div><button onClick={()=>run(onSave)}>Save game</button><button onClick={()=>run(onExit)}>Exit game</button><button onClick={()=>run(onSettings)}>Settings</button><button onClick={()=>run(onHelp)}>Help</button>
      <a href="/legal/terms" target="_blank" rel="noopener">Terms of Sale</a><a href="/legal/privacy" target="_blank" rel="noopener">Privacy</a><a href="/legal/refunds" target="_blank" rel="noopener">Refunds</a><a href="/legal/cookies" target="_blank" rel="noopener">Cookies and Storage</a>
    </div></details>;
}
