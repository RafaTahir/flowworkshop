import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { dividendPurification } from '../src/features/entry/dividendPurification.ts';
import { exampleLimit } from '../src/features/entry/historicalPayments.ts';
import { historicalPaymentsPdf } from '../src/features/entry/historicalPaymentsPdf.ts';

const sources = dividendPurification.examples.flatMap(example => example.sources.map(source => source.url));
for (const [shares, hlalGross, hlalEstimate, spusGross, spusEstimate] of [
  [10, '$0.96', '$0.048 $0.05', '$0.78', '$0.012948 $0.01'],
  [100, '$9.60', '$0.48 $0.48', '$7.80', '$0.12948 $0.13'],
  [500, '$48.00', '$2.40 $2.40', '$39.00', '$0.6474 $0.65'],
]) {
  test(shares + ' shares · both calculations, final rounding and six source links fit on one page', () => {
    // Capture printed cells before jsPDF encodes the embedded font.
    const text = [];
    jsPDF.API.events.push(['preProcessText', event => text.push(event.text)]);
    let pdf;
    try { pdf = Buffer.from(historicalPaymentsPdf(shares)).toString('latin1'); }
    finally { jsPDF.API.events.pop(); }
    const copy = text.flat(Infinity).join(' ').replace(/\s+/g, ' ');
    for (const term of [
      exampleLimit, shares + ' shares × $0.096 per share ' + hlalGross, shares + ' shares × $0.0048 = ' + hlalEstimate,
      shares + ' shares × 3 payments × $0.0260 ' + spusGross, spusGross + ' × 1.66% = ' + spusEstimate,
      ...dividendPurification.examples.flatMap(example => [example.title, example.period, example.responsibility]),
    ]) assert.ok(copy.includes(term), term);
    assert.ok(pdf.startsWith('%PDF-'));
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1);
    assert.ok(pdf.includes('/Title (' + dividendPurification.heading + ')'));
    assert.ok(pdf.includes('/Subject (' + shares + ' shares · U.S. dollars)'));
    const urls = [...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]);
    assert.equal(urls.length, 6);
    assert.deepEqual(urls, sources);
  });
}

test('the default PDF shows 100 shares and rejects unsupported share counts', () => {
  assert.ok(Buffer.from(historicalPaymentsPdf()).includes('/Subject (100 shares'));
  assert.throws(() => historicalPaymentsPdf(0), /Choose a sample share count/);
});
