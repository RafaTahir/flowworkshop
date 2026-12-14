import test from 'node:test';
import assert from 'node:assert/strict';
import { paidPilotValue, paidValueTitle, paidValueNote, paidValueRows } from '../src/features/pilot/paidPilotValue.ts';
import { paidPilotReportPdf } from '../src/features/pilot/paidPilotReportPdf.ts';
import { formatPaidPilotResults } from '../src/features/pilot/paidPilotResults.ts';
import { paidPilotPaymentSource, paidPilotRoute } from '../src/features/pilot/paidPilotGuide.ts';

const results = {
  A: { price: 5, qualified: 40, paid: 8, spend: 100, eligible: 5, renewed: 4 },
  B: { price: 8, qualified: 30, paid: 6, spend: 35, eligible: 3, renewed: 2 },
};

test('the price estimate counts payments to date, subtracts acquisition spend once and never imputes renewals', () => {
  assert.deepEqual(paidPilotValue(results.A), { first: 40, second: 20, afterSpend: -40 });
  assert.deepEqual(paidPilotValue(results.B), { first: 48, second: 16, afterSpend: 29 });
  assert.deepEqual(paidPilotValue({ ...results.A, renewed: undefined }), { first: 40, second: 'Unknown', afterSpend: 'Unknown' });
  assert.deepEqual(paidPilotValue({ ...results.A, renewed: 0 }), { first: 40, second: 0, afterSpend: -60 });
  assert.equal(paidPilotValue({ ...results.B, price: 0 }).first, 'Check inputs');
  assert.equal(paidPilotValue({ paid: 2, renewed: 3, price: 8 }).afterSpend, 'Check inputs');
});

test('plain text carries the visible values and caveats and leaves unpriced records alone', () => {
  const text = formatPaidPilotResults(results);
  const missing = formatPaidPilotResults({ A: { paid: 2 }, B: {} });
  assert.ok(text.includes(paidValueTitle) && text.includes(paidValueNote));
  assert.ok(!missing.includes(paidValueTitle));
  for (const [label, a, b] of paidValueRows(results)) assert.ok(text.includes(label + ' · A ' + a + ' · B ' + b));
  assert.ok(text.includes('A -$40.00 · B $29.00'));
});

test('PDF keeps the summary and inputs on separate pages for priced, unpriced and partial cohorts', () => {
  for (const pair of [results, { A: { paid: 4, qualified: 20 }, B: {} }, { A: { price: 5 }, B: { paid: 1 } },
    { A: { price: 9.11, qualified: 1e9, paid: 1e8, spend: 1e9, eligible: 1e7, renewed: 1e6 },
      B: { price: 9.25, qualified: 1e9, paid: 1e9, spend: 1e9, eligible: 1e9, renewed: 1e9 } }]) {
    const pdf = Buffer.from(paidPilotReportPdf(pair, 'queens')).toString('latin1');
    const pages = [...pdf.matchAll(/(\d+) 0 obj\s*<<\s*\/Type \/Page\b([\s\S]+?)endobj/g)];
    assert.equal(pages.length, 2);
    assert.ok(pages[1][2].includes(paidPilotPaymentSource.url));
    assert.ok(pages[1][2].includes('https://flowworkshop.vercel.app' + paidPilotRoute('queens').path));
  }
  assert.throws(() => paidPilotReportPdf({ A: { ...results.A, email: 'private' }, B: {} }), /aggregate cohort/);
});
