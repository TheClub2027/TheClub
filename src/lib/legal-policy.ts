export const LEGAL_VERSION = "2026-12-20";

export function getTraderDetails() {
  return {
    name: process.env.CLUB_TRADER_NAME?.trim() ?? "",
    // Only a deliberately supplied public professional address may be displayed.
    address: process.env.CLUB_PUBLIC_TRADING_ADDRESS?.trim() ?? "",
    email: process.env.CLUB_SUPPORT_EMAIL?.trim() ?? "",
    vat: process.env.CLUB_VAT_NUMBER?.trim() ?? "",
  };
}

export function legalSalesReady() {
  const { name, address, email } = getTraderDetails();
  return Boolean(name && address && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
}

export function validDigitalConsent(value: unknown): value is { immediateSupply: true; cancellationAcknowledged: true; version: string } {
  if (!value || typeof value !== "object") return false;
  const consent = value as Record<string, unknown>;
  return consent.immediateSupply === true && consent.cancellationAcknowledged === true && consent.version === LEGAL_VERSION;
}

export const REFUND_REASONS = ["Cancel within 14 days", "Faulty or inaccessible content", "Content not as described", "Duplicate payment", "Other"] as const;
export function isRefundReason(value: unknown): value is typeof REFUND_REASONS[number] {
  return typeof value === "string" && (REFUND_REASONS as readonly string[]).includes(value);
}
