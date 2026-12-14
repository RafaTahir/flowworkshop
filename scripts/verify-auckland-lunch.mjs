// node --experimental-strip-types scripts/verify-auckland-lunch.mjs path/to/HotCity-2026.xlsx
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { pacificSignals } from '../src/features/cities/marketSignals/pacific.ts';

assert.ok(process.argv[2], 'Supply the original 2026 Heart of the City workbook (.xlsx)');
const book = new ExcelJS.Workbook();
await book.xlsx.readFile(process.argv[2]);
const sheet = book.getWorksheet('Sheet1');
assert.ok(sheet, 'Missing Sheet1');
const headers = sheet.getRow(4).values;
assert.deepEqual(headers.slice(1, 3), ['Date', 'Time']);
const expected = {
  '45 Queen Street': 87276, '210 Queen Street': 73258, '261 Queen Street': 56830,
  '30 Queen Street': 52138, '205 Queen Street': 30619, '297 Queen Street': 28038,
};
const labels = Object.keys(expected);
assert.deepEqual(headers.filter(h => / Queen Street$/.test(h)).sort(), [...labels].sort());

const hours = ['12:00-12:59', '13:00-13:59'];
const slots = new Set();
// Count every Monday to Friday, including holidays. Excel dates represent the local calendar day.
for (let day = 1; day <= 31; day++) {
  const date = new Date(Date.UTC(2026, 9, day));
  if (![0, 6].includes(date.getUTCDay())) {
    for (const hour of hours) slots.add(date.toISOString().slice(0, 10) + ' ' + hour);
  }
}
assert.equal(slots.size, 44);
const rows = [];
sheet.eachRow(row => {
  const hour = row.getCell(2).value;
  if (!hours.includes(hour)) return;
  const cell = row.getCell(1);
  const date = cell.result ?? cell.value; // ExcelJS reads the saved result of shared date formulas.
  assert.ok(date instanceof Date, 'Missing date in ' + cell.address);
  const key = date.toISOString().slice(0, 10) + ' ' + hour;
  if (slots.has(key)) rows.push([key, row]);
});
assert.deepEqual(new Set(rows.map(([key]) => key)), slots);
assert.equal(rows.length, slots.size, 'Duplicate weekday lunch hour');

const weekdays = rows.length / hours.length;
const points = labels.map(label => {
  const column = headers.indexOf(label);
  const total = rows.reduce((sum, [, row]) => {
    const cell = row.getCell(column);
    assert.ok(Number.isSafeInteger(cell.value) && cell.value >= 0, 'Invalid count in ' + cell.address);
    return sum + cell.value;
  }, 0);
  assert.equal(total, expected[label], label);
  return { label, total, mean: Math.round(total / weekdays) };
}).sort((a, b) => b.mean - a.mean);
console.log(`October 2026, noon-2pm: ${rows.length} hours over ${weekdays} weekdays including holidays`);
console.table(points);
assert.deepEqual(pacificSignals.auckland.demand.points, points.map(({ label, mean }) => ({ label, value: mean })));
