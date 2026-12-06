import assert from 'node:assert/strict';
import test from 'node:test';
import { paidPilotPaymentNote, paidPilotPaymentSource } from '../src/features/pilot/paidPilotGuide.ts';
import { formatPaidPilotTerms, paidPilotRehearsal, paidPilotSampleReceipt, paidPilotTerms } from '../src/features/pilot/paidPilotRenewal.ts';
import {
  blankPaidPilotResults, formatPaidPilotResults, formatPaidPilotWorksheet,
  paidPilotArms, paidPilotChannels, paidPilotFields, paidPilotMethods, paidPilotMetrics,
  paidPilotProblem, paidPilotReading, paidPilotResultFilename, paidPilotToday, paidPilotWorksheetFilename,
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

test('the reading keeps exact cohort counts, prices and cutoffs with the observed measures', () => {
  const reading = paidPilotReading(outcomes, today);
  assert.deepEqual(reading.lines, [
    'Cohort A recorded 8 first-month paying subscribers from 40 qualified offers. Cohort B recorded 3 first-month paying subscribers from 30 qualified offers.',
    'Cohort A recorded $12.50 in acquisition spend per first-month payer. Cohort B recorded $24.00 in acquisition spend per first-month payer.',
    'Cohort A recorded 4 successful second-month payments among 5 subscribers due for renewal. Cohort B recorded 1 successful second-month payment among 2 subscribers due for renewal.',
  ]);
  assert.deepEqual(reading.context, [
    'Recorded monthly prices and observation dates differ (A $5.00 through 2026-11-30 and B $5.75 through 2026-12-01).',
  ]);
  assert.equal(reading.next, null);
  const text = formatPaidPilotResults(outcomes, today);
  for (const sentence of [...reading.lines, ...reading.context]) assert.ok(text.includes(sentence));
  assert.doesNotMatch(text, /Next measure/);
});

test('the reading recommends the earliest missing operand that can help measure the pilot', () => {
  const blank = paidPilotReading(blankPaidPilotResults(), today);
  assert.deepEqual(blank, {
    lines: [], context: [],
    next: { arm: 'A', metric: 'conversion', field: 'qualified', label: 'Enter qualified offers for Cohort A' },
  });
  const offers = { A: { qualified: 10 }, B: outcomes.B };
  assert.equal(paidPilotReading(offers, today).next.field, 'paid');
  assert.match(paidPilotReading(offers, today).lines[0], /10 qualified offers\. First-month payers are unknown/);
  assert.match(formatPaidPilotResults(offers, today), /Next measure · Enter first-month paying subscribers for Cohort A/);
  assert.equal(paidPilotReading({ A: { qualified: 10, paid: 2 }, B: {} }, today).next.arm, 'B');
  assert.equal(paidPilotReading({ A: { qualified: 10, paid: 2 }, B: outcomes.B }, today).next.field, 'spend');
  const acquisition = { qualified: 10, paid: 2, spend: 24 };
  assert.equal(paidPilotReading({ A: acquisition, B: outcomes.B }, today).next.field, 'eligible');
  assert.equal(paidPilotReading({ A: { ...acquisition, eligible: 1 }, B: outcomes.B }, today).next.field, 'renewed');

  const zero = { qualified: 5, paid: 0, spend: 50, eligible: 0 };
  const withoutPayers = paidPilotReading({ A: zero, B: zero }, today);
  assert.equal(withoutPayers.next, null);
  assert.match(withoutPayers.lines[0], /0 first-month paying subscribers from 5 qualified offers/);
  assert.match(withoutPayers.lines[1], /\$50\.00 acquisition spend with 0 first-month payers/);
  assert.equal(paidPilotReading({ A: { ...acquisition, eligible: 0 }, B: outcomes.B }, today).next, null);
  assert.match(paidPilotReading({ A: { ...acquisition, eligible: 0 }, B: outcomes.B }, today).lines[2], /Cohort A recorded 0 subscribers due/);
  assert.equal(paidPilotReading({ A: { qualified: 0 }, B: { qualified: 0 } }, today).next, null);
  const invalid = paidPilotReading({ A: { paid: -5 }, B: {} }, today);
  assert.deepEqual(invalid.lines, []);
  assert.equal(invalid.next.arm, 'B');
  assert.match(invalid.context[0], /Check Cohort A/);
  assert.doesNotMatch(formatPaidPilotWorksheet(), /Reading so far|Next measure/);
});

test('exact counts survive rounding and signed zero has ordinary zero results', () => {
  const close = { A: { qualified: 10000, paid: 9999 }, B: { qualified: 10000, paid: 10000 } };
  assert.equal(paidPilotMetrics(close.A, today)[0].value, '100%');
  assert.match(paidPilotReading(close, today).lines[0], /9,999 first-month paying subscribers from 10,000 qualified offers/);
  const signed = { A: { qualified: 30, paid: -0, price: -0 }, B: { qualified: 12, paid: 4, spend: -0 } };
  const conversion = paidPilotMetrics(signed.A, today)[0];
  const acquisition = paidPilotMetrics(signed.B, today)[1];
  assert.equal(conversion.value, '0%');
  assert.equal(conversion.actual, 0);
  assert.equal(conversion.numerator.value, 0);
  assert.equal(acquisition.value, '$0.00');
  assert.equal(acquisition.actual, 0);
  assert.doesNotMatch(formatPaidPilotResults(signed, today), /-0|-\$0\.00/);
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
  assert.ok(worksheet.endsWith(formatPaidPilotTerms()));
  assert.ok(worksheet.indexOf('Calculation methods') < worksheet.indexOf(paidPilotTerms.title));
  for (const { label } of paidPilotFields) assert.equal(worksheet.split(label + ' · ________').length - 1, 2);
  for (const { title, url } of paidPilotTerms.sources) assert.ok(worksheet.includes(title + ' · ' + url));
  assert.throws(() => formatPaidPilotResults({ A: { paid: 2, qualified: 1 }, B: {} }, today), /cannot exceed/);
});

test('blank worksheets contain the fictional receipt and the expected cancellation outcome', () => {
  const { receipt, notice, task, stopped, stoppedNextCharge } = paidPilotRehearsal;
  assert.match(notice, /Fictional receipt in English.*No payment or pilot result/);
  assert.equal(receipt.paid.value, '$5.00 on June 1, 2027');
  assert.equal(receipt.next.value, '$5.00 on July 1, 2027');
  assert.equal(receipt.deadline.value, 'July 1, 2027');
  assert.equal(receipt.access.value, 'June 30, 2027');
  assert.equal(stoppedNextCharge, 'None scheduled in this sample');
  assert.match(stopped, /next charge is canceled.*through June 30, 2027/);
  const stoppedReceipt = paidPilotSampleReceipt(true);
  assert.deepEqual(stoppedReceipt.next, { label: 'Next charge', value: stoppedNextCharge });
  assert.deepEqual(stoppedReceipt.deadline, { label: 'Renewal', value: 'Stopped' });
  assert.deepEqual(stoppedReceipt.access, receipt.access);
  assert.deepEqual(paidPilotSampleReceipt(false).deadline, { label: 'Cancel before', value: 'July 1, 2027' });
  for (const borough of [undefined, 'queens']) {
    const worksheet = formatPaidPilotWorksheet(borough);
    for (const line of Object.values(receipt)) assert.ok(worksheet.includes(`${line.label} · ${line.value}`));
    for (const line of [notice, task, stopped]) assert.ok(worksheet.includes(line));
  }
  assert.doesNotMatch(formatPaidPilotResults(blankPaidPilotResults()), /Fictional receipt/);
});
