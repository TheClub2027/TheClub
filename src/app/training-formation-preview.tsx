"use client";
import { getFormationSlots, type Career } from "@/lib/game";
export default function FormationPreview({ career }: { career: Career }) {
  const slots = getFormationSlots(career.formation);
  const rows: number[][] = [];
  slots.forEach((position, i) => {
    if (!rows.length || slots[rows[rows.length - 1][0]] !== position) rows.push([]);
    rows[rows.length - 1].push(i);
  });
  const points = rows.flatMap((row, r) => row.map((slot, j) => ({
    slot, x: 35 + r * 330 / Math.max(1, rows.length - 1),
    y: 100 + (j - (row.length - 1) / 2) * Math.min(44, 140 / Math.max(1,row.length - 1))
  })));
  return <svg className="td-pitch" viewBox="0 0 400 200" role="img" aria-label={"Formation " + career.formation + " preview"}>
    <defs><pattern id="td-grass" width="80" height="200" patternUnits="userSpaceOnUse"><rect width="80" height="200" fill="#21543b"/><rect width="40" height="200" fill="#286446"/></pattern></defs>
    <rect x="0" y="0" width="400" height="200" rx="8" fill="url(#td-grass)"/>
    <g fill="none" stroke="#a3c6a8" strokeWidth="1.2" opacity=".8"><rect x="12" y="12" width="376" height="176"/><path d="M200 12v176 M12 51h48v98H12 M388 51h-48v98h48 M12 78h17v44H12 M388 78h-17v44h17"/><circle cx="200" cy="100" r="27"/><circle cx="200" cy="100" r="2"/></g>
    {points.map(({slot,x,y}) => <g key={slot}><circle cx={x} cy={y} r="10" fill="#10251d" stroke="#d8c57a" strokeWidth="1.5"/><text x={x} y={y+3.5} textAnchor="middle" fill="#eaf5e9" fontSize="9" fontWeight="700">{slot+1}</text></g>)}
  </svg>;
}
