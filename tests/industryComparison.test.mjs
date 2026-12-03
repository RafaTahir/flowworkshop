import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { build } from 'esbuild';
import { comparisonStartHref, comparisonStartingSector } from '../src/features/comparison/comparisonRoute.ts';

const bundle = await build({ stdin: { contents: "export * from './src/features/comparison/comparison'; export * from './src/features/nyc';", resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'cjs', write: false });
const mod = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
const { comparisonPair, comparisonHref, comparisonContent, comparisonDownload, boroughValue, totalValue, measures, NYC_SECTOR_CODES, NYC_BOROUGHS } = mod.exports;

test('sector handoffs reserve the first industry until a second industry is chosen', () => {
  for (const code of NYC_SECTOR_CODES) {
    const route = comparisonStartHref(code);
    assert.equal(route, '#/nyc/compare?left=' + code + '&choose=right');
    assert.equal(comparisonStartingSector(route), code);
  }

  for (const route of ['#/nyc/compare', '#/nyc/compare?left=23', '#/nyc/compare?left=bad&choose=right',
    '#/nyc/compare?left=23&choose=left', '#/nyc/compare?choose=right', '#/nyc/compare?left=23&choose=right&right=31-33']) {
    assert.equal(comparisonStartingSector(route), null);
  }
  assert.deepEqual(comparisonPair('#/nyc/compare?left=23'), { left: '23', right: '44-45', measure: 'establishments' });
  assert.deepEqual(comparisonPair('#/nyc/compare?left=23&choose=right&right=31-33&measure=jobs'),
    { left: '23', right: '31-33', measure: 'jobs' });
});

test('comparison links round-trip, reject duplicate or unsupported sectors and select the requested measure', () => {
  assert.deepEqual(comparisonPair('#/nyc/compare'), { left:'52', right:'44-45', measure:'establishments' });
  for (const left of NYC_SECTOR_CODES) for (const right of NYC_SECTOR_CODES) {
    if (left === right) continue;
    for (const measure of Object.keys(measures)) {
      const pair = { left, right, measure };
      assert.deepEqual(comparisonPair(comparisonHref(pair)), pair);
    }
  }
  assert.deepEqual(comparisonPair('#/nyc/compare?left=44-45&right=44-45&measure=fake'), { left:'44-45', right:'52', measure:'establishments' });
  assert.deepEqual(comparisonPair('#/nyc/compare?left=bad&right=92&measure=jobs'), { left:'52', right:'92', measure:'jobs' });
});

test('all 20 sectors use the same five county rows and withhold an incomplete citywide total for each measure', () => {
  const prompts = new Set();
  let absent = 0, withheld = 0, complete = 0;
  for (const left of NYC_SECTOR_CODES) {
    const side = comparisonContent({ left, right: left === '52' ? '44-45' : '52', measure:'jobs' }).left;
    assert.deepEqual(side.brief.rows.map(row => row.borough.fips), NYC_BOROUGHS.map(borough => borough.fips));
    assert.match(side.question, /\?$/);
    prompts.add(side.question);
    assert.equal(side.brief.cohort, left === '92' ? 'Federal, state and local government' : 'Private employers');
    for (const metric of Object.keys(measures)) {
      const known = side.brief.rows.filter(row => row[metric] !== null);
      if (known.length !== 5) {
        assert.equal(totalValue(side.brief, metric), 'Unavailable · ' + known.length + '/5 boroughs reported');
      } else {
        assert.equal(side.brief.totals[metric], known.reduce((total,row) => total + row[metric], 0));
        assert.doesNotMatch(totalValue(side.brief, metric), /Unavailable/);
        complete++;
      }
      for (const row of side.brief.rows) {
        const shown = boroughValue(row, metric);
        if (row.status === 'no row') { assert.equal(shown,'No row'); absent++; }
        else if (row[metric] === null) { assert.equal(shown,'Withheld'); withheld++; }
        else assert.ok(/\d/.test(shown));
      }
    }
  }
  assert.equal(prompts.size, 20);
  assert.ok(absent > 0 && withheld > 0 && complete > 0);
});

test('download reproduces the selected measure, ownership, interviews, direct action links and source rows', () => {
  for (const measure of Object.keys(measures)) {
    const data = comparisonContent({ left:'21', right:'92', measure });
    const text = comparisonDownload(data, 'http://127.0.0.1:5173/path/?credential=omit#/client?access_token=omit');
    assert.ok(text.includes(measures[measure].unit));
    assert.ok(text.includes(measures[measure].period));
    assert.match(text, /2026-12-03/);
    assert.match(text, /Federal, state and local government/);
    assert.match(text, /Quarterly Census of Employment and Wages/);
    for (const side of [data.left, data.right]) {
      assert.ok(text.includes(side.question) && text.includes(side.plan) && text.includes(side.evidence));
      for (const row of side.brief.rows) assert.ok(text.includes(row.url) && text.includes(boroughValue(row, measure)));
    }
    assert.match(text, /http:\/\/127\.0\.0\.1:5173\/path\/#\/nyc\/compare/);
    assert.doesNotMatch(text, /access_token|credential=|taxable sales|market share/i);
  }
});
