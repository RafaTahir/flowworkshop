import { selectionFirstDataRow, type SelectionWorkbook, type WorkbookValue } from '../../lib/selectionWorkbook.ts';
import { atlasPath, boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { comparisonCardFile, volunteerComparison } from './screeningExample.ts';

const origin = 'https://flowworkshop.vercel.app';
const first = selectionFirstDataRow;
const total = first + 3;
const check = 'Check counts';

function cardLink(calculationFirst: boolean) {
  return {
    text: calculationFirst ? 'Card 02 · Calculation first (PDF)' : 'Card 01 · Summary first (PDF)',
    hyperlink: origin + comparisonCardFile(calculationFirst).url,
  };
}

function orderColumn(column: 'B' | 'C', calculationFirst: boolean): WorkbookValue[] {
  const counts = column + first + ':' + column + (first + 2);
  const valid = [0, 1, 2].map(i => {
    const address = column + (first + i);
    return 'ISNUMBER(' + address + '),' + address + '>=0,' + address + '=INT(' + address + ')';
  }).join(',');
  const received = column + '$' + total;
  function share(offset: number) {
    return { formula: 'IF(ISNUMBER(' + received + '),IF(' + received + '>0,' + column + (first + offset) + '/' + received + ',""),"")' };
  }
  return [
    null, null, null,
    { formula: 'IFERROR(IF(COUNTA(' + counts + ')=0,"",IF(AND(' + valid + '),SUM(' + counts + '),"' + check + '")),"' + check + '")' },
    share(calculationFirst ? 1 : 0), share(calculationFirst ? 0 : 1), share(2),
    cardLink(calculationFirst),
  ];
}

export function explanationTallyWorkbook(borough?: AtlasBoroughId): SelectionWorkbook {
  const scope = boroughGeography.find(row => row.id === borough)?.name ?? 'New York City';
  const map = borough ? atlasPath({ borough, layer: 'finance' }) : '/nyc/muslim-markets';
  const left = orderColumn('B', false);
  const right = orderColumn('C', true);
  const labels = [
    'Chose Version A', 'Chose Version B', 'Chose neither', 'Answers counted',
    'Summary share', 'Calculation share', 'Neither share', 'Open the matching card',
  ];
  return {
    title: 'Flow · ' + scope + ' · Investing research',
    subtitle: 'Volunteer preferences by display order',
    sheets: [{
      name: 'Tally', title: 'Which explanation would you use first?',
      description: 'Match the printed card number to its column. Enter group totals in gold. Enter 0 for choices nobody selected and leave an unused column blank. Skip unanswered questions. The bars compare choices within each column.',
      columns: ['Volunteer response', 'Card 01\nA · Summary    /    B · Calculation', 'Card 02\nA · Calculation    /    B · Summary'],
      widths: [37, 45, 45], headerHeight: 38,
      rows: labels.map((label, i) => [label, left[i], right[i]]),
      editableColumns: [1, 2], wholeCountColumns: [1, 2],
      measureFormats: ['General', 'General', 'General', '#,##0', '0.0%', '0.0%', '0.0%'],
      rateRows: [4, 5, 6],
    }, {
      name: 'Field guide', title: 'How to run the comparison in ' + scope,
      description: 'Save a separate copy for each location before counting. Keep this workbook with the facilitator. Use a different group for the price exercise. It uses different fictional figures and a separate tally.',
      columns: ['Step', 'What to do', 'Open in your browser'], widths: [23, 70, 36],
      rows: [
        ['1 · Alternate', 'Show Card 01 to one volunteer and Card 02 to the next. Each volunteer sees one card. Both cards explain the same fictional result in opposite orders.', cardLink(false)],
        ['2 · Ask', volunteerComparison.prompt, cardLink(true)],
        ['3 · Count once', 'A is the first version on the card. B is the second. Enter only group counts. Count “neither” only when someone explicitly chooses it. Leave out names and personal details.',
          { text: 'NYC investing guide', hyperlink: origin + '/nyc/investing#fi-demand' }],
        ['4 · Compare', 'If a column says “Check counts”, enter three whole numbers of zero or more. A difference between columns may reflect order or who participated. Volunteer preferences cannot establish citywide demand or willingness to pay.',
          { text: scope + ' · Borough map', hyperlink: origin + map }],
      ],
    }],
  };
}
