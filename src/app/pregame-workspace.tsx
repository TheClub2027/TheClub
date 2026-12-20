"use client";

import { useEffect, useState } from "react";
import { DatabaseEditor } from "./game-tools";
import { CLUB_OPTIONS, createCareer, type Career } from "@/lib/game";
import { applyPreGamePatch, createPreGamePatch, PRE_GAME_STORAGE_KEY, readPreGamePatch } from "@/lib/pregame-editor";
import "./editor-workspace.css";

export function PreGameWorkspace({ onBack }: { onBack: () => void }) {
  const [base, setBase] = useState<Career | null>(null);
  const [draft, setDraft] = useState<Career | null>(null);
  const [notice, setNotice] = useState("");
  const [savedDraft, setSavedDraft] = useState<Career | null>(null);
  const leave = () => {
    if (!draft || draft === savedDraft || draft === base || window.confirm("Leave without saving your latest database edits?")) onBack();
  };
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const world = createCareer("Database Editor", CLUB_OPTIONS[0].id);
        setBase(world);
        const initial = applyPreGamePatch(world, readPreGamePatch());
        setDraft(initial); setSavedDraft(initial);
      } catch { setNotice("Unable to prepare the database. Please return and try again."); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  if (!base || !draft) return <section className="panel"><h2>Pre-Game Editor</h2><p role="status">{notice || "Preparing the world database…"}</p><button className="button button-secondary" onClick={onBack}>Back</button></section>;
  return <section className="pregame-workspace">
    <div className="panel pregame-save-bar"><div><h2>Free Pre-Game Database</h2><p>Save changes here to use them in future careers on this device. Existing careers stay unchanged.</p></div>
      <div className="game-tools-actions"><button className="button button-primary" onClick={() => {
        try {
          const patch = createPreGamePatch(base, draft);
          localStorage.setItem(PRE_GAME_STORAGE_KEY, JSON.stringify(patch));
          setSavedDraft(draft);
          setNotice(`Saved ${patch.clubs.length} club edits and ${patch.players.length} player edits for new careers.`);
        } catch { setNotice("Unable to save. Check browser storage space."); }
      }}>Save Database</button><button className="button button-secondary" onClick={() => {
        if (window.confirm("Remove all saved pre-game edits on this device?")) {
          localStorage.removeItem(PRE_GAME_STORAGE_KEY); setDraft(base); setSavedDraft(base); setNotice("Pre-game database reset.");
        }
      }}>Reset Database</button></div>
      {notice && <p role="status">{notice}</p>}
    </div>
    <DatabaseEditor career={draft} setCareer={setDraft} onBack={leave} preGame />
  </section>;
}
