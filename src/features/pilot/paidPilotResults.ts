import { blankPilot, channels, fields, metricText, pilotIssue, pilotMetrics, type PilotKey } from './pilotMath.ts';
import { paidPilotPaymentNote, paidPilotPaymentSource } from './paidPilotGuide.ts';

export { paidPilotResultFilename, paidPilotWorksheetFilename } from './paidPilotGuide.ts';

export const paidPilotArms = ['A', 'B'] as const;
export type PaidPilotArm = typeof paidPilotArms[number];
export const paidPilotChannels = channels;
const paidPilotKeys = ['price', 'qualified', 'paid', 'spend', 'eligible', 'renewed'] as const satisfies readonly PilotKey[];
export type PaidPilotKey = typeof paidPilotKeys[number];
const aggregateKeys: ReadonlySet<PilotKey> = new Set(paidPilotKeys);
export const paidPilotFields = fields.filter((field): field is Extract<typeof fields[number], { key: PaidPilotKey }> => aggregateKeys.has(field.key));
const fieldLabels = Object.fromEntries(paidPilotFields.map(({ key, label }) => [key, label]));

export type PaidPilotCohort = Partial<Record<PaidPilotKey, number>> & {
  channel?: typeof paidPilotChannels[number];
  observedOn?: string;
};
export type PaidPilotResults = Record<PaidPilotArm, PaidPilotCohort>;
export type PaidPilotMetricStatus = 'calculated' | 'missing' | 'zero-denominator' | 'invalid';

export const paidPilotStorageKey = 'flow-nyc-paid-pilot-results-v1';
const storageVersion = 1;
const cohortKeys: readonly string[] = [...paidPilotKeys, 'channel', 'observedOn'];
const funnel = ['qualified', 'paid', 'eligible', 'renewed'] as const;

const metricInputs = [
  { id: 'conversion', numerator: 'paid', denominator: 'qualified' },
  { id: 'acquisition', numerator: 'spend', denominator: 'paid' },
  { id: 'renewal', numerator: 'renewed', denominator: 'eligible' },
] as const;
const operandLabels = {
  qualified: ['qualified offer', 'qualified offers'],
  paid: ['first-month paying subscriber', 'first-month paying subscribers'],
  spend: ['acquisition spend', 'acquisition spend'],
  eligible: ['subscriber due for renewal', 'subscribers due for renewal'],
  renewed: ['successful second-month payment', 'successful second-month payments'],
} as const;

export const paidPilotMethods = [
  'Count each qualified person once per cohort. Count completed payments through the observation date.',
  'Paid conversion divides first-month paying subscribers by qualified people offered that price.',
  'Acquisition cost divides cohort acquisition spend by first-month paying subscribers.',
  'Month-two renewal divides successful second-month payments by paying subscribers due for renewal by the observation date.',
  'A missing input leaves the result unknown. A denominator of zero leaves the result undefined.',
] as const;

export function blankPaidPilotResults(): PaidPilotResults {
  return { A: {}, B: {} };
}

