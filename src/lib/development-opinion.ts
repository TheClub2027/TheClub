export function developmentOpinion(estimate: number | null | undefined, confidence = 0): string {
  if (estimate == null) return "Further observation required";
  if (confidence < 55) return "Development prospects remain uncertain";
  if (estimate >= 85) return "Could become an excellent player";
  if (estimate >= 75) return "Showing encouraging signs of development";
  if (estimate >= 65) return "Could develop into a good first-team player";
  return "May struggle to progress beyond the current level";
}
