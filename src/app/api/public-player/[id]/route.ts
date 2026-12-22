import { NextResponse } from "next/server";
import { getWorldPlayerDetails } from "@/lib/world-database";
import { publicPlayerProfile } from "@/lib/public-player-profile";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const player = getWorldPlayerDetails(id);
  if (!player) return NextResponse.json({ error: "Player not found" }, { status: 404 });
  return NextResponse.json(publicPlayerProfile(player));
}