export function paidPilotToday(now = new Date()): string {
  const [year, month, day] = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  return [String(year).padStart(4, '0'), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const day = new Date(value + 'T00:00:00Z');
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasExactKeys(value: Record<string, unknown>, expected: readonly string[]) {
  const keys = Object.keys(value);
  return keys.length === expected.length && keys.every(key => expected.includes(key));
}

export function paidPilotIssue(value: unknown, today = paidPilotToday()): { field?: PaidPilotKey; message: string } | null {
  if (!isRecord(value) || Object.keys(value).some(key => !cohortKeys.includes(key))) {
    return { message: 'Use only the aggregate cohort fields.' };
  }
  const cohort = value as PaidPilotCohort;
  if (cohort.channel !== undefined && !paidPilotChannels.includes(cohort.channel)) {
    return { message: 'Choose one of the listed acquisition channels.' };
  }
  if (cohort.observedOn !== undefined && (!isCalendarDate(cohort.observedOn) || cohort.observedOn > today)) {
    return { message: 'Use a valid observation date of today or earlier.' };
  }

  const issue = pilotIssue({ ...blankPilot(), ...cohort });
  if (issue) return { field: paidPilotFields.find(field => field.key === issue.field)?.key, message: issue.message };
  for (const field of paidPilotFields) {
    const value = cohort[field.key];
    if (field.unit === 'money' && value !== undefined && Math.round(value * 100) / 100 !== value) {
      return { field: field.key, message: 'Enter ' + field.label.toLowerCase() + ' in whole cents.' };
    }
  }

  let previous: { key: typeof funnel[number]; value: number } | undefined;
  for (const key of funnel) {
    const value = cohort[key];
    if (value === undefined) continue;
    if (previous && value > previous.value) {
      return { field: key, message: `${fieldLabels[key]} cannot exceed ${fieldLabels[previous.key].toLowerCase()}.` };
    }
    previous = { key, value };
  }
  return null;
}

export function paidPilotProblem(value: unknown, today = paidPilotToday()): string | null {
  return paidPilotIssue(value, today)?.message ?? null;
}

function inputText(value: number | undefined, money = false): string {
  if (value === undefined) return 'Unknown';
  return money ? metricText(value, 'USD') : value.toLocaleString('en-US');
}

function operandText(key: keyof typeof operandLabels, value?: number) {
  const [singular, plural] = operandLabels[key];
  return `${inputText(value, key === 'spend')} ${value === 1 ? singular : plural}`;
}

function resultText(actual: number | null, unit: string) {
  const text = metricText(actual, unit);
  if (actual !== null && actual > 0 && text === metricText(0, unit)) return unit === 'USD' ? '<$0.01' : '<0.1%';
  return text;
}

export function paidPilotMetrics(cohort: PaidPilotCohort, today = paidPilotToday()) {
  const problem = paidPilotProblem(cohort, today);
  const values: PaidPilotCohort = problem ? {} : cohort;
  return pilotMetrics({ ...blankPilot(), ...values }).map(({ name, actual, unit }, index) => {
    const { id, numerator, denominator } = metricInputs[index];
    const a = values[numerator];
    const b = values[denominator];
    const operation = `${operandText(numerator, a)} ÷ ${operandText(denominator, b)}`;
    const status: PaidPilotMetricStatus = problem ? 'invalid' : b === 0 ? 'zero-denominator' : actual === null ? 'missing' : 'calculated';
    return {
      id, name, status, unit,
      actual,
      value: problem ? 'Invalid inputs' : b === 0 ? 'Undefined' : resultText(actual, unit),
      detail: problem ?? (b === 0 ? operation + '. A nonzero denominator is required.' : operation),
      numerator: { label: operandLabels[numerator][1], value: a ?? null },
      denominator: { label: operandLabels[denominator][1], value: b ?? null },
    };
  });
}

function requirePaidPilotResults(value: unknown, today: string): PaidPilotResults {
  if (!isRecord(value) || !hasExactKeys(value, paidPilotArms)) {
    throw new Error('Expected two aggregate cohorts, A and B.');
  }
  for (const arm of paidPilotArms) {
    if (!isRecord(value[arm])) throw new Error('Invalid aggregate cohort data.');
    const problem = paidPilotProblem(value[arm], today);
    if (problem) throw new Error('Cohort ' + arm + ' · ' + problem);
  }
  return value as PaidPilotResults;
}

export function parsePaidPilotResults(raw: string | null, today = paidPilotToday()): PaidPilotResults {
  if (raw === null) return blankPaidPilotResults();
  const saved: unknown = JSON.parse(raw);
  if (!isRecord(saved) || saved.version !== storageVersion || !hasExactKeys(saved, ['version', 'cohorts'])) {
    throw new Error('Invalid saved paid pilot results.');
  }
  return requirePaidPilotResults(saved.cohorts, today);
}

export function serializePaidPilotResults(results: PaidPilotResults, today = paidPilotToday()): string {
  return JSON.stringify({ version: storageVersion, cohorts: requirePaidPilotResults(results, today) });
}

function cohortInputLines(cohort?: PaidPilotCohort): string[] {
  const blank = cohort ? 'Unknown' : '________';
  return [
    'Acquisition channel · ' + (cohort?.channel ?? blank),
    'Observed through (YYYY-MM-DD) · ' + (cohort?.observedOn ?? blank),
    ...paidPilotFields.map(field => field.label + ' · ' + (cohort ? inputText(cohort[field.key], field.unit === 'money') : blank)),
  ];
}

const methods = [
  '', 'Calculation methods', ...paidPilotMethods,
  '', paidPilotPaymentNote, paidPilotPaymentSource.title, paidPilotPaymentSource.url, '',
];

export function formatPaidPilotResults(results: PaidPilotResults, today = paidPilotToday()): string {
  const cohorts = requirePaidPilotResults(results, today);
  return [
    'NYC paid pilot cohort comparison',
    ...paidPilotArms.flatMap(arm => [
      '', 'Cohort ' + arm,
      ...cohortInputLines(cohorts[arm]),
      ...paidPilotMetrics(cohorts[arm], today).map(metric => `${metric.name} · ${metric.value} · ${metric.detail}`),
    ]),
    ...methods,
  ].join('\n');
}

export function formatPaidPilotWorksheet(): string {
  const metricLines = pilotMetrics(blankPilot()).map(({ name }) => name + ' · ________');
  return [
    'NYC paid pilot cohort worksheet',
    'Use aggregate counts and amounts for two opt-in cohorts.',
    ...paidPilotArms.flatMap(arm => ['', 'Cohort ' + arm, ...cohortInputLines(), ...metricLines]),
    ...methods,
  ].join('\n');
}
