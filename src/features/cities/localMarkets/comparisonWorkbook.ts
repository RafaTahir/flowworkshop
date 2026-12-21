import { releasedCities, type ReleasedCityId } from '../../../data/cityReleases.ts';
import {
  buildSelectionWorkbook, selectionFirstDataRow, summaryFirstDataRow,
  type SelectionSheet, type WorkbookValue,
} from '../../../lib/selectionWorkbook.ts';
import { markets, nearbySeries, observations, type LocalSeries } from './data.ts';

const rounds = 8;
const testSheet = 'Field test';
const matched = 'Matched';

function fieldTest([first, second]: string[]): SelectionSheet {
  return {
    name: testSheet,
    title: 'Test the same offer at both locations',
    description: 'Use one gold row per matched time slot. Record how many people you reached and how many of them paid, counting each person once. Enter zero when nobody bought. See conversion rates on Comparison.',
    columns: ['Date and time', 'Offer and price', first + '\nReached', first + '\nPaid', second + '\nReached', second + '\nPaid', 'Pair status'],
    widths: [21, 29, 19, 19, 19, 19, 21],
    headerHeight: 54,
    minimumRowHeight: 40,
    editableColumns: [0, 1, 2, 3, 4, 5],
    wholeCountColumns: [2, 3, 4, 5],
    rows: Array.from({ length: rounds }, (_, offset) => {
      const row = offset + selectionFirstDataRow;
      const counts = 'C' + row + ':F' + row;
      // Pasting can bypass Excel's whole-number validation. Reject the whole pair
      // if either side is missing, fractional, negative or has more buyers than people.
      const invalid = ['C', 'D', 'E', 'F'].map(column => column + row + '<>INT(' + column + row + ')');
      for (const [reached, paid] of [['C', 'D'], ['E', 'F']]) {
        invalid.push(reached + row + '<=0', paid + row + '<0', paid + row + '>' + reached + row);
      }
      const formula = 'IF(COUNTA(' + counts + ')=0,"",IF(COUNT(' + counts + ')<4,"Enter all counts",IF(OR(' +
        invalid.join(',') + '),"Check counts","' + matched + '")))';
      return [null, null, null, null, null, null, { formula }];
    }),
  };
}

function conversions(names: string[], inputRows: number): SelectionSheet['summary'] {
  const range = (column: string) => "'" + testSheet + "'!" + column + '$' + selectionFirstDataRow +
    ':' + column + '$' + (selectionFirstDataRow + rounds - 1);
  const condition = range('G') + ',"' + matched + '"';
  return {
    title: 'Your field results',
    description: 'Enter counts on Field test. Only matched rows count. Conversion equals total buyers divided by people reached across those rows.',
    columns: ['Location', 'People reached', 'Buyers', 'Conversion', 'Matched rounds'],
    rows: names.map((name, index) => {
      const row = summaryFirstDataRow(inputRows) + index;
      const total = (column: string) => ({ formula: 'IF(E' + row + '=0,"",SUMIF(' + condition + ',' + range(column) + '))' });
      return [name, total(index ? 'E' : 'C'), total(index ? 'F' : 'D'),
        { formula: 'IF(E' + row + '=0,"",C' + row + '/B' + row + ')' },
        { formula: 'COUNTIF(' + condition + ')', result: 0 }];
    }),
    numberFormats: [undefined, '#,##0', '#,##0', '0.0%', '0'],
    barColumn: 3,
  };
}

function sourceRows(series: LocalSeries): WorkbookValue[][] {
  return series.sources.map(([text, hyperlink], index) => [
    series.label, series.period, { text, hyperlink }, index === 0 ? series.note : null,
  ]);
}

export async function comparisonWorkbook(
  city: ReleasedCityId, first: number, second: number, url: string,
): Promise<Uint8Array> {
  const data = markets[city];
  const pair = [first, second];
  if (first === second || pair.some(index => !Number.isInteger(index) || !data?.places[index])) {
    throw new RangeError('Choose two different locations in the same city.');
  }
  const names = pair.map(index => data.places[index][0]);
  const research = observations(data);
  const nearby = nearbySeries(city);
  const measures = [...research, ...nearby];
  const hasNotes = research.some(series => pair.some(index => series.qualifiers?.[index]));
  const rows = measures.map((series, position) => [
    series.label,
    ...pair.map(index => series.values[index] ?? 'Unavailable'),
    position < research.length ? series.unit : 'listings within 350 m', series.period,
    ...(hasNotes ? pair.map(index => series.qualifiers?.[index] || null) : []),
  ]);
  const cityName = releasedCities.find(item => item.id === city)!.name;
  return buildSelectionWorkbook({
    title: 'Flow  /  ' + cityName + ' neighbourhoods',
    subtitle: names.join(' and '),
    customizeUrl: url,
    sheets: [{
      name: 'Comparison',
      title: names.join(' and '),
      description: pair.map(index => data.places[index][3]).join('\n') +
        '\nCheck the dates and coverage on Sources. Use Field test to measure paid conversion.',
      columns: ['Measure', ...names, 'Unit', 'Period', ...(hasNotes ? names.map(name => name + ' notes') : [])],
      widths: hasNotes ? [29, 21, 21, 19, 20, 23, 23] : [32, 24, 24, 21, 23],
      headerHeight: 42,
      rows,
      measureFormats: measures.map(series => {
        const places = Math.max(...pair.map(index => String(series.values[index]).split('.')[1]?.length ?? 0));
        return places ? '#,##0.' + '0'.repeat(places) : '#,##0';
      }),
      summary: conversions(names, rows.length),
      singlePage: true,
    }, fieldTest(names), {
      name: 'Sources',
      title: 'Evidence and limitations',
      description: 'Select a publication to open it. The period belongs to the measure. The first link for each measure carries its coverage notes.',
      columns: ['Measure', 'Period', 'Publication', 'Scope and limitations'],
      widths: [30, 22, 42, 65],
      rows: [
        ...research.flatMap(sourceRows),
        ...sourceRows({ ...nearby[0], label: 'Businesses within 350 m' }),
      ],
    }],
  });
}
