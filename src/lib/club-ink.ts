import type { ClubBadge } from "./game";

function luminance(hex: string) {
  const match = /^#([\da-f]{6})$/i.exec(hex);
  if (!match) return 0.5;
  const [r,g,b] = [0,2,4].map(i => parseInt(match[1].slice(i,i+2),16)/255)
    .map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return .2126*r + .7152*g + .0722*b;
}
function contrast(a: string, b: string) {
  const x=luminance(a), y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
/** Choose a device colour that remains legible against the club's field. */
export function clubDeviceInks(badge: ClubBadge) {
  const [primary, secondary] = badge.colors;
  const candidates = [secondary, badge.accent ?? "#d9b86c", "#f1dfac", "#f4f1e8", "#17201a"];
  const metal = candidates.reduce((best, c) => contrast(c,primary)>contrast(best,primary) ? c : best);
  const ink = contrast("#17201a",metal) >= contrast("#fff5dc",metal) ? "#17201a" : "#fff5dc";
  return { metal, ink, accent: contrast(secondary,metal)>1.5 ? secondary : badge.accent ?? "#d9b86c" };
}
