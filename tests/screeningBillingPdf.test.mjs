import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { screeningBillingPlans } from '../src/features/nyc/screeningBilling.ts';
import { screeningBillingPdf } from '../src/features/nyc/screeningBillingPdf.ts';

function readReport(price) {
  const text = [];
  jsPDF.API.events.push(['preProcessText', event => text.push(event.text)]);
  try {
    const bytes = screeningBillingPdf(price);
    assert.ok(bytes instanceof Uint8Array);
    const content = Buffer.from(bytes).toString('latin1');
    assert.ok(content.startsWith('%PDF-'));
    assert.equal((content.match(/\/Type\s*\/Page\b/g) ?? []).length, 1);
    const urls = [...content.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]);
    assert.deepEqual(urls, [
      ...screeningBillingPlans.map(({ source }) => source.url),
      'https://flowworkshop.vercel.app/cities/new-york#business-finance-costs',
    ]);
    return text.flat(Infinity).join(' ').replace(/\s+/g, ' ');
  } finally {
    jsPDF.API.events.pop();
  }
}

const dollars = cents => '$' + (cents / 100).toFixed(2);
const signed = cents => (cents < 0 ? '−' : cents > 0 ? '+' : '') + dollars(Math.abs(cents));

for (const [price, lower] of [[3, 2], [5, 2], [7, 3], [10, 4]]) {
  test('NYC screening at $' + price + ' a month compares both billing options on one linked page', () => {
    const text = readReport(price);
    const baseline = 1200 * price;
    const [chart, table] = text.split('How billing changes the comparison');
    // The chart draws each value before the label on the left.
    assert.ok(chart.includes(dollars(baseline) + ' Your test · $' + price + ' a month'));
    assert.ok(chart.includes(lower + ' of 5 annual quotes cost less than your $' + price * 12 + ' test total.'));
    for (const plan of screeningBillingPlans) {
      const month = Math.round(plan.monthly * 100);
      const year = Math.round(plan.annual * 100);
      assert.ok(chart.includes(dollars(year) + ' ' + plan.name), plan.name);
      const row = [plan.name, dollars(month), dollars(12 * month), signed(12 * month - baseline),
        dollars(year), signed(year - baseline)].join(' ');
      assert.ok(table.includes(row), row);
      assert.ok(table.includes(plan.source.title), plan.source.title);
    }
    for (const note of [
      'Penny Pro appears twice', 'Apple’s purchase list', 'Taxes and trials are excluded',
      'Dec 14, 2026', 'Dec 15, 2026', 'What would justify $' + price + ' a month?',
      'Published prices do not measure local demand',
    ]) assert.ok(table.includes(note), note);
  });
}

test('an unsupported or missing test price never produces a comparison', () => {
  for (const price of [undefined, '5', 0, 4.99, 6, NaN, Infinity]) {
    assert.throws(() => screeningBillingPdf(price), RangeError);
  }
});
