/** Production deployments require verified purchases unless explicitly designated a free preview. */
export function requiresPurchaseVerification(environment: Record<string, string | undefined>, configured: boolean) {
  if (configured || environment.CLUB_REQUIRE_PURCHASES === "1") return true;
  return environment.NODE_ENV === "production" && environment.CLUB_FREE_PREVIEW !== "1";
}
