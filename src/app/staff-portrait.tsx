"use client";
import { staffPortraitLocation } from "@/lib/staff-portrait";

/** Stable portrait assignment keeps a person's appearance consistent across views. */
export default function StaffPortraitArt({ id, name, age, size, className = "" }: {
  id: string; name: string; age?: number; size: "tiny" | "small" | "large"; className?: string;
}) {
  const portrait = staffPortraitLocation(id, age);
  return <span className={`player-portrait portrait-${size} staff-portrait-art ${className}`}
    role="img" aria-label={name + " staff portrait"} title={name} data-face-key={id}
    style={{ "--staff-face-image": `url("${portrait.src}")`, "--staff-face-position": portrait.position, backgroundImage: `url("${portrait.src}")`, backgroundSize: "800% 800%",
      backgroundPosition: portrait.position } as React.CSSProperties} />;
}
