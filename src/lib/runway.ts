import { nonNegativeNumber, type CostScenario } from './decisionMath.ts';

export type RunwayState = 'missing' | 'setup_gap' | 'zero_burn' | 'estimate' | 'out_of_range';
export interface RunwayDescription { state: RunwayState; label: string; detail: string }

/** Describe a calculated runway without mistaking missing data or a cash gap for zero burn. */
export function describeRunway(cost: CostScenario, calculated: { monthly: number | null; runway: number | null }): RunwayDescription {
  const setup = nonNegativeNumber(cost.setup), cash = nonNegativeNumber(cost.cash);
  if (setup === null || cash === null || calculated.monthly === null) {
    return {state:'missing',label:'Unknown',detail:'Setup, every monthly cost and starting cash need valid inputs.'};
  }
  if (cash < setup) {
    return {state:'setup_gap',label:'Setup not funded',detail:'Starting cash is below the one-time setup assumption; no operating runway is established.'};
  }
  if (calculated.monthly === 0) {
    return {state:'zero_burn',label:'No finite estimate',detail:'Monthly burn is explicitly zero. This is not a claim of unlimited funding or business viability.'};
  }
  if (calculated.runway === null || !Number.isFinite(calculated.runway)) {
    return {state:'out_of_range',label:'Unavailable',detail:'The calculated runway exceeds the supported numeric range. Review the inputs.'};
  }
  return {state:'estimate',label:`${calculated.runway.toFixed(1)} months`,detail:'Based only on entered cash, setup and monthly costs; no revenue is assumed.'};
}
