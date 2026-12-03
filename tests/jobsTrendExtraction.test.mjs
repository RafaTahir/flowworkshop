import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { extractNYCQcewTrends, extractQcewCountyJobs, jobsTrendSlices } from '../scripts/extract-nyc-qcew-trends.mjs';
import {
  jobsTrendMonth, jobsTrendQuarter, jobsTrendReleaseDate, jobsTrendSnapshot, jobsTrendYears,
} from '../src/features/nyc/jobsTrendSnapshot.ts';
import { NYC_SECTOR_CODES } from '../src/features/nyc/sectorNames.ts';

const countyFips = ['36005', '36047', '36061', '36081', '36085'];
const area = { year: 2025, fips: '36005' };
const sliceHeader = 'area_fips,own_code,industry_code,agglvl_code,size_code,year,qtr,disclosure_code,qtrly_estabs,month1_emplvl,month2_emplvl,month3_emplvl,total_qtrly_wages,taxable_qtrly_wages,qtrly_contributions,avg_wkly_wage,lq_disclosure_code,lq_qtrly_estabs,lq_month1_emplvl,lq_month2_emplvl,lq_month3_emplvl,lq_total_qtrly_wages,lq_taxable_qtrly_wages,lq_qtrly_contributions,lq_avg_wkly_wage,oty_disclosure_code,oty_qtrly_estabs_chg,oty_qtrly_estabs_pct_chg,oty_month1_emplvl_chg,oty_month1_emplvl_pct_chg,oty_month2_emplvl_chg,oty_month2_emplvl_pct_chg,oty_month3_emplvl_chg,oty_month3_emplvl_pct_chg,oty_total_qtrly_wages_chg,oty_total_qtrly_wages_pct_chg,oty_taxable_qtrly_wages_chg,oty_taxable_qtrly_wages_pct_chg,oty_qtrly_contributions_chg,oty_qtrly_contributions_pct_chg,oty_avg_wkly_wage_chg,oty_avg_wkly_wage_pct_chg';

function row({ fips = area.fips, year = area.year, quarter = 2, owner = 5, code = '52', level = 74, size = 0, flag = '', jobs = 4 } = {}) {
  return [fips, owner, code, level, size, year, quarter, flag].map(value => `"${value}"`)
    .concat([2, 91, 92, jobs], Array(30).fill(0)).join(',');
}

function countyTotal(slice = area) {
  return row({ ...slice, owner: 0, code: '10', level: 70, jobs: 1_000 });
}

function fixture(...rows) {
  return [sliceHeader, countyTotal(), ...rows, ''].join('\r\n');
}

test('all twenty sectors have exactly two June levels or disclosure states in each borough', () => {
  assert.deepEqual(jobsTrendYears, [2025, 2026]);
  assert.equal(jobsTrendMonth, 'June');
  assert.equal(jobsTrendQuarter, 2);
  assert.equal(jobsTrendReleaseDate, '2026-12-02');
  assert.deepEqual(Object.keys(jobsTrendSnapshot).sort(), [...NYC_SECTOR_CODES].sort());
  const cells = NYC_SECTOR_CODES.flatMap(code => {
    const sector = jobsTrendSnapshot[code];
    assert.deepEqual(Object.keys(sector), countyFips);
    return countyFips.map(fips => {
      const pair = sector[fips];
      assert.equal(pair.length, 2);
      return [code, fips, ...pair];
    });
  });
  // Independent Python csv.DictReader extraction across all ten official BLS area files.
  const projection = cells.map(cell => cell.join('|')).sort().join('\n');
  assert.equal(createHash('sha256').update(projection).digest('hex'), 'c0b0783e5558bbce79aebc28381f3665ddded43fbc597990b6f69a7f27c49d50');
  assert.equal(cells.length, 100);
  assert.equal(cells.filter(([, , prior, current]) => typeof prior === 'number' && typeof current === 'number').length, 86);
});

test('real finance levels, withheld agriculture, absent mining and government coverage stay distinct', () => {
  const financial = jobsTrendSnapshot['52'];
  assert.deepEqual(Object.values(financial), [[2_734, 2_871], [13_036, 13_124], [334_321, 347_464], [12_052, 11_875], [2_486, 2_182]]);
  assert.equal(Object.values(financial).reduce((sum, [before]) => sum + before, 0), 364_629);
  assert.equal(Object.values(financial).reduce((sum, [, after]) => sum + after, 0), 377_516);
  assert.deepEqual(jobsTrendSnapshot['11']['36005'], ['withheld', 'withheld']);
  assert.deepEqual(jobsTrendSnapshot['21']['36085'], ['absent', 'absent']);
  for (const [fips, levels] of Object.entries(jobsTrendSnapshot['92'])) {
    assert.deepEqual(levels, fips === '36061' ? [88_765, 90_805] : ['withheld', 'withheld']);
  }
});

