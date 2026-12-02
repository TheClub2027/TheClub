import { getPlayerPhotoPortrait, getStaffPhotoPortrait, isPlayerPortraitUnlocked } from "@/lib/player-faces";

function AtlasPortrait({ id, name, size, portrait, identity, className }: { id: string; name: string; size: "tiny" | "small" | "large"; portrait: ReturnType<typeof getPlayerPhotoPortrait>; identity: "player" | "staff"; className?: string }) {
  if (!portrait) return <span className={`player-portrait portrait-${size} player-portrait-blackout ${className ?? ""}`} role="img" aria-label={`${name}'s portrait is unavailable`} title={`${name} · portrait unavailable`} data-face-key={id}>
    <svg viewBox="0 0 72 88" aria-hidden="true" focusable="false">
      <rect width="72" height="88" fill="#080b0a" />
      <circle cx="36" cy="30" r="15" fill="#000" />
      <path d="M8 88c1-19 11-31 28-31s27 12 28 31Z" fill="#000" />
    </svg>
  </span>;
  const columnPosition = (portrait.column / (portrait.gridSize - 1)) * 100;
  const rowPosition = (portrait.row / (portrait.gridSize - 1)) * 100;
  return <span className={`player-portrait portrait-${size} player-portrait-photo ${className ?? ""}`} role="img" aria-label={`${name} ${identity} portrait`} title={name} data-face-key={id}>
    <span className="player-portrait-image" aria-hidden="true" style={{
      backgroundImage: `url("${portrait.src}")`,
      backgroundPosition: `${columnPosition}% ${rowPosition}%`,
    }} />
  </span>;
}

export function PlayerPortrait({ id, name, size = "small", shirtColor = "#376e5b", age = 18 }: { id: string; name: string; size?: "tiny" | "small" | "large"; shirtColor?: string; age?: number }) {
  if (!isPlayerPortraitUnlocked(age)) return <span className={`player-portrait portrait-${size} youth-portrait-hidden`} aria-label={`${name}'s portrait is revealed at age 16`} title={`${name} · Academy player`}>
    <svg viewBox="0 0 72 88" role="img" aria-hidden="true">
      <defs>
        <linearGradient id={`youth-back-${id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#263b34" /><stop offset="1" stopColor="#101a17" /></linearGradient>
        <linearGradient id={`youth-shirt-${id}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={shirtColor} /><stop offset="1" stopColor="#18251f" /></linearGradient>
      </defs>
      <rect width="72" height="88" rx="12" fill={`url(#youth-back-${id})`} />
      <circle cx="36" cy="33" r="14" fill="#87948c" opacity=".68" />
      <path d="M22 34c0-14 7-22 14-22s14 8 14 22c-4-5-8-7-14-7s-10 2-14 7Z" fill="#46564e" />
      <path d="M29 47h14v13H29z" fill="#69776f" />
      <path d="M8 88c1-15 8-23 19-26l9 8 9-8c11 3 18 11 19 26Z" fill={`url(#youth-shirt-${id})`} />
      <path d="m29 61 7 9 7-9" fill="none" stroke="#d9e0d8" strokeOpacity=".38" strokeWidth="1.4" />
    </svg>
  </span>;

  return <AtlasPortrait id={id} name={name} size={size} portrait={getPlayerPhotoPortrait(id)} identity="player" />;
}

export function StaffPortrait({ id, name, sourcePlayerId, size = "small", className }: { id: string; name: string; sourcePlayerId?: string; size?: "tiny" | "small" | "large"; className?: string }) {
  const portrait = sourcePlayerId ? getPlayerPhotoPortrait(sourcePlayerId) : getStaffPhotoPortrait(id);
  return <AtlasPortrait id={sourcePlayerId ?? `staff:${id}`} name={name} size={size} portrait={portrait} identity="staff" className={className} />;
}

