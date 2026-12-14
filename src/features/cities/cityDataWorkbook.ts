import { isReleasedCity, releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { downloadSelectionWorkbook, type SelectionSheet, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { atlasClimate, atlasClimateInfo, atlasClimateMonths } from './atlasClimate.ts';
import { atlasPopulationByCity, atlasPopulationSource, populationYears } from './atlasPopulation.ts';
import { atlasMeasures, atlasSources, atlasTable } from './cityAtlasModel.ts';
import { marketSignals } from './marketSignals/index.ts';
import { screeningBenchmark } from './marketSignals/newYorkInvesting.ts';
import type { MetricSeries } from './marketSignals/types.ts';
import type { CityReportSection } from './cityReportSections.ts';

function atlasSheets(city: ReleasedCityId, sources: SelectionSheet): SelectionSheet[] {
  return atlasMeasures.map(({ key, label }) => {
    const table = atlasTable(city, key);
    const { credit, links } = atlasSources(city, key);
    for (const link of links) sources.rows.push([label, { text: link.label, hyperlink: link.url }]);
    const sheet = {
      name: label,
      title: table.caption,
      columns: [...table.headers, 'Your notes'],
      barColumn: 1,
      editableColumns: [3],
    };
    if (key === 'climate') {
      const data = atlasClimate[city];
      return {
        ...sheet,
        description: atlasClimateInfo.scope + ' ' + credit,
        widths: [20, 40, 32, 46],
        numberFormats: [undefined, '0.00', '0.00'],
        rows: atlasClimateMonths.map((month, i) => [month, data.precipitationMmPerDay[i], data.temperatureC[i], null]),
      };
    }
    // Keep the source values numeric, alongside the same estimate/projection labels as the guide.
    const values = atlasPopulationByCity[city][key];
    return {
      ...sheet,
      description: atlasPopulationSource.boundary + ' ' + credit,
      widths: [18, 42, 26, 52],
      numberFormats: ['0', key === 'population' ? '#,##0' : '#,##0.00'],
      rows: populationYears.map((year, i) => [year, values[i], table.rows[i][2], null]),
    };
  });
}

export function cityDataWorkbook(city: ReleasedCityId, sections: readonly CityReportSection[]): SelectionWorkbook {
  if (!isReleasedCity(city)) throw new RangeError('Unknown city guide.');
  const research = marketSignals[city];
  const sheets: SelectionSheet[] = [];
  const sources: SelectionSheet = { name: 'Sources', columns: ['Measure', 'Source'], widths: [44, 82], rows: [] };
  function observations(name: string, series: MetricSeries) {
    sheets.push({
      name, title: series.title, description: series.scope + ' · ' + series.period + '. ' + series.note,
      columns: ['Observation', series.unit, 'Your notes'], widths: [43, 36, 54], editableColumns: [2], barColumn: 1,
      barMax: series.scaleMax, rows: series.points.map(p => [p.label, p.value, null]),
    });
    for (const source of series.sources) sources.rows.push([series.title, { text: source.title, hyperlink: source.url }]);
  }
  if (sections.includes('demand')) observations('Demand', research.demand);
  if (sections.includes('spending')) observations('Spending', research.spending);
  if (sections.includes('competition')) {
    observations('Benchmark', research.competition);
    if (city === 'new-york') observations('Investing subscriptions', screeningBenchmark);
    sheets.push({
      name: 'Competitors', columns: ['Business', 'Offer', 'Channel', 'Coverage', 'Your notes'],
      widths: [32, 62, 38, 35, 40], editableColumns: [4], rows: research.rivals.map(r => [
        { text: r.name, hyperlink: r.source.url }, r.offer, r.channel, r.scope, null,
      ]),
    });
  }
  if (sections.includes('atlas')) {
    sheets.push(...atlasSheets(city, sources));
    sources.description = 'Open the source data, methods and licences for the selected measures.';
  }
  if (!sheets.length) throw new Error('Choose demand, spending, competition or city atlas to download the data.');
  const cityName = releasedCities.find(c => c.id === city)!.name;
  return { title: cityName + ' market research', subtitle: research.focus, sheets: [...sheets, sources] };
}
export function downloadCityDataWorkbook(city: ReleasedCityId, sections: readonly CityReportSection[]) {
  return downloadSelectionWorkbook('flow-' + city + '-market-data.xlsx', cityDataWorkbook(city, sections));
}
