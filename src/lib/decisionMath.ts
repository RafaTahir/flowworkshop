export interface CostScenario { currency: string; setup: string; rent: string; payroll: string; services: string; other: string; cash: string }
export const EMPTY_COST: CostScenario = { currency: 'USD', setup: '', rent: '', payroll: '', services: '', other: '', cash: '' };
/** Blank values stay unknown. A deliberate zero is valid. No implicit FX conversion. */
export function nonNegativeNumber(value: string): number | null {
  if (!value.trim() || value.length > 24 || !/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) return null;
  const number = Number(value);
  if(number===0 && /[1-9]/.test(value.split(/[eE]/)[0]))return null;
  return Number.isFinite(number) && number >= 0 && number <= 1e12 ? number : null;
}
export function scenarioTotals(cost: CostScenario) {
  const amounts = [cost.rent,cost.payroll,cost.services,cost.other].map(nonNegativeNumber);
  const monthly = amounts.every(v=>v!==null) ? amounts.reduce<number>((sum,v)=>sum+(v ?? 0),0) : null;
  const setup = nonNegativeNumber(cost.setup), cash = nonNegativeNumber(cost.cash);
  const yearOne = monthly !== null && setup !== null ? monthly*12+setup : null;
  const rawRunway = monthly !== null && monthly > 0 && setup !== null && cash !== null ? Math.max(0,(cash-setup)/monthly) : null;
  const runway = rawRunway !== null && Number.isFinite(rawRunway) ? rawRunway : null;
  return { monthly, yearOne, runway, shortfall: cash !== null && setup !== null && cash < setup };
}
export interface ScoreCriterion { id: string; label: string; weight: number }
export const CRITERIA: ScoreCriterion[] = [
  { id:'demand',label:'Customer access',weight:30 }, { id:'talent',label:'Team & talent',weight:20 },
  { id:'cost',label:'Operating economics',weight:20 }, { id:'setup',label:'Setup feasibility',weight:20 },
  { id:'fit',label:'Founder & lifestyle fit',weight:10 },
];
export function weightedPreference(scores: Record<string, number | undefined>, weights: Record<string, number>) {
  if (CRITERIA.some(c=>!Number.isFinite(scores[c.id]) || scores[c.id]!<1 || scores[c.id]!>5)) return null;
  if (CRITERIA.some(c=>weights[c.id] !== undefined && (!Number.isFinite(weights[c.id]) || weights[c.id] < 0 || weights[c.id] > 100))) return null;
  const total = CRITERIA.reduce((s,c)=>s+Math.max(0,weights[c.id]??c.weight),0);
  if (!total) return null;
  return CRITERIA.reduce((s,c)=>s+(scores[c.id]??0)*Math.max(0,weights[c.id]??c.weight),0)/total;
}
