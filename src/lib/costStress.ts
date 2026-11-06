import { nonNegativeNumber, scenarioTotals, type CostScenario } from './decisionMath.ts';
export interface CostStressCase {
  multiplier: number;
  monthly: number | null;
  firstYear: number | null;
  runway: number | null;
  cashGap: number | null;
}
/** A mechanical sensitivity test of user costs, never a forecast or sourced market estimate. */
export function costStressCase(cost: CostScenario, multiplier: number): CostStressCase {
  if (!Number.isFinite(multiplier) || multiplier < 0 || multiplier > 10) throw new Error('Unsupported cost multiplier');
  const baseline = scenarioTotals(cost);
  const setup = nonNegativeNumber(cost.setup), cash = nonNegativeNumber(cost.cash);
  const monthly = baseline.monthly === null ? null : baseline.monthly * multiplier;
  const firstYear = monthly === null || setup === null ? null : setup + monthly * 12;
  const rawRunway = monthly === null || monthly === 0 || setup === null || cash === null ? null : Math.max(0, cash - setup) / monthly;
  // Suppress only arithmetic noise from summed/multiplied binary decimals.
  // This is scale-aware, not rounding whole inputs or hiding a real cent of funding.
  const gap = firstYear === null || cash === null ? null : firstYear - cash;
  const tolerance = Number.EPSILON * 8 * Math.max(1, Math.abs(firstYear ?? 0), Math.abs(cash ?? 0));
  return {
    multiplier, monthly, firstYear,
    runway: rawRunway !== null && Number.isFinite(rawRunway) ? rawRunway : null,
    cashGap: gap === null ? null : gap <= tolerance ? 0 : gap,
  };
}
