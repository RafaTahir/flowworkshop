import assert from 'node:assert/strict';
import test from 'node:test';
import { paidPilotPaymentNote, paidPilotPaymentSource } from '../src/features/pilot/paidPilotGuide.ts';
import {
  blankPaidPilotResults, formatPaidPilotResults, formatPaidPilotWorksheet,
  paidPilotArms, paidPilotChannels, paidPilotFields, paidPilotMethods, paidPilotMetrics,
  paidPilotProblem, paidPilotResultFilename, paidPilotToday, paidPilotWorksheetFilename,
  parsePaidPilotResults, serializePaidPilotResults,
} from '../src/features/pilot/paidPilotResults.ts';

const today = '2026-12-03';
const outcomes = {
  A: { channel: 'Education event', observedOn: '2026-11-30', price: 5, qualified: 40, paid: 8, spend: 100, eligible: 5, renewed: 4 },
  B: { channel: 'Community newsletter', observedOn: '2026-12-01', price: 5.75, qualified: 30, paid: 3, spend: 72, eligible: 2, renewed: 1 },
};

test('two cohorts compare paid conversion, spend per payer and eligible renewal with separate operands', () => {
  assert.deepEqual(paidPilotArms, ['A', 'B']);
  assert.deepEqual(paidPilotFields.map(field => field.key), ['price', 'qualified', 'paid', 'spend', 'eligible', 'renewed']);
  assert.ok(paidPilotChannels.includes('Education event'));
  const a = paidPilotMetrics(outcomes.A, today);
  assert.deepEqual(a.map(metric => [metric.name, metric.value, metric.detail]), [
    ['Paid conversion', '20%', '8 first-month paying subscribers ÷ 40 qualified offers'],
    ['Acquisition cost', '$12.50', '$100.00 acquisition spend ÷ 8 first-month paying subscribers'],
    ['Month-two renewal', '80%', '4 successful second-month payments ÷ 5 subscribers due for renewal'],
  ]);
  assert.deepEqual(a.map(metric => [metric.numerator.value, metric.denominator.value]), [[8, 40], [100, 8], [4, 5]]);
  assert.deepEqual(a.map(metric => metric.status), ['calculated', 'calculated', 'calculated']);
  assert.deepEqual(paidPilotMetrics(outcomes.B, today).map(metric => metric.value), ['10%', '$24.00', '50%']);
});

test('observed zero, missing inputs and known zero denominators have distinct outputs', () => {
  const zero = paidPilotMetrics({ qualified: 40, paid: 8, spend: 0, eligible: 5, renewed: 0 }, today);
  assert.equal(zero[1].value, '$0.00');
  assert.equal(zero[2].value, '0%');
  assert.equal(paidPilotMetrics({ qualified: 40, paid: 0 }, today)[0].actual, 0);
  assert.equal(paidPilotMetrics({ qualified: 5_000, paid: 1 }, today)[0].value, '<0.1%');
  assert.equal(paidPilotMetrics({ paid: 5, spend: 0.01 }, today)[1].value, '<$0.01');

  const missing = paidPilotMetrics({ qualified: 40, renewed: 0 }, today);
  assert.deepEqual(missing.map(metric => metric.status), ['missing', 'missing', 'missing']);
  assert.deepEqual(missing.map(metric => metric.value), ['Unknown', 'Unknown', 'Unknown']);
  assert.equal(missing[0].detail, 'Unknown first-month paying subscribers ÷ 40 qualified offers');
  assert.equal(missing[2].detail, '0 successful second-month payments ÷ Unknown subscribers due for renewal');

  const undefinedRatios = paidPilotMetrics({ qualified: 0, paid: 0, eligible: 0, spend: 50 }, today);
  assert.deepEqual(undefinedRatios.map(metric => metric.status), ['zero-denominator', 'zero-denominator', 'zero-denominator']);
  assert.deepEqual(undefinedRatios.map(metric => metric.value), ['Undefined', 'Undefined', 'Undefined']);
  assert.equal(undefinedRatios[1].denominator.value, 0);
  assert.match(undefinedRatios[1].detail, /\$50\.00 acquisition spend ÷ 0 first-month paying subscribers/);
  assert.ok(undefinedRatios.every(metric => metric.actual === null));
});

