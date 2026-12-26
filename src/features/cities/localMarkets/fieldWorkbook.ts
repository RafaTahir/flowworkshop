import { releasedCities } from '../../../data/cityReleases.ts';
import { buildSelectionWorkbook, selectionFirstDataRow, type WorkbookValue } from '../../../lib/selectionWorkbook.ts';
import { markets } from './data.ts';
import { moneyFor, observationDuration, perRecordedHour, summarize, zoneFor, type Finished } from './fieldData.ts';
import type { Pair } from './pairSelection.ts';

export type FieldRow = Pick<Finished, 'startedAt' | 'endedAt' | 'visitors' | 'buyers' | 'revenueMinor' | 'pause'> & {
  place: number;
};

const count = '#,##0';
const percent = '0.0%';
const isCount = (n: number) => Number.isSafeInteger(n) && n >= 0;

export async function fieldWorkbook(pair: Pair, rows: FieldRow[]): Promise<Uint8Array> {
  const { city, first, second } = pair;
  const places = markets[city]?.places;
  const selected = [first, second];
  if (first === second || selected.some(index => !isCount(index) || !places?.[index])) {
    throw new RangeError('Choose two different locations in the same city.');
  }
  const sessions = rows.filter(row => selected.includes(row.place)).sort((a, b) => a.startedAt - b.startedAt);
  if (!sessions.length) throw new RangeError('Save a session for this pair before downloading.');
  const zone = zoneFor(city);
  const clock = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
    hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short',
  });
  const { currency, digits } = moneyFor(city);
  const divisor = 10 ** digits;
  const amount = digits ? count + '.' + '0'.repeat(digits) : count;
  const sales = 'Sales (' + currency + ')';
  const start = selectionFirstDataRow;
  const log = sessions.map((session, i): WorkbookValue[] => {
    const { place, startedAt, endedAt, visitors, buyers, revenueMinor, pause } = session;
    if (!isCount(startedAt) || !isCount(endedAt) || endedAt < startedAt ||
        !isCount(visitors) || !isCount(buyers) || buyers > visitors ||
        (pause && (pause.since !== null || !isCount(pause.totalMs) || pause.totalMs > endedAt - startedAt)) ||
        (revenueMinor !== null && (!isCount(revenueMinor) || (!buyers && revenueMinor > 0)))) {
      throw new RangeError('Check the field session before downloading.');
    }
    const r = start + i;
    // Recheck pasted values, which can bypass Excel's validation on gold cells.
    const validCounts = `AND(E${r}>=0,F${r}>=0,F${r}<=E${r},INT(E${r})=E${r},INT(F${r})=F${r})`;
    const validAmount = `AND(ISNUMBER(H${r}),H${r}>=0,H${r}=ROUND(H${r},${digits}),OR(F${r}>0,H${r}=0))`;
    return [
      places[place][0], clock.format(startedAt), clock.format(endedAt), observationDuration(session) / 60000, visitors, buyers,
      {
        formula: `IF(COUNT(E${r}:F${r})<>2,"Check counts",IF(${validCounts},IF(E${r}=0,"",F${r}/E${r}),"Check counts"))`,
        result: visitors ? buyers / visitors : '',
      },
      revenueMinor === null ? null : revenueMinor / divisor,
      {
        formula: `IF(ISBLANK(H${r}),"Missing",IF(IFERROR(${validAmount},FALSE),"Recorded","Check sales"))`,
        result: revenueMinor === null ? 'Missing' : 'Recorded',
      },
      (pause?.totalMs ?? 0) / 60000,
    ];
  });

  const range = (col: string) => `Sessions!$${col}$${start}:$${col}$${start + sessions.length - 1}`;
  const grouped = selected.map(place => {
    const rows = sessions.filter(row => row.place === place);
    return { name: places[place][0], rows, stats: summarize(rows) };
  });
  const results = grouped.map(({ name, stats }, i): WorkbookValue[] => {
    if (!stats.sessions) return [name, 0, null, null, null, null, null, null];
    const r = start + i;
    const match = `${range('A')},A${r}`;
    const invalid = `COUNTIFS(${match},${range('G')},"Check counts")>0`;
    const total = (col: string, result: number) => ({
      formula: `IF(${invalid},"Check counts",SUMIF(${match},${range(col)}))`, result,
    });
    return [
      name, stats.sessions, stats.duration / 60000,
      total('E', stats.visitors), total('F', stats.buyers),
      { formula: `IF(AND(ISNUMBER(D${r}),D${r}>0),E${r}/D${r},"")`, result: stats.visitors ? stats.buyers / stats.visitors : '' },
      { formula: `COUNTIFS(${match},${range('I')},"Recorded")`, result: stats.sessions - stats.missing },
      {
        formula: `IF(AND(G${r}=B${r},ISNUMBER(D${r})),SUMIF(${match},${range('H')}),"")`,
        result: stats.revenue === null ? '' : stats.revenue / divisor,
      },
    ];
  });

  const hourlyResults = grouped.map(({ name, rows, stats }, i): WorkbookValue[] => {
    if (!stats.sessions) return [name, 0, null, null, null, null];
    const row = start + i;
    const minutes = `Results!C${row}`;
    const missingTime = `COUNTIFS(${range('A')},A${row},${range('D')},"<=0")>0`;
    const duration = rows.every(session => observationDuration(session) > 0) ? stats.duration : 0;
    function hourly(column: string, value: number | null) {
      const total = `Results!${column}${row}`;
      return {
        formula: `IF(AND(ISNUMBER(${total}),${minutes}>0,NOT(${missingTime})),60*${total}/${minutes},"")`,
        result: perRecordedHour(value, duration) ?? '',
      };
    }
    const revenue = stats.revenue === null ? null : stats.revenue / divisor;
    return [name, stats.sessions, { formula: minutes, result: stats.duration / 60000 },
      hourly('D', stats.visitors), hourly('E', stats.buyers), hourly('H', revenue)];
  });

  const neighbourhoods = selected.map(index => places[index][0]).join(' and ');
  return buildSelectionWorkbook({
    title: 'Flow  /  ' + releasedCities.find(item => item.id === city)!.name + '  /  Private field tests',
    subtitle: neighbourhoods,
    sheets: [{
      name: 'Results',
      title: neighbourhoods,
      description: 'Conversion divides total buyers by total foot traffic. Sales appear only when every session has an amount. Compare similar offers and hours. These observations represent your tests only.',
      columns: ['Location', 'Sessions', 'Counted minutes', 'Foot traffic', 'Buyers', 'Conversion', 'Sessions with sales data', sales],
      rows: results,
      widths: [26, 14, 16, 16, 14, 18, 20, 22],
      numberFormats: [undefined, count, '#,##0.00', count, count, percent, count, amount],
      barColumn: 5, barMax: 1, headerHeight: 48, minimumRowHeight: 46, singlePage: true,
    }, {
      name: 'Sessions',
      title: 'Session log  /  ' + zone,
      description: 'Start and end use local time. Counted minutes exclude breaks. Edit the gold cells to update Results in this file only. Leave unreported sales blank. Enter zero for confirmed zero sales.',
      columns: ['Location', 'Started', 'Ended', 'Counted minutes', 'Foot traffic', 'Buyers', 'Conversion', sales, 'Sales data', 'Paused minutes'],
      rows: log,
      widths: [24, 29, 29, 15, 15, 14, 18, 21, 18, 15],
      numberFormats: [undefined, undefined, undefined, '#,##0.00', count, count, percent, amount, undefined, '#,##0.00'],
      editableColumns: [4, 5, 7], wholeCountColumns: [4, 5],
      barColumn: 6, barMax: 1, headerHeight: 40, minimumRowHeight: 36,
    }, {
      name: 'Per hour',
      title: 'Per recorded hour  /  ' + neighbourhoods,
      description: 'Hourly rates divide your totals by time spent counting. Sales rates also require a valid sales total for every test. Compare similar offers and times of day.',
      columns: ['Location', 'Sessions', 'Counted minutes', 'People / hr', 'Buyers / hr', sales + ' / hr'],
      rows: hourlyResults,
      widths: [27, 14, 15, 18, 18, 22],
      numberFormats: [undefined, count, '#,##0.00', '#,##0.0', '#,##0.0', amount],
      barColumn: 3, headerHeight: 42, minimumRowHeight: 46, singlePage: true,
    }],
  });
}