test('selection uses all-size sector rows, private ownership and June, preserving zero and placeholders', () => {
  const data = fixture(
    row({ jobs: 0 }), row({ owner: 0, jobs: 900 }), row({ owner: 3, jobs: 700 }), row({ jobs: 800, size: 1 }),
    row({ level: 75, code: '521', jobs: 500 }), row({ code: '31-33', jobs: 40 }), row({ code: '31', jobs: 100 }),
    row({ code: '23', flag: 'N', jobs: 0 }), row({ code: '21', flag: '-', jobs: 0 }),
  );
  const observed = extractQcewCountyJobs('\uFEFF' + data, area);
  assert.equal(observed['52'], 0);
  assert.equal(observed['31-33'], 40);
  assert.equal(observed['23'], 'withheld');
  assert.equal(observed['21'], 'absent');
  assert.equal(observed['11'], 'absent');
  assert.equal(observed['92'], 'absent');
});

test('Public Administration counts federal, state and local jobs only when all three are published', () => {
  const government = (owner, jobs, flag = '') => row({ code: '92', owner, jobs, flag });
  const levels = (...rows) => extractQcewCountyJobs(fixture(...rows), area)['92'];
  assert.equal(levels(government(0, 200), government(5, 300)), 'absent');
  assert.equal(levels(government(1, 7), government(2, 0), government(3, 19), government(0, 100)), 26);
  assert.equal(levels(government(1, 7), government(3, 19)), 'incomplete');
  assert.equal(levels(government(1, 7), government(2, 0, '-'), government(3, 19)), 'incomplete');
  assert.equal(levels(government(1, 7), government(2, 0, 'N')), 'withheld');
});

test('extraction rejects malformed files instead of returning partial results', () => {
  const failingCases = [
    [fixture().replace('month3_emplvl,', 'month4_emplvl,'), /unexpected QCEW header/],
    [fixture(row()).replace('"52"', '52"'), /malformed CSV field/],
    [fixture(row().slice(0, -2)), /unexpected number of CSV fields/],
    [fixture(row(), row({ jobs: 3 })), /duplicate QCEW row/],
    [fixture(row({ fips: '36047' })), /mismatched area or period/],
    [fixture(row({ year: 2026 })), /mismatched area or period/],
    [fixture(row({ quarter: 1 })), /mismatched area or period/],
    [fixture(row({ level: '07X' })), /malformed classification fields/],
    [fixture(row({ flag: 'X' })), /invalid employment disclosure code/],
    [fixture(row({ jobs: '' })), /invalid June employment level/],
    [fixture(row({ jobs: 5.3 })), /invalid June employment level/],
    [fixture(row({ jobs: -1 })), /invalid June employment level/],
    [fixture(row({ jobs: '9007199254740992' })), /invalid June employment level/],
    [fixture(row({ flag: '-', jobs: 1 })), /nonempty June level in an absent cell/],
    [[sliceHeader, row(), ''].join('\n'), /missing published county totals row/],
  ];
  for (const [source, expected] of failingCases) {
    assert.throws(() => extractQcewCountyJobs(source, area), expected);
  }
});

test('the extraction loads exactly ten fixed BLS slices and rejects a missing input', async () => {
  const expected = [2025, 2026].flatMap(year => countyFips.map(fips => `https://data.bls.gov/cew/data/api/${year}/2/area/${fips}.csv`));
  assert.deepEqual(jobsTrendSlices.map(slice => slice.url), expected);
  const seen = [];
  await assert.rejects(extractNYCQcewTrends(slice => {
    seen.push(slice.url);
    if (slice.filename === '2026-q2-36085.csv') throw new Error('input missing');
    return [sliceHeader, countyTotal(slice), ''].join('\n');
  }), /input missing/);
  assert.deepEqual(seen, expected);
});

const reproductionDirectory = process.env.FLOW_QCEW_TREND_CSV_DIR;
test('optionally reproduce the snapshot from all ten official county downloads', { skip: !reproductionDirectory }, async () => {
  const extracted = await extractNYCQcewTrends(({ filename }) => readFile(join(reproductionDirectory, filename), 'utf8'));
  assert.deepEqual(extracted, jobsTrendSnapshot);
});
