import assert from 'node:assert/strict';
import test from 'node:test';
import { dividendPurification, formatDividendPurification } from '../src/features/entry/dividendPurification.ts';
import { exampleShares, paymentFiles, spokenExampleShares } from '../src/features/entry/historicalPayments.ts';
import { investingDocument } from '../src/features/entry/investingCostReport.ts';

test('one spoken count changes only the historical examples and their two matching files', () => {
  for (const [answer, expected] of [['use ten shares',10],['100',100],['Five hundred shares.',500],['a hundred',100]]) {
    assert.equal(spokenExampleShares(answer), expected);
  }
  for (const value of ['skip','10 or 500','250','-10','not ten','one share','10.5 shares','ten thousand']) {
    assert.equal(spokenExampleShares(value), null);
  }
  const names = new Set();
  for (const count of exampleShares) {
    const text = investingDocument(undefined, 25000, count).lines;
    assert.ok(text.includes(formatDividendPurification(count)));
    assert.ok(text.includes('for ' + count + ' shares entitled to all three'));
    assert.ok(text.includes('Annual fees at $25,000'));
    for (const file of paymentFiles(count)) {
      assert.ok(file.download.includes('-' + count + '-shares.'));
      assert.equal(file.url, '/nyc/investing/examples/' + file.download);
      names.add(file.download);
    }
  }
  assert.equal(names.size, 6);
});

test('the 100-share examples distinguish a per-share amount from a percent of dividends', () => {
  const [hlal, spus] = dividendPurification.examples;
  assert.deepEqual(dividendPurification.examples.map(({ fund }) => fund), ['HLAL', 'SPUS']);
  assert.match(dividendPurification.description, /historical examples.*U\.S\. dollars/);
  assert.equal(hlal.period, 'Q3 2026 · Paid September 25, 2026');
  assert.match(hlal.calculation, /\$0\.096 per share gives a \$9\.60 gross dividend for 100 shares/);
  assert.match(hlal.calculation, /\$0\.0048 per share comes to \$0\.48/);
  assert.equal(spus.period, 'Q2 2026 · Paid April 27, May 28 and June 26, 2026');
  assert.match(spus.calculation, /Three payments of \$0\.0260 per share give a \$7\.80 gross dividend for 100 shares entitled to all three/);
  assert.match(spus.calculation, /1\.66% quarterly factor to the dividend gives an estimated \$0\.13/);
  assert.match(hlal.responsibility, /Yasaar calculates.*shareholder handles any donation/);
  assert.match(spus.responsibility, /SP Funds publishes.*shareholder handles any donation/);
});

test('the text section carries the dated examples and their primary sources', () => {
  const text = formatDividendPurification();
  assert.ok(text.startsWith(dividendPurification.heading + '\n' + dividendPurification.description));
  for (const { title, period, calculation, responsibility, sources } of dividendPurification.examples) {
    assert.ok(text.includes([title, period, calculation, responsibility].join('\n')));
    for (const source of sources) assert.ok(text.includes(`${source.title} — ${source.url}`));
  }
  assert.match(text, /HLAL_PurificationQ3-2026\.csv/);
  assert.match(text, /https:\/\/www\.sp-funds\.com\/spus\/#distribution/);
});