test('amount, count, channel and calendar validation permit partial records', () => {
  const cases = [
    [{}, null],
    [{ spend: 999_999_999.99, price: 2.29 }, null],
    [{ channel: 'Other', observedOn: today, renewed: 1 }, null],
    [{ observedOn: '2024-02-29' }, null],
    [{ spend: 8.001 }, /whole cents/],
    [{ price: 0.301 }, /whole cents/],
    [{ spend: -1 }, /check acquisition spend/i],
    [{ eligible: 0.5 }, /check paid subscribers due/i],
    [{ paid: 1_000_000_001 }, /check first-month paying subscribers/i],
    [{ paid: Infinity }, /check first-month paying subscribers/i],
    [{ channel: 'private attendee name' }, /listed acquisition channels/],
    [{ observedOn: '2026-02-29' }, /valid observation date/],
    [{ observedOn: '2026-12-04' }, /today or earlier/],
    [{ observedOn: '0000-01-01' }, /valid observation date/],
    [{ observedOn: '2026-12-3' }, /valid observation date/],
  ];
  for (const [cohort, expected] of cases) {
    const problem = paidPilotProblem(cohort, today);
    if (expected === null) assert.equal(problem, null);
    else assert.match(problem, expected);
  }
  assert.equal(paidPilotToday(new Date(2026, 11, 3, 23, 59)), today);
});

test('the funnel validates every pair of known counts even with intervening blanks', () => {
  const funnel = ['qualified', 'paid', 'eligible', 'renewed'];
  for (const [index, earlier] of funnel.entries()) {
    for (const later of funnel.slice(index + 1)) {
      const invalid = { [earlier]: 1, [later]: 2 };
      const valid = { [earlier]: 2, [later]: 1 };
      assert.ok(paidPilotProblem(invalid, today), `${earlier} < ${later}`);
      assert.equal(paidPilotProblem(valid, today), null, `${earlier} > ${later}`);
      assert.ok(paidPilotMetrics(invalid, today).every(metric => metric.status === 'invalid' && metric.actual === null));
    }
  }
});

test('the versioned decoder round-trips aggregate values and rejects malformed or extra data', () => {
  assert.deepEqual(parsePaidPilotResults(null, today), blankPaidPilotResults());
  const encoded = serializePaidPilotResults(outcomes, today);
  assert.deepEqual(JSON.parse(encoded), { version: 1, cohorts: outcomes });
  assert.deepEqual(parsePaidPilotResults(encoded, today), outcomes);
  assert.deepEqual(parsePaidPilotResults(serializePaidPilotResults({ A: { qualified: undefined }, B: { spend: 0 } }, today), today), { A: {}, B: { spend: 0 } });

  const corrupt = [
    '{', 'null', '{}',
    '{"version":2,"cohorts":{"A":{},"B":{}}}',
    '{"version":1,"cohorts":{"A":{},"B":{}},"extra":true}',
    '{"version":1,"cohorts":{"A":{}}}',
    '{"version":1,"cohorts":{"A":{},"B":{},"C":{}}}',
    '{"version":1,"cohorts":{"A":{"__proto__":{}},"B":{}}}',
    ...[null, [], { name: 'Participant' }, { paid: '2' }, { spend: null }, { price: false }, { channel: [] }, { observedOn: 20261203 },
      { observedOn: '2026-12-04' }, { conversionTarget: 10 }, { eligible: 2, qualified: 1 }]
      .map(A => JSON.stringify({ version: 1, cohorts: { A, B: {} } })),
  ];
  for (const raw of corrupt) assert.throws(() => parsePaidPilotResults(raw, today), Error, raw);
  assert.throws(() => serializePaidPilotResults({ A: { email: 'private' }, B: {} }, today), /aggregate cohort fields/);
});

test('results and the blank worksheet share cohort labels, methods and the payment reference', () => {
  assert.equal(paidPilotResultFilename, 'flow-paid-pilot-comparison.txt');
  assert.equal(paidPilotWorksheetFilename, 'flow-paid-pilot-worksheet.txt');
  const results = formatPaidPilotResults(outcomes, today);
  const worksheet = formatPaidPilotWorksheet();
  for (const output of [results, worksheet]) {
    for (const text of ['Cohort A', 'Cohort B', 'Acquisition channel', 'Observed through (YYYY-MM-DD)', ...paidPilotMethods, paidPilotPaymentNote, paidPilotPaymentSource.title, paidPilotPaymentSource.url]) {
      assert.ok(output.includes(text));
    }
    for (const { label } of paidPilotFields) assert.equal(output.split(label).length - 1, 2);
  }
  assert.match(results, /Cohort A\nAcquisition channel · Education event\nObserved through \(YYYY-MM-DD\) · 2026-11-30/);
  assert.match(results, /Paid conversion · 20% · 8 first-month paying subscribers ÷ 40 qualified offers/);
  assert.match(results, /Month-two renewal · 50% · 1 successful second-month payment ÷ 2 subscribers due for renewal/);
  assert.match(worksheet, /Qualified people offered this price · ________/);
  assert.match(worksheet, /Month-two renewal · ________/);
  assert.doesNotMatch(worksheet, /Education event|2026-11-30|20%|\$12\.50/);
  assert.throws(() => formatPaidPilotResults({ A: { paid: 2, qualified: 1 }, B: {} }, today), /cannot exceed/);
});
