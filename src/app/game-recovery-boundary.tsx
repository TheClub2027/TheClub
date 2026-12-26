"use client";
import { Component, type ReactNode } from "react";
import { writeGameTabSession } from "@/lib/game-tab-session";

/** A rendering failure must never discard the player's saved career. */
export default class GameRecoveryBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="game-recovery" role="alert">
      <h1>The game needs to recover</h1>
      <p>This view could not be displayed. Your last saved career remains in the save library.</p>
      <button type="button" className="button button-primary" onClick={() => window.location.reload()}>Reload saved career</button>
      <button type="button" className="button button-secondary" onClick={() => {
        try { writeGameTabSession(window.sessionStorage, null); } catch { /* Storage is optional. */ }
        window.location.reload();
      }}>Return to save library</button>
    </main>;
  }
}
