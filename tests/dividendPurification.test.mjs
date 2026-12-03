import assert from 'node:assert/strict';
import test from 'node:test';
import { dividendPurification, formatDividendPurification } from '../src/features/entry/dividendPurification.ts';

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
