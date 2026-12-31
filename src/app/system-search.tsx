"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown, X } from "lucide-react";
import { ENGLISH_LEAGUES, ENGLISH_CLUB_SEEDS } from "@/lib/league-pyramid";
import { WORLD_LEAGUES, WORLD_CLUB_SEEDS } from "@/lib/world-leagues";
import type { Career } from "@/lib/game";
import { careerCupSearchTargets, findCupSearchTargets } from "@/lib/competition-search";
import { competitionDisplayName } from "@/lib/competition-names";

type Result = { id: string; label: string; detail: string; kind: "Page" | "Player" | "Club" | "League" | "Cup" };
export default function SystemSearch({ career, pages, onPage, onPlayer, onClub, onLeague, onCup }: {
  career: Career; pages: { id: string; label: string; section: string }[];
  onPage: (id: string) => void; onPlayer: (id: string) => void;
  onClub: (id: string) => void; onLeague: (id: string) => void;
  onCup: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<Result[]>([]);
  const [remoteQuery, setRemoteQuery] = useState("");
  const [searchState, setSearchState] = useState<"idle" | "loading" | "error">("idle");
  const worker = useRef<Worker | null>(null);
  const requestId = useRef(0);
  const pending = useRef(false);
  const queued = useRef<{ query: string; excluded: string[]; requestId: number } | null>(null);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const q = query.trim().toLocaleLowerCase();
  const directory = useMemo(() => {
    const clubs = new Map([...ENGLISH_CLUB_SEEDS.map(c => ({...c,id:c.short})), ...WORLD_CLUB_SEEDS.map(c=>({...c,id:c.short})), ...career.clubs].map(c=>[c.id,c]));
    return { clubs: [...clubs.values()], leagues: [...ENGLISH_LEAGUES,...WORLD_LEAGUES] };
  }, [career.clubs]);
  const cups = useMemo(() => careerCupSearchTargets(career), [career.domesticCup, career.continentalCompetitions]);
  const local = useMemo<Result[]>(() => {
    if (q.length < 2) return [];
    const match = (s: string) => s.toLocaleLowerCase().includes(q);
    return [
      ...pages.filter(p=>match(p.label+" "+p.section)).slice(0,4).map(p=>({id:p.id,label:p.label,detail:p.section,kind:"Page" as const})),
      ...career.players.filter(p=>!p.retired && match(p.name)).slice(0,6).map(p=>({id:p.id,label:p.name,detail:p.position,kind:"Player" as const})),
      ...directory.clubs.filter(c=>match(c.name+" "+c.city)).slice(0,5).map(c=>({id:c.id,label:c.name,detail:c.city,kind:"Club" as const})),
      ...directory.leagues.filter(l=>match(l.name+" "+competitionDisplayName(l.name)+" "+l.country)).slice(0,4).map(l=>({id:l.id,label:competitionDisplayName(l.name),detail:l.country,kind:"League" as const})),
      ...findCupSearchTargets(cups, q).map(c=>({id:c.id,label:c.name,detail:c.detail,kind:"Cup" as const}))
    ];
  }, [q, pages, career.players, directory, cups]);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==="k") {e.preventDefault(); setOpen(true); requestAnimationFrame(()=>input.current?.focus());} };
    const outside = (e: PointerEvent) => {if (!root.current?.contains(e.target as Node)) setOpen(false);};
    window.addEventListener("keydown",shortcut); document.addEventListener("pointerdown",outside);
    return () => {window.removeEventListener("keydown",shortcut); document.removeEventListener("pointerdown",outside);};
  }, []);
  useEffect(() => () => {
    worker.current?.terminate();
    worker.current = null;
    pending.current = false;
    queued.current = null;
  }, []);
  useEffect(() => {
    const id = ++requestId.current;
    queued.current = null;
    setRemote([]);
    setRemoteQuery("");
    setSearchState("idle");
    if (!open || q.length < 3) return;
    setSearchState("loading");
    const timer = window.setTimeout(() => {
      try {
        if (!worker.current) {
          const instance = new Worker(new URL("./world-search.worker.ts", import.meta.url));
          worker.current = instance;
          instance.onmessage = (event: MessageEvent<{ requestId: number; query?: string; error?: boolean; players?: { id: string; name: string; position: string; nationality: string }[] }>) => {
            pending.current = false;
            const data = event.data;
            if (data.requestId === requestId.current) {
              if (data.error) setSearchState("error");
              else {
                setRemote((data.players ?? []).map(p => ({ id: p.id, label: p.name, detail: p.position + " · " + p.nationality, kind: "Player" })));
                setRemoteQuery(data.query ?? "");
                setSearchState("idle");
              }
            }
            if (queued.current) {
              const next = queued.current;
              queued.current = null;
              pending.current = true;
              instance.postMessage(next);
            }
          };
          instance.onerror = () => {
            instance.terminate();
            worker.current = null;
            pending.current = false;
            queued.current = null;
            setSearchState("error");
          };
        }
        const message = { query: q, excluded: career.players.map(p => p.id), requestId: id };
        if (pending.current) queued.current = message;
        else { pending.current = true; worker.current.postMessage(message); }
      } catch { worker.current?.terminate(); worker.current = null; pending.current = false; setSearchState("error"); }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [q, open, career.players]);
  const results = [...local, ...(remoteQuery === q ? remote : [])];
  useEffect(() => {
    const list = root.current?.querySelector<HTMLElement>('.system-search-results');
    const selected = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!open || !list || !selected) return;
    const item = selected.getBoundingClientRect(), bounds = list.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollTop -= bounds.top - item.top;
    else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [active, open, remoteQuery]);
  function select(r: Result) {
    if (r.kind==="Page") onPage(r.id);
    if (r.kind==="Player") onPlayer(r.id);
    if (r.kind==="Club") onClub(r.id);
    if (r.kind==="League") onLeague(r.id);
    if (r.kind==="Cup") onCup(r.id);
    setOpen(false); setQuery(""); input.current?.blur();
  }
  return <div className={`system-search${open ? " system-search-open" : ""}`} ref={root} onBlur={e=>{if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);}}>
    <button ref={mobileTrigger} type="button" className="system-search-trigger" aria-label="Search the football world" aria-expanded={open} aria-controls="system-search-results" onClick={()=>{setOpen(true); requestAnimationFrame(()=>input.current?.focus());}}><Search size={17}/></button>
    <label><Search size={15}/><input ref={input} type="search" value={query} aria-label="Search the football world" placeholder="Search the world" role="combobox" aria-expanded={open} aria-controls="system-search-results" aria-activedescendant={open && results[active] ? `world-search-option-${active}` : undefined}
      onFocus={()=>setOpen(true)} onChange={e=>{setQuery(e.target.value);setActive(0);setOpen(true);}}
      onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);input.current?.blur(); if (window.matchMedia("(max-width: 600px)").matches) requestAnimationFrame(()=>mobileTrigger.current?.focus());} else if(e.key==="ArrowDown"){e.preventDefault();setActive(n=>Math.min(n+1,Math.max(0,results.length-1)));} else if(e.key==="ArrowUp"){e.preventDefault();setActive(n=>Math.max(0,n-1));} else if(e.key==="Enter" && results[active]){e.preventDefault();select(results[active]);}}}/><kbd>⌘ K</kbd></label>
    {open && <button type="button" className="system-search-close" aria-label="Close world search" onClick={()=>{setOpen(false); input.current?.blur(); requestAnimationFrame(()=>mobileTrigger.current?.focus());}}><X size={18}/></button>}
    {open && <div id="system-search-results" className="system-search-results" role="listbox">
      {q.length<2 ? <p>Search players, clubs, leagues, cups and pages.</p> : <>
        {results.map((r,i)=><button type="button" role="option" id={`world-search-option-${i}`} aria-selected={active===i} key={r.kind+r.id} onMouseEnter={()=>setActive(i)} onClick={()=>select(r)}><span><strong>{r.label}</strong><small>{r.detail}</small></span><em>{r.kind}</em></button>)}
        {searchState === "loading" && <p role="status">Searching worldwide players…</p>}
        {searchState === "error" && <p role="status">Worldwide player search is unavailable. Change the search to retry.</p>}
        {!results.length && searchState === "idle" && <p>No matching results yet.</p>}
      </>}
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
