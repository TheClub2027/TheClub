import type { Metadata } from "next";
import "./globals.css";
import "./ownership-office.css";
import "./experience.css";
import "./matchday-polish.css";
import "./training.css";
import "./training-desk.css";
import "./tactics-navigation.css";
import "./landing-visual.css";
import "./interface-refinement.css";
import "./gameplay-polish.css";
import "./stadium-architect-responsive.css";
import "./selection-refinement.css";
import "./stand-selection.css";
import "./match-control-room.css";
import "./matchday-workspace.css";
import "./ground-desk-refinement.css";
import "./ground-editor-layout.css";
import "./match-desk-responsive.css";
import "./ground-accessibility.css";
import "./opposition-instructions.css";
import "./conditional-tactics.css";
import "./tactical-selection-accessibility.css";
import "./match-desk-final.css";
import "./stadium-controls-final.css";
import "./ground-layout-accessible.css";
import "./facilities-review.css";
import "./latest-interface.css";
import "./career-desk-polish.css";
import "./club-broadcast-update.css";
import "./career-screen-update.css";
import "./newsroom-edition.css";
import "./dressing-room-medical.css";
import "./responsive-reading.css";
import "./career-editorial.css";
import "./heading-alignment.css";
import "./career-intelligence.css";
import "./manager-studio.css";
import "./legal.css";
import "./help-desk.css";
import "./new-ground-builder.css";
import "./broadcast-workspace.css";
import "./readability-finish.css";
import "./evidence-desk.css";
import "./tactics-responsive-review.css";
import "./staff-positions.css";
import "./workspace-readability.css";
import "./layout-review.css";
import "./player-trading-desk.css";
import "./compact-workspaces.css";
import "./dense-layout.css";
import "./final-workspaces.css";
import "./club-identity.css";
import "./club-future.css";
import "./club-editorial.css";
import "./club-atelier.css";
import "./club-green-desk.css";
import "./club-hub-review.css";
import "./player-depth.css";
import "./system-command-bar.css";
import "./training-desk-extra.css";
import "./player-performance-desk.css";
import "./review-workspaces.css";
import "./management-workspace-refinements.css";
import "./stadium-impact.css";
import "./club-crest-detail.css";
import "./competition-honours.css";
import "./competition-reward-grid.css";
import "./game-density.css";
import "./playing-time.css";
import "./compact-review-fixes.css";
import "./press-room-profile-refinement.css";
import "./match-radar-workspace.css";
import "./release-reading-fixes.css";
import "./mobile-newsroom.css";
import "./management-polish.css";
import "./matchday-review.css";
import "./laptop-density.css";
import "./staff-directory-table.css";
import "./workspace-density-review.css";

export const metadata: Metadata = {
  title: "The Club · Football Management",
  description: "Build your club, shape your squad and create a stadium worth remembering.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}<footer className="legal-footer" aria-label="Legal information"><a href="/help">Help</a><a href="/legal/terms">Terms of Sale</a><a href="/legal/privacy">Privacy</a><a href="/legal/refunds">Refunds</a><a href="/legal/cookies">Cookies and Storage</a></footer></body>
    </html>
  );
}


