import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { validateMarketRegion } from '../../data/marketRegions.ts';
import { buildSelectionWorkbook, selectionFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { shortlistMarkets } from './shortlistMarkets.ts';
import { businessLabel } from '../cities/businessCatalog.ts';
import { cityHubContent } from '../cities/cityHubContent.ts';
import { businessAnchor, businessDownload, cityReportOrigin } from '../cities/cityReportSections.ts';
import { screeningBenchmark } from '../cities/marketSignals/newYorkInvesting.ts';

const stages = [
  ['Not started', 'Choose an owner and agree on a review date.'],
  ['In progress', 'Record what you learn from the local test.'],
  ['Blocked', 'Write down what is missing and who can resolve it.'],
  ['Done', 'Record the result and decide whether to continue.'],
] as const;
const topics = [['demand', 'Demand'], ['spending', 'Spending'], ['competition', 'Competition']] as const;

function progress(count: number): SelectionSheet {
  const first = selectionFirstDataRow;
  const states = `Tracker!$D$${first}:$D$${first + count - 1}`;
  // Count all selected cities, even after filtering. A pasted or cleared status stays visible as a separate group.
  const missing = `ROWS(${states})` + stages.map(([name]) => `-COUNTIF(${states},"${name}")`).join('');
  return {
    name: 'Progress', title: 'Where each review stands',
    description: 'Choose a status on Tracker to update these bars. Each city counts once, including cities hidden by a filter.',
    columns: ['Status', 'Cities', 'Share of cities', 'Suggested next step'],
    widths: [23, 16, 39, 62], barColumn: 2, barMax: 1,
    numberFormats: [undefined, '#,##0', '0.0%'],
    rows: [...stages, ['Check status', 'Choose a status from the list for each blank or unrecognized entry.']].map(([name, next], i) => {
      const n = first + i;
      const tally = i === stages.length ? missing : `COUNTIF(${states},A${n})`;
      return [
        name,
        { formula: `IFERROR(IF(A${n}="${name}",${tally},"Check label"),"Check status")`, result: i === 0 ? count : 0 },
        { formula: `IFERROR(IF(ISNUMBER(B${n}),B${n}/ROWS(${states}),"n.a."),"n.a.")`, result: i === 0 ? 1 : 0 },
        next,
      ];
    }),
  };
}

export async function buildShortlistWorkbook(ids: readonly ReleasedCityId[], region?: string): Promise<Uint8Array> {
  if (region !== undefined) validateMarketRegion(ids, region);
  const markets = shortlistMarkets(ids);
  const subtitle = region === undefined
    ? markets.map(market => market.name).join(' · ')
    : `${markets.length} ${markets.length === 1 ? 'city' : 'cities'} · Local demand, spending and competitors`;
  const tracker: SelectionSheet = {
    name: 'Tracker', title: region === undefined ? 'Your market follow-up' : subtitle,
    description: 'Select a city to open its guide. Use the gold cells to assign each test, record evidence and choose a status. See Progress for the full list. Changes stay in this file.',
    columns: ['City guide', 'Local focus', 'Suggested test', 'Status', 'Owner', 'Review by', 'Evidence', 'Next step'],
    widths: [19, 20, 37, 18, 15, 17, 20, 20], headerHeight: 36,
    editableColumns: [3, 4, 5, 6, 7], choices: { 3: stages.map(([name]) => name) },
    numberFormats: [undefined, undefined, undefined, undefined, undefined, 'dd mmm yyyy'],
    rows: markets.map(market => [
      { text: market.name, hyperlink: market.guideUrl }, market.focus, market.opportunity.test,
      stages[0][0], null, null, null, null,
    ]),
  };
  const opportunities: SelectionSheet = {
    name: 'Opportunities', title: 'Three business ideas per city',
    description: 'Filter by city or business type. Open a title for local evidence, read the PDF or use Excel to track a test. Record your decision and next step in gold.',
    columns: ['City', 'Business type', 'Open opportunity', 'First step', 'Brief', 'Tracker', 'Decision', 'Notes and next step'],
    widths: [18, 20, 26, 43, 10, 12, 16, 24], headerHeight: 36,
    editableColumns: [6, 7], choices: { 6: ['Review', 'Run test', 'Hold', 'Pass'] },
    rows: markets.flatMap(market => cityHubContent[market.id].priorities.map(item => [
      market.name, businessLabel(item.id),
      { text: item.title, hyperlink: market.guideUrl + '#' + businessAnchor(item.id) },
      item.test.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? item.test,
      { text: 'PDF', hyperlink: cityReportOrigin + businessDownload(market.id, item.id, 'pdf').path },
      { text: 'Excel', hyperlink: cityReportOrigin + businessDownload(market.id, item.id, 'xlsx').path },
      null, null,
    ])),
  };
  const formats: string[] = [];
  const figures: SelectionSheet = {
    name: 'Market data', title: 'Demand, spending and competition',
    description: 'Filter by city and topic. Compare figures only when units, coverage and dates match. See Sources for the original reports and their limits.',
    columns: ['City', 'Topic', 'Measure', 'Observation', 'Value', 'Unit', 'Geography', 'Period'],
    widths: [18, 16, 28, 21, 18, 20, 23, 21], headerHeight: 36,
    rows: [], measureFormats: formats,
  };
  const competitors: SelectionSheet = {
    name: 'Competitors', title: 'Local offers to check',
    description: 'Select a business to check its offer. Record the date and terms you find. Market data has the dated benchmarks for each city.',
    columns: ['City', 'Business', 'Offer', 'Channel', 'Coverage', 'Your findings'],
    widths: [18, 23, 40, 20, 25, 26], editableColumns: [5],
    rows: markets.flatMap(market => market.rivals.map(rival => [
      market.name, { text: rival.name, hyperlink: rival.source.url }, rival.offer, rival.channel, rival.scope, null,
    ])),
  };
  const sources: SelectionSheet = {
    name: 'Sources', title: 'Original sources and limits',
    description: 'Match the city, topic and measure to Market data. Open each source to verify the figures before acting on them.',
    columns: ['City', 'Country', 'Topic', 'Measure', 'Open source', 'How to read the figures'],
    widths: [18, 16, 16, 28, 33, 44], headerHeight: 36, rows: [],
  };
  for (const market of markets) {
    const entries = topics.map(([key, topic]) => ({ topic: String(topic), series: market[key] }));
    if (market.id === 'new-york') entries.push({ topic: 'Stock screening', series: screeningBenchmark });
    for (const { topic, series } of entries) {
      const label = [market.name, topic, series.title];
      for (const point of series.points) {
        figures.rows.push([...label, point.label, point.value, series.unit, series.scope, series.period]);
        const decimals = String(point.value).split('.')[1]?.length ?? 0;
        formats.push(series === screeningBenchmark ? '#,##0.00' : decimals ? '#,##0.' + '0'.repeat(decimals) : '#,##0');
      }
      for (const source of series.sources) {
        sources.rows.push([market.name, market.country, topic, series.title,
          { text: source.title, hyperlink: source.url }, series.note]);
      }
    }
  }
  return buildSelectionWorkbook({
    title: region === undefined ? 'Flow  /  Saved cities' : `Flow  /  ${region} markets`,
    subtitle,
    sheets: [tracker, progress(markets.length), opportunities, figures, competitors, sources],
  });
}
