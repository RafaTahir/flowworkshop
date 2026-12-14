import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { nycResearchPages, renderNycResearchPage } from '../scripts/nyc-research-pages.ts';
import { dividendAreas, dividendCity, dividendFile, dividendNotes, dividendShare, dividendSources, dividendSummary } from '../src/features/nyc/dividendReturns.ts';
import { investingResearchText } from '../src/features/entry/investingResearchData.ts';

test('the five county totals use the number of returns, with no averaging across boroughs', () => {
  // 23incyallnoagi.csv, STATEFIPS=36, agi_stub=0, N1 and N00600. Cross-checked against columns C and AB.
  assert.deepEqual(dividendAreas.map(row => [row.fips, row.sourceRow, row.returns, row.dividends, dividendShare(row)]), [
    ['36005', 37, 660180, 37580, '5.7%'],
    ['36047', 247, 1259170, 234210, '18.6%'],
    ['36061', 317, 862060, 346220, '40.2%'],
    ['36081', 417, 1193520, 188780, '15.8%'],
    ['36085', 437, 236770, 48660, '20.6%'],
  ]);
  assert.equal(dividendCity.returns, 4211700);
  assert.equal(dividendCity.dividends, 855450);
  assert.equal(dividendShare(dividendCity), '20.3%');
  assert.match(dividendSummary('queens'), /In Queens, 188,780 of 1,193,520 returns \(15\.8%\)/);
});

test('the static guide and research export show the data scope, original IRS workbook and methods', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const html = renderNycResearchPage(template, nycResearchPages.find(page => page.path === '/nyc/investing'));
  const section = html.split('<details class="flow-dividends">')[1].split('</details>')[0];
  const report = investingResearchText();
  for (const value of [dividendSummary(), ...Object.values(dividendNotes), ...dividendSources.map(source => source.url)]) {
    assert.ok(section.includes(value), value);
    assert.ok(report.includes(value), value);
  }
  assert.ok(section.includes(dividendFile().url));
  for (const row of dividendAreas) {
    assert.ok(section.includes(row.dividends.toLocaleString('en-US') + ' of ' + row.returns.toLocaleString('en-US')));
    assert.ok(report.includes(dividendSummary(row.id)));
  }
});
