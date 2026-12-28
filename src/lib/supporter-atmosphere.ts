export type AtmosphereInputs = {
  occupancy: number; loyalty: number; confidence: number; standing: boolean; covered: boolean; coveredShare?: number;
  awayShare: number; rivalry: boolean; stakes: number; recentForm: number;
};

/** Crowd influence is deliberately small compared with differences in team quality. */
export function calculateSupporterAtmosphere(input: AtmosphereInputs) {
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
  const factors = {
    crowd: (clamp(input.occupancy, 0, 1) - 0.65) * 32,
    loyalty: (clamp(input.loyalty, 0, 100) - 60) * 0.24,
    sentiment: (clamp(input.confidence, 0, 100) - 60) * 0.25,
    acoustics: (input.standing ? 3 : 0) + clamp(input.coveredShare ?? Number(input.covered), 0, 1) * 3,
    rivalry: input.rivalry ? 9 : 0,
    stakes: clamp(input.stakes, 0, 1) * 7,
    form: clamp(input.recentForm, -1, 1) * 4,
    awaySupport: -clamp(input.awayShare, 0, 0.3) * 24,
  };
  const rating = Math.round(clamp(58 + Object.values(factors).reduce((sum, value) => sum + value, 0), 15, 95));
  const homeAdvantage = Math.round(clamp(0.18 + (rating - 60) * 0.0015, 0.12, 0.23) * 1000) / 1000;
  return { rating, homeAdvantage, factors };
}
