import { isReleasedCity, releasedCities, type ReleasedCityId } from '../../data/cityReleases.ts';
import { buildSelectionWorkbook, selectionFirstDataRow, type SelectionSheet, type SelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { atlasClimate, atlasClimateInfo, atlasClimateMonths } from './atlasClimate.ts';
import { atlasPopulationByCity, atlasPopulationSource, populationYears } from './atlasPopulation.ts';
import { atlasMeasures, atlasSources, atlasTable } from './cityAtlasModel.ts';
import { marketSignals } from './marketSignals/index.ts';
import { screeningBenchmark, screeningPriceGap, screeningTestPrice, twelveScreeningPayments } from './marketSignals/newYorkInvesting.ts';
import type { MetricSeries } from './marketSignals/types.ts';
import { cityDataSections, type CityReportSection } from './cityReportSections.ts';
import { launchPlanSheet, opportunitySheet } from './cityActionSheets.ts';
import { addCityEvidenceSheets } from './cityEvidenceSheets.ts';
import { addMarketCalculation } from './spendingWorkbook.ts';
import { groceryBasketSheet } from './groceryBasketSheet.ts';
import { sydneyBreakfastSheet } from './sydneyBreakfastSheet.ts';

function investingPrices(): SelectionSheet {
  const usd = '"$"#,##0.00;[Red]("$"#,##0.00);"$"0.00';
  const baseline = twelveScreeningPayments(screeningTestPrice);
  return {
    name: 'Investing subscriptions', title: screeningBenchmark.title,
    description: `${screeningBenchmark.period}. Use the gold column for a monthly checkout quote or leave it blank to use the list price. The gap compares 12 monthly payments with $5/month ($${baseline}). Positive means the provider costs more. Excludes tax, trials and prepaid discounts.`,
    columns: ['Offer and channel', 'List / month', 'Your quote / month', '12 payments', 'Gap vs $60', 'Your notes'],
    widths: [34, 18, 20, 19, 19, 26], barColumn: 1, editableColumns: [2, 5],
    numberFormats: [undefined, usd, usd, usd, usd],
    rows: screeningBenchmark.points.map(({ label, value }, index) => {
      const n = selectionFirstDataRow + index;
      const price = `IF(ISBLANK(C${n}),B${n},C${n})`;
      const annual = {
        formula: `IFERROR(IF(AND(IF(ISBLANK(C${n}),ISNUMBER(B${n}),ISNUMBER(C${n})),${price}>=0,ROUND(${price},2)=${price}),ROUND(${price}*12,2),"Check price"),"Check price")`,
        result: twelveScreeningPayments(value),
      };
      const gap = {
        formula: `IFERROR(IF(ISNUMBER(D${n}),ROUND(D${n}-${baseline},2),"Check price"),"Check price")`,
        result: screeningPriceGap(value),
      };
      return [label, value, null, annual, gap, null];
    }),
  };
}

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
  if (!sections.length || sections.some(id => !cityDataSections.includes(id))) {
    throw new RangeError('Choose at least one valid report section.');
  }
  const research = marketSignals[city];
  const sheets: SelectionSheet[] = [];
  const sources: SelectionSheet = {
    name: 'Sources', columns: ['Topic or finding', 'Source or reference'], widths: [44, 82], rows: [],
    description: 'Filter by topic, then open a link to review the original source or visit the relevant guide.',
  };
  function observations(name: string, series: MetricSeries) {
    const sheet: SelectionSheet = {
      name, title: series.title, description: series.scope + ' · ' + series.period + '. ' + series.note,
      columns: ['Observation', series.unit, 'Your notes'], widths: [43, 36, 54], editableColumns: [2], barColumn: 1,
      barMax: series.scaleMax, rows: series.points.map(p => [p.label, p.value, null]),
    };
    if (name === 'Demand' || name === 'Spending') addMarketCalculation(sheet, series);
    sheets.push(sheet);
    for (const source of series.sources) sources.rows.push([series.title, { text: source.title, hyperlink: source.url }]);
  }
  if (sections.includes('demand')) observations('Demand', research.demand);
  if (sections.includes('spending')) observations('Spending', research.spending);
  if (sections.includes('competition')) {
    observations('Benchmark', research.competition);
    const basket = groceryBasketSheet(city);
    if (basket) sheets.push(basket);
    if (city === 'sydney') sheets.push(sydneyBreakfastSheet());
    if (city === 'new-york') {
      sheets.push(investingPrices());
      for (const source of screeningBenchmark.sources) sources.rows.push([screeningBenchmark.title, { text: source.title, hyperlink: source.url }]);
    }
    sheets.push({
      name: 'Competitors', columns: ['Business', 'Offer', 'Channel', 'Coverage', 'Your notes'],
      widths: [32, 62, 38, 35, 40], editableColumns: [4], rows: research.rivals.map(r => [
        { text: r.name, hyperlink: r.source.url }, r.offer, r.channel, r.scope, null,
      ]),
    });
  }
  if (sections.includes('opportunity')) sheets.push(opportunitySheet(city, sources));
  if (sections.includes('atlas')) {
    sheets.push(...atlasSheets(city, sources));
  }
  if (sections.includes('evidence')) sheets.push(...addCityEvidenceSheets(city, sources));
  if (sections.includes('plan')) sheets.push(launchPlanSheet(city, sources));
  const cityName = releasedCities.find(c => c.id === city)!.name;
  return { title: cityName + ' market research', subtitle: research.focus, sheets: [...sheets, sources] };
}
export function buildCityDataWorkbook(city: ReleasedCityId, sections: readonly CityReportSection[]) {
  return buildSelectionWorkbook(cityDataWorkbook(city, sections));
}
