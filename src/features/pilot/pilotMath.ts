export const channels = ['Unassigned', 'Education event', 'Community newsletter', 'Campus program', 'Professional network', 'Organic discovery', 'Other'] as const;
export const decisions = ['Undecided', 'Continue', 'Revise', 'Stop'] as const;
export const fields = [
  { key: 'price', label: 'Monthly subscription price (USD)', group: 'Assumptions', unit: 'money' },
  { key: 'conversionTarget', label: 'Target paid conversion (%)', group: 'Assumptions', unit: 'percent' },
  { key: 'costTarget', label: 'Maximum acquisition cost (USD)', group: 'Assumptions', unit: 'money' },
  { key: 'renewalTarget', label: 'Target month-two renewal (%)', group: 'Assumptions', unit: 'percent' },
  { key: 'qualified', label: 'Qualified people offered this price', group: 'Observed results', unit: 'count' },
  { key: 'paid', label: 'First-month paying subscribers', group: 'Observed results', unit: 'count' },
  { key: 'spend', label: 'Acquisition spend for this cohort (USD)', group: 'Observed results', unit: 'money' },
  { key: 'eligible', label: 'Paid subscribers due for month two', group: 'Observed results', unit: 'count' },
  { key: 'renewed', label: 'Successful second-month payments', group: 'Observed results', unit: 'count' },
] as const;
export type PilotKey = typeof fields[number]['key'];
export type PilotValues = Partial<Record<PilotKey, number>> & { channel: typeof channels[number]; decision: typeof decisions[number]; observedOn?: string };
export const blankPilot = (): PilotValues => ({ channel: 'Unassigned', decision: 'Undecided' });
// A blank stage is unknown. Every reported count must still fit all earlier known counts.
export const pilotCountRules = [
  ['paid', 'qualified', 'Paying subscribers cannot exceed the qualified people offered this price.'],
  ['eligible', 'paid', 'People due for renewal must belong to the same paying cohort.'],
  ['eligible', 'qualified', 'Paid subscribers due for month two cannot exceed qualified people offered this price.'],
  ['renewed', 'eligible', 'Renewals cannot exceed the number due for renewal.'],
  ['renewed', 'paid', 'Successful second-month payments cannot exceed first-month paying subscribers.'],
  ['renewed', 'qualified', 'Successful second-month payments cannot exceed qualified people offered this price.'],
] as const;
export function pilotIssue(value: Partial<Record<PilotKey, number>>): { field: PilotKey; message: string } | null {
  for (const field of fields) {
    const n = value[field.key];
    if (n !== undefined && (!Number.isFinite(n) || n < 0 || n > (field.unit === 'percent' ? 100 : 1000000000) || (field.unit === 'count' && !Number.isSafeInteger(n)))) {
      return { field: field.key, message: 'Check ' + field.label.toLowerCase() + '.' };
    }
  }
  for (const [field, earlier, message] of pilotCountRules) {
    const count = value[field], limit = value[earlier];
    if (count !== undefined && limit !== undefined && count > limit) return { field, message };
  }
  return null;
}
export function pilotProblem(value: PilotValues): string | null {
  return pilotIssue(value)?.message ?? null;
}
function ratio(a?: number, b?: number) { return a === undefined || b === undefined || b === 0 ? null : a / b; }
export function pilotMetrics(value: PilotValues) {
  const { paid, qualified, spend, eligible, renewed } = pilotIssue(value) ? blankPilot() : value;
  const conversion = ratio(paid, qualified), cost = ratio(spend, paid), renewal = ratio(renewed, eligible);
  return [
    { name: 'Paid conversion', actual: conversion === null ? null : conversion * 100, target: value.conversionTarget, unit: '%', lower: false },
    { name: 'Acquisition cost', actual: cost, target: value.costTarget, unit: 'USD', lower: true },
    { name: 'Month-two renewal', actual: renewal === null ? null : renewal * 100, target: value.renewalTarget, unit: '%', lower: false },
  ];
}
export function metricText(value: number | null | undefined, unit: string) {
  if (value == null) return 'Unknown';
  return unit === 'USD' ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value) : value.toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%';
}
export function pilotExport(data: readonly PilotValues[]) {
  return ['Private subscription pilot comparison', ...data.flatMap((v,i) => [
    '', 'Pilot ' + (i === 0 ? 'A' : 'B') + ' · ' + v.channel, 'Observed through: ' + (v.observedOn || 'Unrecorded'),
    ...fields.map(field => field.label + ': ' + (v[field.key] ?? 'Unknown')),
    ...pilotMetrics(v).map(row => row.name + ': ' + metricText(row.actual,row.unit) + ' / target ' + metricText(row.target,row.unit)),
    'Decision: ' + v.decision,
  ])].join('\n');
}
