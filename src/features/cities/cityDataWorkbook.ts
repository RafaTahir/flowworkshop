import { releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { downloadSelectionWorkbook, type SelectionSheet, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { marketSignals } from './marketSignals/index.ts';
import { screeningBenchmark } from './marketSignals/newYorkInvesting.ts';
import type { MetricSeries } from './marketSignals/types.ts';
import type { CityReportSection } from './cityReportSections.ts';

export function cityDataWorkbook(city: ReleasedCityId, sections: readonly CityReportSection[]): SelectionWorkbook {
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
  if (!sheets.length) throw new Error('Choose demand, spending or competition to download the data.');
  const cityName = releasedCities.find(c => c.id === city)!.name;
  return { title: cityName + ' market research', subtitle: research.focus, sheets: [...sheets, sources] };
}
export function downloadCityDataWorkbook(city: ReleasedCityId, sections: readonly CityReportSection[]) {
  return downloadSelectionWorkbook('flow-' + city + '-market-data.xlsx', cityDataWorkbook(city, sections));
}
