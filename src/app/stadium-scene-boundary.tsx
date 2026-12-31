import { Component, type ReactNode } from "react";
import type { Club } from "@/lib/game";
import type { Draft } from "./stadium-architect";
import type { StandSide } from "@/lib/stadium-designs";
import type { StadiumFacilityKey } from "@/lib/stadium-facilities";

/** Report a failed 3D scene to the caller so it can offer a retry. */
export class StadiumSceneBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

