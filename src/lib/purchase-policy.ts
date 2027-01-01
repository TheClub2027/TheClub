/** Payments stay off until explicitly enabled for a paid release. */
export function requiresPurchaseVerification(environment: Record<string, string | undefined>, configured: boolean) {
  return environment.CLUB_ENABLE_PAYMENTS === "1" && (configured || environment.CLUB_REQUIRE_PURCHASES === "1");
}
