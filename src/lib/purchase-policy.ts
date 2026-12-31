/** Production fails closed unless explicitly designated as a free review preview. */
export function requiresPurchaseVerification(environment: Record<string, string | undefined>, configured: boolean) {
  return configured || environment.CLUB_REQUIRE_PURCHASES === "1"
    || (environment.NODE_ENV === "production" && environment.CLUB_FREE_PREVIEW !== "1");
}
