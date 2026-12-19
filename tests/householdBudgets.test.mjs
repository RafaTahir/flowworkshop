import test from 'node:test';
import assert from 'node:assert/strict';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityHubMarkup, cityHubDownload } from '../scripts/city-hub-html.ts';
import { householdBudgets, budgetAmount, budgetShare, budgetShareLabel } from '../src/features/cities/marketSignals/householdBudgets.ts';
import { cityReportPath, householdSection } from '../src/features/cities/cityReportSections.ts';
import { spokenGuideSection } from '../src/features/cities/cityGuideSections.ts';
import { spokenDestination } from '../src/features/commerce/spokenDestination.ts';
import { buildCityReportPdf } from '../src/features/cities/cityReportPdf.ts';

test('each budget keeps the published scope, denomination, denominator and source in both static formats', () => {
  assert.deepEqual(Object.keys(householdBudgets).sort(), releasedCities.map(c => c.id).sort());
  for (const { id } of releasedCities) {
    const data = householdBudgets[id];
    const text = cityHubDownload(id);
    const html = cityHubMarkup(id);
    assert.equal(new URL(data.source.url).protocol, 'https:');
    assert.match(data.currency, /^[A-Z]{3}$/);
    assert.ok(data.total > 0 && Number.isFinite(data.total));
    assert.ok(data.items.length >= 2);
    assert.equal(new Set(data.items.map(row => row.label)).size, data.items.length);
    assert.ok(data.items.reduce((sum, row) => sum + budgetShare(data, row.value), 0) <= 1.000001);
    for (const value of [data.source.url, data.source.title, data.scope, data.period, data.note, budgetAmount(data)]) {
      assert.ok(text.includes(value), id + ' ' + value);
      assert.ok(html.includes(value.replaceAll('&', '&amp;')), id + ' ' + value);
    }
    for (const { label, value } of data.items) {
      assert.ok(value > 0 && Number.isFinite(value), id);
      for (const part of [label, budgetShareLabel(data, value)]) assert.ok(text.includes(part) && html.includes(part), id);
    }
  }
  assert.equal(budgetShareLabel(householdBudgets.manila, 27.3), '27.3%');
  assert.equal(budgetShareLabel(householdBudgets['new-york'], 4679), '5.1%');
  assert.equal(budgetAmount(householdBudgets.london), '695.90');
  assert.match(householdBudgets.seoul.scope, /nationwide/);
  assert.match(householdBudgets.lagos.scope, /historical/);
  assert.equal(householdBudgets.nairobi.unit, 'adult equivalent');
});

test('budget bars use the full published denominator and the split rounds only after summing the selected lines', () => {
  for (const [id, data] of Object.entries(householdBudgets)) {
    const html = cityHubMarkup(id);
    const bars = [...html.matchAll(/class="mb-budget-track"[^>]*><span style="width:([\d.]+)%"/g)];
    const percentages = data.items.map(row => data.sharesOnly ? row.value : row.value / data.total * 100);
    assert.equal(bars.length, percentages.length, id);
    for (const [i, percent] of percentages.entries()) {
      assert.ok(Math.abs(Number(bars[i][1]) - percent) < 0.000001, id + ' ' + data.items[i].label);
    }
    const sum = percentages.reduce((a, b) => a + b, 0);
    const selected = Number(sum.toFixed(1));
    const panel = html.slice(html.indexOf('class="mb-budget-mix"'), html.indexOf('class="mb-budget-body"'));
    assert.ok(panel.includes('width:' + selected + '%'), id);
    assert.ok(panel.includes(selected.toFixed(1) + '%</strong> Listed categories'), id);
    if (selected === 100) assert.ok(!panel.includes('Other spending'), id);
    else assert.ok(panel.includes((100 - selected).toFixed(1) + '%</strong> Other spending'), id);
    const roundedRows = data.items.reduce((n, item) => n + parseFloat(budgetShareLabel(data, item.value)), 0);
    assert.equal(panel.includes('Individual shares are rounded.'), roundedRows.toFixed(1) !== selected.toFixed(1), id);
  }
});

test('confirmed speech distinguishes a household chart, general spending and an explicit request for a file', () => {
  for (const { id, name } of releasedCities) {
    const target = '/cities/' + id + '#' + householdSection.id;
    assert.equal(spokenDestination('Household budgets in ' + name)?.href, target, id);
    assert.equal(spokenDestination(name + ' household spending')?.href, target, id);
    assert.equal(spokenGuideSection('Please show me household spending', id), householdSection.id);
    assert.equal(spokenGuideSection('Spending', id), 'market-spending');
    assert.equal(spokenDestination('Excel for household budget in ' + name)?.href, cityReportPath(id, ['spending'], 'excel'), id);
  }
  for (const phrase of ['Household budgets', 'Household spending in Toronto and London', 'Do not open household budgets in Dubai']) {
    assert.equal(spokenDestination(phrase), null);
  }
});

test('a one-page spending PDF includes the local budget source while a demand-only PDF stays separate', async () => {
  for (const [id, data] of Object.entries(householdBudgets)) {
    const spending = Buffer.from(await buildCityReportPdf(id, ['spending'])).toString('latin1');
    assert.equal(spending.match(/\/Type\s*\/Page\b/g)?.length, 1, id);
    assert.ok(spending.includes('/URI (' + data.source.url + ')'), id);
  }
  const demand = Buffer.from(await buildCityReportPdf('new-york', ['demand'])).toString('latin1');
  assert.ok(!demand.includes(householdBudgets['new-york'].source.url));
});
