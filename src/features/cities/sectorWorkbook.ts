import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { buildSelectionWorkbook, selectionFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { businessLabel, type Business } from './businessCatalog.ts';
import { buildBusinessWorkbook } from './businessWorkbook.ts';
import { cityHubPriorityEvidence } from './cityHubPresentation.ts';
import { cityReportOrigin } from './cityReportSections.ts';
import { sectorMarkets } from './sectorMarkets.ts';

type Markets = ReturnType<typeof sectorMarkets>;

function fieldTests(markets: Markets): SelectionSheet {
  return {
    name: 'Field test',
    title: 'How often did the offer meet your goal?',
    description: 'Enter totals for one test per city in gold. Define an attempt and a success before counting. Count each attempt once. Compare rates only for matching goals, methods and periods.',
    columns: ['City', 'Where and when', 'What counts as success?', 'Attempts', 'Met goal', 'Success rate', 'Decision', 'Notes and next step'],
    widths: [21, 21, 29, 14, 14, 17, 16, 32],
    minimumRowHeight: 60,
    editableColumns: [1, 2, 3, 4, 6, 7],
    wholeCountColumns: [3, 4],
    choices: { 6: ['Review', 'Repeat', 'Revise', 'Stop'] },
    numberFormats: [undefined, undefined, undefined, '#,##0', '#,##0', '0.0%'],
    barColumn: 5,
    barMax: 1,
    rows: markets.map(({ name }, index) => {
      // Keep every reference on the same row so sorting either sheet never pairs cities with other tests.
      const row = selectionFirstDataRow + index;
      const counts = `D${row}:E${row}`;
      const invalid = `OR(COUNT(${counts})<>COUNTA(${counts}),MIN(${counts})<0,INT(D${row})<>D${row},INT(E${row})<>E${row})`;
      const formula = `IFERROR(IF(${invalid},"Check counts",IF(COUNT(${counts})<2,"Enter counts",` +
        `IF(E${row}>D${row},"Check counts",IF(D${row}=0,"No attempts",IF(LEN(TRIM(C${row}))=0,"Add goal",E${row}/D${row}))))),"Check counts")`;
      return [name, null, null, null, null, { formula, result: 'Enter counts' }, null, null];
    }),
  };
}

export async function buildSectorWorkbook(business: Business, ids: readonly ReleasedCityId[]): Promise<Uint8Array> {
  const markets = sectorMarkets(business, ids);
  if (markets.length === 1) return buildBusinessWorkbook(markets[0].id, business);

  const evidence: SelectionSheet = {
    name: 'Local evidence',
    title: 'What supports each test?',
    description: 'Filter by city or topic. Check the date, area, currency and unit before comparing figures. Keep the limits in view when recording your own findings.',
    columns: ['City', 'Topic', 'Finding', 'Details and units', 'Coverage', 'Period', 'Limits and checks', 'Your findings'],
    widths: [19, 16, 27, 47, 24, 21, 34, 23],
    editableColumns: [7],
    rows: [],
  };
  const sources: SelectionSheet = {
    name: 'Sources',
    title: 'Check the original sources',
    description: 'Filter by city and topic. Open an underlined title to confirm the evidence. Record any changes and the date you checked them in gold.',
    columns: ['City', 'Topic', 'Publisher', 'Open source', 'Evidence period', 'Verification notes'],
    widths: [21, 18, 29, 46, 25, 31],
    editableColumns: [5],
    rows: [],
  };
  for (const { name, priority } of markets) {
    for (const { label, evidence: item } of cityHubPriorityEvidence(priority)) {
      evidence.rows.push([name, label, item.title, item.reading, item.scope, item.period, item.limit, null]);
      for (const source of item.sources) {
        sources.rows.push([name, label, source.publisher, { text: source.title, hyperlink: source.url }, item.period, null]);
      }
    }
    for (const link of priority.links ?? []) {
      sources.rows.push([name, 'Related', 'Flow', { text: link.title, hyperlink: new URL(link.url, cityReportOrigin).href }, null, null]);
    }
  }

  return buildSelectionWorkbook({
    title: `Flow  /  ${businessLabel(business)}  /  ${markets.length} cities`,
    subtitle: 'Local opportunities, evidence and field tests',
    sheets: [
      {
        name: 'Opportunities',
        title: 'Choose an offer to test',
        description: 'Filter by country or region. Open an underlined offer for its city guide. Add notes in gold and use Field test to record your results.',
        columns: ['City', 'Country', 'Region', 'Open opportunity', 'Scope', 'First test', 'Your notes'],
        widths: [20, 19, 17, 30, 31, 49, 25],
        editableColumns: [6],
        rows: markets.map(({ name, country, region, priority, url }) => [
          name, country, region, { text: priority.title, hyperlink: url }, priority.scope, priority.test, null,
        ]),
      },
      fieldTests(markets),
      evidence,
      sources,
    ],
  });
}
