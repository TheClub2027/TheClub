import type { TacticalPhasePlan } from "./game";

const unit = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));

/** The press has to reach the ball. Direct exits evade the first line but carry
 * their own execution risk, especially when the outlet is isolated. */
export function buildUpMatchup(input: {
  attacking: TacticalPhasePlan["onBall"]; defending: TacticalPhasePlan["offBall"];
  ownThird: boolean; pressureDistance: number; laneDistance: number;
  passDistance: number; passerQuality: number; receiverSupport: number; defensiveLine: number;
}) {
  const press = input.defending === "High press" || input.defending === "Press on goal kicks";
  if (!input.ownThird || !press) return { interceptionMultiplier: 1, executionRisk: 0, outletRisk: 0 };
  const pressure = unit((16 - input.pressureDistance) / 16);
  const lane = unit((10 - input.laneDistance) / 10);
  const quality = unit(input.passerQuality / 100);
  const support = unit(input.receiverSupport / 3);
  const direct = input.attacking === "Direct play" || input.attacking === "Switch play early";
  const short = input.attacking === "Patient build-up" || input.attacking === "Quick combinations" || input.attacking === "Play through the press";
  const bypass = direct ? unit((input.passDistance - 12) / 28) : 0;
  const exposure = pressure * .55 + lane * .45;
  const interceptionMultiplier = Math.max(.65, Math.min(1.35,
    1 + exposure * ((short ? .32 : .13) * (1 - quality * .45) - bypass * .38)));
  return {
    interceptionMultiplier,
    executionRisk: short ? exposure * (1 - quality) * .045 * (1 - support * .45) : 0,
    outletRisk: direct ? bypass * (1 - support) * (.018 + unit((input.defensiveLine - 35) / 65) * .025) : 0,
  };
}
