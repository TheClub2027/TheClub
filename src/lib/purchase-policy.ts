/** Allow game review while checkout is being configured. Enforce purchases when explicitly required or configured. */
export function requiresPurchaseVerification(environment: Record<string, string | undefined>, configured: boolean) {
  return configured || environment.CLUB_REQUIRE_PURCHASES === "1";
}
