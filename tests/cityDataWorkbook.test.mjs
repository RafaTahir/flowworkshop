import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { atlasClimate, atlasClimateMonths } from '../src/features/cities/atlasClimate.ts';
import { atlasPopulationByCity, populationYears } from '../src/features/cities/atlasPopulation.ts';
import { atlasMeasures, atlasSources } from '../src/features/cities/cityAtlasModel.ts';
import { cityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { cityDataSections, cityReportSections } from '../src/features/cities/cityReportSections.ts';
import { cityMarketEvidence, marketTopics } from '../src/features/cities/evidence/index.ts';
import { marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { customerReach, reachSources } from '../src/features/cities/marketSignals/customerReach.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('customer reach separates country estimates, local responses and city footprints in all 24 markets', () => {
  for (const { id } of releasedCities) {
    const data = customerReach(id);
    const { sheets } = cityDataWorkbook(id, ['reach']);
    assert.deepEqual(sheets.map(sheet => sheet.name), ['Digital reach', 'Building footprint', 'Sources']);
    const [digital, footprint, sources] = sheets;
    assert.ok(digital.title.includes(data.country));
    assert.ok(digital.description.includes(data.test) && digital.description.includes(data.measure));
    assert.deepEqual(digital.rows.map(row => row.slice(0, 5)),
      data.digital.map(point => [point.label + '\n' + point.definition, point.urban ?? 'N/A', point.national, null, null]));
    assert.ok(footprint.title.includes(data.centre));
    assert.ok(footprint.description.includes(String(data.centreId)));
    assert.deepEqual(footprint.rows.map(([year, total, nonResidential, share]) => [year, total, nonResidential, share.result]),
      data.history.map(row => [row.year, row.total, row.nonResidential, row.nonResidential / row.total]));
    assert.deepEqual(sources.rows.map(row => row[1].hyperlink), reachSources.map(source => source.url));
  }
});

test('reach workbooks preserve missing survey estimates and validate counts separately from the published rates', async () => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(cityDataWorkbook('lagos', ['reach'])));
  const digital = workbook.getWorksheet('Digital reach');
  const footprint = workbook.getWorksheet('Building footprint');
  const missing = customerReach('lagos').digital.findIndex(row => row.urban === null);
  assert.ok(missing >= 0);
  assert.equal(digital.getCell('B' + (6 + missing)).value, 'N/A');
  assert.equal(digital.getCell('G' + (6 + missing)).value, 'N/A');
  for (const sheet of [digital, footprint]) {
    const bar = sheet.conditionalFormattings[0].rules[0];
    assert.deepEqual(bar.cfvo, [{ type: 'num', value: 0 }, { type: 'num', value: 1 }]);
    assert.deepEqual([bar.minLength, bar.maxLength], [0, 100]);
  }
  assert.equal(digital.getCell('D6').dataValidation.type, 'whole');
  assert.equal(digital.getCell('E6').value, null);
  assert.match(digital.getCell('F6').formula, /COUNTBLANK\(D6:E6\)/);
  assert.match(digital.getCell('F6').formula, /E6<=D6/);
  assert.match(digital.getCell('F6').formula, /E6\/D6/);
  assert.match(digital.getCell('G6').formula, /\(F6-B6\)\*100/);
  assert.equal(digital.getCell('F6').numFmt, '0.0%');
  assert.equal(footprint.getCell('A10').value, 2025);
  assert.match(footprint.getCell('D10').formula, /C10\/B10/);
  assert.equal(footprint.getCell('E10').fill.fgColor.argb, 'FFFFF1CC');
});

test('atlas exports keep UN estimates and projections separate from monthly climate observations', async () => {
  for (const { id } of releasedCities) {
    const report = cityDataWorkbook(id, ['atlas']);
    assert.deepEqual(report.sheets.map(sheet => sheet.name), ['Population', 'Density', 'Climate', 'Sources']);
    const [population, density, climate, sources] = report.sheets;
    assert.deepEqual(population.rows.map(row => row[0]), populationYears);
    assert.deepEqual(population.rows.map(row => row[1]), atlasPopulationByCity[id].population);
    assert.deepEqual(density.rows.map(row => row[1]), atlasPopulationByCity[id].density);
    assert.deepEqual(climate.rows.map(row => row[0]), atlasClimateMonths);
    assert.deepEqual(climate.rows.map(row => row[1]), atlasClimate[id].precipitationMmPerDay);
    assert.deepEqual(climate.rows.map(row => row[2]), atlasClimate[id].temperatureC);
    for (const { key, label } of atlasMeasures) {
      const { credit, links } = atlasSources(id, key);
      assert.ok(report.sheets.find(sheet => sheet.name === label).description.includes(credit));
      assert.deepEqual(sources.rows.filter(row => row[0] === label).map(row => row[1].hyperlink),
        links.map(link => link.url));
    }
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildSelectionWorkbook(cityDataWorkbook('toronto', ['demand', 'atlas'])));
  assert.deepEqual(workbook.worksheets.map(sheet => sheet.name), ['Demand', 'Population', 'Density', 'Climate', 'Sources']);
  for (const name of ['Population', 'Density']) {
    const sheet = workbook.getWorksheet(name);
    assert.equal(sheet.getCell('A10').value, 2025);
    assert.equal(sheet.getCell('C10').value, 'Estimate');
    assert.equal(sheet.getCell('C11').value, 'Projection');
    assert.equal(sheet.conditionalFormattings[0].ref, 'B6:B13');
  }
  const climate = workbook.getWorksheet('Climate');
  assert.equal(climate.conditionalFormattings[0].ref, 'B6:B17');
  assert.equal(climate.getCell('C6').value, atlasClimate.toronto.temperatureC[0]);
  assert.ok(climate.getCell('C6').value < 0);
  assert.equal(climate.getCell('D6').value, null);
  assert.ok(workbook.getWorksheet('Sources').getColumn(2).values.some(cell => cell?.hyperlink === atlasClimate.toronto.sourceUrl));
});

