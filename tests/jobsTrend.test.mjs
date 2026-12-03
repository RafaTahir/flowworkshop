import assert from 'node:assert/strict';
import test from 'node:test';
import { getJobsTrend, jobsTrendReading } from '../src/features/nyc/jobsTrend.ts';
import { NYC_SECTOR_CODES } from '../src/features/nyc/sectorNames.ts';

test('complete county pairs permit citywide changes for eleven industries', () => {
  const complete = [];
  let comparable = 0;
  for (const sector of NYC_SECTOR_CODES) {
    const trend = getJobsTrend(sector);
    assert.equal(trend.rows.length, 5);
    const matched = trend.rows.filter(row => typeof row.prior === 'number' && typeof row.current === 'number').length;
    comparable += matched;
    const reading = jobsTrendReading(trend);
    for (const period of ['prior', 'current']) {
      const values = trend.rows.map(row => row[period]);
      const expected = values.every(value => typeof value === 'number') ? values.reduce((a, b) => a + b, 0) : null;
      assert.equal(trend.totals[period], expected);
    }
    if (matched === 5) complete.push(sector);
    else {
      assert.ok(reading.summary.startsWith(matched + ' of 5'));
      assert.equal(reading.totals.change, 'Unavailable');
    }
  }
  assert.equal(comparable, 86);
  assert.deepEqual(complete, ['23', '44-45', '48-49', '52', '53', '56', '61', '62', '71', '72', '81']);
});

test('city comparisons show net positions and percentage change, and preserve borough disclosure flags', () => {
  const read = sector => jobsTrendReading(getJobsTrend(sector));
  assert.deepEqual(read('52').totals, { prior: '364,629', current: '377,516', change: '+12,887 (+3.5%)' });
  assert.deepEqual(read('23').totals, { prior: '135,367', current: '132,354', change: '−3,013 (−2.2%)' });
  assert.deepEqual(read('72').totals, { prior: '365,150', current: '372,378', change: '+7,228 (+2%)' });
  const government = read('92');
  assert.match(government.scope, /^Federal, state and local government jobs/);
  assert.equal(government.rows.find(row => row.borough === 'Manhattan').change, '+2,040 (+2.3%)');
  assert.equal(government.totals.change, 'Unavailable');
  assert.equal(read('11').rows[0].prior, 'Withheld');
  assert.equal(read('21').rows.at(-1).current, 'No published row');
});

test('zero, small changes and one missing year remain distinguishable', () => {
  const base = getJobsTrend('52');
  const withTotals = (prior, current) => jobsTrendReading({ ...base, totals: { prior, current } }).totals;
  assert.equal(withTotals(0, 3).change, '+3 (zero starting level)');
  assert.equal(withTotals(100, 100).change, '0 (0%)');
  assert.equal(withTotals(10000, 9999).change, '−1 (decrease under 0.1%)');
  assert.deepEqual(withTotals(null, 100), { prior: 'Incomplete', current: '100', change: 'Unavailable' });
});
