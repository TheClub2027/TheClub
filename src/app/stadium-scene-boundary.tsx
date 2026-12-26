import { Component, useEffect, useState, type ReactNode } from "react";
import type { Club } from "@/lib/game";
import type { Draft } from "./stadium-architect";
import type { StandSide } from "@/lib/stadium-designs";
import type { StadiumFacilityKey } from "@/lib/stadium-facilities";

/** Keep a usable ground plan available if a GPU scene or its chunk fails. */
export class StadiumSceneBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export function useStadiumPlanView() {
  const [plan, setPlan] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 760px), (pointer: coarse)");
    const update = () => setPlan(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return plan;
}