test('city workbooks accept only valid sections and keep the selected tabs in guide order', () => {
  assert.deepEqual(cityDataWorkbook('sydney', ['plan', 'spending', 'plan']).sheets.map(sheet => sheet.name), ['Spending', 'Household budget', '90-day plan', 'Sources']);
  assert.throws(() => cityDataWorkbook('sydney', []), /choose at least one/i);
  assert.throws(() => cityDataWorkbook('sydney', ['plan', 'fake']), /valid report section/i);
  assert.throws(() => cityDataWorkbook('unknown', ['atlas']), /Unknown city/);
});

test('every combination of city guide tiles exports exactly the requested sheets and linked sources', () => {
  assert.deepEqual(cityDataSections, cityReportSections.map(s => s.id));
  for (const { id } of releasedCities) {
    const singles = cityDataSections.map(section => cityDataWorkbook(id, [section]).sheets);
    for (let mask = 1; mask < 2 ** cityDataSections.length; mask++) {
      const selected = (_, i) => mask & (1 << i);
      const sections = cityDataSections.filter(selected);
      const included = singles.filter(selected);
      const sheets = cityDataWorkbook(id, sections).sheets;
      assert.deepEqual(sheets.slice(0, -1).map(s => s.name), included.flatMap(tabs => tabs.slice(0, -1).map(s => s.name)), id);
      assert.equal(sheets.at(-1).name, 'Sources');
      assert.deepEqual(sheets.at(-1).rows, included.flatMap(tabs => tabs.at(-1).rows), id);
    }
    for (const tabs of singles) {
      assert.ok(tabs.length > 1 && tabs.at(-1).rows.length);
      for (const [, link] of tabs.at(-1).rows) assert.match(link.hyperlink, /^https:\/\//);
    }
    const { phases, industries, priorities } = cityHubContent[id];
    const report = cityDataWorkbook(id, ['evidence', 'plan', 'opportunity']);
    const tab = name => report.sheets.find(s => s.name === name);
    for (const { key, label } of marketTopics) {
      for (const finding of cityMarketEvidence[id][key]) {
        assert.ok(tab('Local evidence').rows.some(r => r[0] === label && r[1] === finding.title && r[3] === finding.period && r[4] === finding.scope));
        for (const link of finding.sources) assert.ok(tab('Sources').rows.some(r => r[0] === finding.title && r[1].hyperlink === link.url));
      }
    }
    assert.equal(tab('Industries').rows.length, industries.categories.length);
    assert.equal(tab('Industry priorities')?.rows.length ?? 0, priorities.length * 5);
    assert.ok(tab('Opportunity').description.includes(marketSignals[id].opportunity.test));
    assert.deepEqual(tab('90-day plan').rows.map(r => r[0].hyperlink), phases.map(p => 'https://flowworkshop.vercel.app/#/entry/' + id + '?day=' + p.day));
  }
});

test('Excel keeps editable fields, conversion formulas, milestone dropdowns and live links', async () => {
  const excel = new ExcelJS.Workbook();
  await excel.xlsx.load(await buildSelectionWorkbook(cityDataWorkbook('new-york', ['opportunity', 'plan', 'evidence'])));
  const pilot = excel.getWorksheet('Opportunity');
  for (let row = 6; row <= 9; row++) {
    assert.equal(pilot.getCell('C' + row).value, null);
    assert.equal(pilot.getCell('D' + row).fill.fgColor.argb, 'FFFFF1CC');
    const pct = pilot.getCell('E' + row);
    assert.ok(pct.formula.includes('D' + row + '/C' + row));
    assert.ok(pct.formula.includes('COUNTBLANK(C' + row + ':D' + row + ')'));
    assert.ok(pct.formula.includes('Check counts'));
    assert.equal(pct.numFmt, '0.0%');
  }
  assert.equal(pilot.conditionalFormattings[0].ref, 'E6:E9');
  const bar = pilot.conditionalFormattings[0].rules[0];
  assert.deepEqual(bar.cfvo, [{ type: 'num', value: 0 }, { type: 'num', value: 1 }]);
  assert.deepEqual([bar.minLength, bar.maxLength], [0, 100], 'A 0% conversion should have a zero-width bar');
  const plan = excel.getWorksheet('90-day plan');
  assert.equal(plan.getCell('C13').result, 3);
  assert.equal(plan.getCell('D13').formula, 'COUNTIF($F$6:$F$8,"Blocked")');
  assert.equal(plan.getCell('E13').formula, '3-SUM(A13:D13)');
  assert.equal(plan.getCell('F13').formula, 'A13/3');
  assert.equal(plan.getCell('F13').numFmt, '0%');
  assert.equal(plan.getCell('G13').result, 'Open the next checklist');
  assert.match(plan.getCell('G13').formula, /IF\(D13>0,"Resolve blockers"/);
  assert.equal(plan.conditionalFormattings[0].ref, 'F13:F13');
  assert.match(plan.getCell('A11').text, /Sightseeing Guide license/);
  for (let row = 6; row <= 8; row++) {
    assert.equal(plan.getCell('F' + row).dataValidation.type, 'list');
    assert.ok(plan.getCell('F' + row).dataValidation.formulae[0].includes('Done'));
    assert.equal(plan.getCell('F' + row).value, 'Not started');
  }
  assert.equal(plan.getCell('A6').hyperlink, 'https://flowworkshop.vercel.app/#/entry/new-york?day=30');
  assert.equal(excel.getWorksheet('Local evidence').getCell('F6').fill.fgColor.argb, 'FFFFF1CC');
});
