import { nonNegativeNumber, scenarioTotals, type CostScenario } from './decisionMath.ts';
import { costStressCase } from './costStress.ts';
import { describeRunway } from './runway.ts';

const INPUTS = [
  ['setup', 'Setup'], ['rent', 'Monthly rent'], ['payroll', 'Monthly payroll'],
  ['services', 'Monthly services'], ['other', 'Monthly other'], ['cash', 'Cash available'],
] as const;

/** Apply the same validity rules as the screen; an exported draft is not a quote. */
export function decisionMemoCostLines(cost: CostScenario): string[] {
  const totals = scenarioTotals(cost);
  const inputLines = INPUTS.map(([key, label]) => {
    const raw = cost[key];
    if (!raw.trim()) return `${label}: Unknown`;
    if (nonNegativeNumber(raw) === null) return `${label}: Unknown (invalid input excluded: ${JSON.stringify(raw)})`;
    return `${label}: ${raw}`;
  });
  const runway = describeRunway(cost, totals);
  return [
    ...inputLines,
    `Monthly total: ${totals.monthly ?? 'Unknown'}`,
    `Year-one cost: ${totals.yearOne ?? 'Unknown'}`,
    `12-month cash gap: ${costStressCase(cost, 1).cashGap ?? 'Unknown'}`,
    `Runway: ${runway.label}`,
    `Runway interpretation: ${runway.detail}`,
    ...(totals.shortfall ? ['Warning: starting cash does not cover the one-time setup assumption.'] : []),
  ];
}
