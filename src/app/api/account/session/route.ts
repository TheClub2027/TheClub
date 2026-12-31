import { billingConfigured, billingUser, getEntitlements, releaseAccountSessionLease, updateAccountSessionLease } from "@/lib/billing-server";
import { verifiedTokenSessionId } from "@/lib/account-session";

export async function POST(request: Request) {
  const reply = (status: number, message: string) => Response.json({ message }, {
    status, headers: { "Cache-Control": "no-store" },
  });
  if (!billingConfigured()) return reply(503, "Account protection is unavailable.");
  if (request.headers.get("origin") !== process.env.CLUB_PUBLIC_ORIGIN) return reply(403, "Invalid origin.");
  const body = await request.json().catch(() => null) as { action?: unknown; takeover?: unknown } | null;
  if (!body || (body.action !== "claim" && body.action !== "renew" && body.action !== "release") ||
      (body.takeover !== undefined && typeof body.takeover !== "boolean")) return reply(400, "Invalid request.");
  const user = await billingUser(request).catch(() => null);
  if (!user) return reply(401, "Please sign in again.");
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  const sessionId = token ? verifiedTokenSessionId(token) : null;
  if (!sessionId) return reply(401, "Please sign in again.");
  try {
    if (body.action === "release") {
      await releaseAccountSessionLease(user, sessionId);
      return reply(200, "Released");
    }
    const products = await getEntitlements(user);
    if (!products.includes("full")) return reply(403, "Full game access is required.");
    const acquired = await updateAccountSessionLease(user, sessionId, body.action, body.action === "claim" && body.takeover === true);
    return acquired ? reply(200, "Active") : reply(409, "This account is playing in another session.");
  } catch { return reply(503, "Account protection is temporarily unavailable."); }
}
