import { cityHubPath, isReleasedCity, type ReleasedCityId } from '../../data/cityReleases.ts';
import { buildSelectionWorkbook, selectionFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { cityHubContent, type CityHubPriority } from './cityHubContent.ts';
import { cityHubPriorityEvidence } from './cityHubPresentation.ts';
import { businessAnchor, cityReportOrigin } from './cityReportSections.ts';
import { screeningBillingSheet } from '../nyc/screeningBillingSheet.ts';

function fieldTest(priority: CityHubPriority): SelectionSheet {
  return {
    name: 'Field test',
    title: 'Test one outcome at a time',
    description: priority.test + ' Fill in the gold cells. Define a success before counting attempts. Count each attempt once and compare only rounds with the same goal.',
    columns: ['Round', 'Where and when', 'What counts as success?', 'Attempts', 'Met goal', 'Success rate', 'Decision', 'Notes and next step'],
    widths: [11, 20, 27, 14, 14, 16, 16, 32],
    minimumRowHeight: 88,
    editableColumns: [1, 2, 3, 4, 6, 7],
    wholeCountColumns: [3, 4],
    choices: { 6: ['Review', 'Repeat', 'Revise', 'Stop'] },
    numberFormats: [undefined, undefined, undefined, '#,##0', '#,##0', '0.0%'],
    barColumn: 5,
    barMax: 1,
    singlePage: true,
    rows: Array.from({ length: 4 }, (_, index) => {
      const row = selectionFirstDataRow + index;
      const counts = `D${row}:E${row}`;
      // Pasting can bypass Excel validation. Keep a real zero distinct from an incomplete round.
      const invalid = `OR(COUNT(${counts})<>COUNTA(${counts}),MIN(${counts})<0,INT(D${row})<>D${row},INT(E${row})<>E${row})`;
      const formula = `IFERROR(IF(${invalid},"Check counts",IF(COUNT(${counts})<2,"Enter counts",` +
        `IF(E${row}>D${row},"Check counts",IF(D${row}=0,"No attempts",IF(LEN(TRIM(C${row}))=0,"Add goal",E${row}/D${row}))))),"Check counts")`;
      return [index + 1, null, null, null, null, { formula, result: 'Enter counts' }, null, null];
    }),
  };
}

export async function buildBusinessWorkbook(city: ReleasedCityId, priorityId: string): Promise<Uint8Array> {
  if (!isReleasedCity(city)) throw new RangeError('Choose a published city.');
  const guide = cityHubContent[city];
  const priority = guide.priorities.find(item => item.id === priorityId);
  if (!priority) throw new RangeError('Choose an opportunity available in this city.');

  const topics = cityHubPriorityEvidence(priority);
  const guideUrl = cityReportOrigin + cityHubPath(city) + '#' + businessAnchor(priority.id);
  return buildSelectionWorkbook({
    title: `Flow  /  ${guide.name}  /  ${priority.title}`,
    subtitle: priority.scope,
    sheets: [
      fieldTest(priority),
      {
        name: 'Local evidence',
        title: 'What to check before you start',
        columns: ['Topic', 'Local evidence', 'Coverage and period', 'Limits and checks', 'Your findings'],
        widths: [25, 49, 31, 33, 22],
        editableColumns: [4],
        singlePage: true,
        rows: topics.map(({ label, evidence }) => [
          label + '\n' + evidence.title, evidence.reading, evidence.scope + '\n' + evidence.period, evidence.limit, null,
        ]),
      },
      {
        name: 'Sources',
        title: 'Check the original sources',
        description: 'Open the underlined links to confirm terms, prices and local rules. Record changes and the date you checked them in gold.',
        columns: ['Topic', 'Publisher', 'Open source', 'Evidence period', 'Verification notes'],
        widths: [18, 26, 47, 30, 29],
        editableColumns: [4],
        rows: [
          ['City guide', 'Flow', { text: guide.name + ' · ' + priority.title, hyperlink: guideUrl }],
          ...(priority.links ?? []).map(link => ['Related', 'Flow', { text: link.title, hyperlink: new URL(link.url, cityReportOrigin).href }]),
          ...topics.flatMap(({ label, evidence }) => evidence.sources.map(source => [
            label, source.publisher, { text: source.title, hyperlink: source.url }, evidence.period,
          ])),
        ],
      },
      ...(priority.id === 'finance' ? [screeningBillingSheet()] : []),
    ],
  });
}
