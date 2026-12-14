import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { atlasClimate, atlasClimateMonths } from '../src/features/cities/atlasClimate.ts';
import { atlasPopulationByCity, populationYears } from '../src/features/cities/atlasPopulation.ts';
import { atlasMeasures, atlasSources } from '../src/features/cities/cityAtlasModel.ts';
import { cityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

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

test('city data excludes the atlas for other selections and rejects a request with no data', () => {
  assert.deepEqual(cityDataWorkbook('sydney', ['spending', 'plan']).sheets.map(sheet => sheet.name), ['Spending', 'Sources']);
  assert.throws(() => cityDataWorkbook('sydney', ['plan', 'evidence']), /city atlas/i);
  assert.throws(() => cityDataWorkbook('unknown', ['atlas']), /Unknown city/);
});
