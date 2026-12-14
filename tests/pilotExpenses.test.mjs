import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';
import { estimateExpenses, expenseFields, expenseLimits, initialPilotExpenses } from '../src/features/entry/pilotExpenses.ts';
import { investingBenchmarksWorkbook, pilotExpensesWorkbook } from '../src/features/entry/investingBenchmarksWorkbook.ts';

const example = Object.freeze({ price: 0.29, subscribers: 3, fees: 0.07, data: 0.1, infrastructure: 0.2, acquisition: 0.51 });
const zero = { price: 5, subscribers: 0, fees: 0, data: 0, infrastructure: 0, acquisition: 0 };
const empty = { billings: null, expenses: null, remaining: null };

test('the six assumptions share the original workbook defaults, order and input limits', () => {
  assert.deepEqual(initialPilotExpenses, { price: 5 });
  assert.ok(Object.isFrozen(initialPilotExpenses));
  assert.deepEqual(expenseFields.map(field => field.key), Object.keys(example));
  const full = investingBenchmarksWorkbook();
  assert.equal(full.sheets.length, 17);
  const sheet = full.sheets.find(item => item.name === 'Pilot expenses');
  assert.deepEqual(pilotExpensesWorkbook(initialPilotExpenses).sheets, [sheet]);
  expenseFields.forEach(({ key, label, hint }, index) => {
    assert.deepEqual(sheet.rows[index], [label, initialPilotExpenses[key] ?? null, hint]);
    assert.deepEqual(expenseLimits(key), {
      min: key === 'price' ? '0.01' : '0', max: '1000000000', step: key === 'subscribers' ? '1' : '0.01',
    });
  });
});

test('monthly totals use whole cents and preserve zero, negative balances and unknown inputs', () => {
  assert.deepEqual(estimateExpenses(example), { status: 'ready', billings: 0.87, expenses: 0.88, remaining: -0.01 });
  assert.deepEqual(estimateExpenses(zero), { status: 'ready', billings: 0, expenses: 0, remaining: 0 });
  assert.deepEqual(estimateExpenses({ ...zero, price: 0.01, subscribers: 1e9, fees: 1e9 }),
    { status: 'ready', billings: 1e7, expenses: 1e9, remaining: -990000000 });
  for (const { key } of expenseFields) {
    assert.deepEqual(estimateExpenses({ ...zero, [key]: undefined }), { status: 'incomplete', ...empty });
  }
});

test('invalid entries take priority over missing fields, including totals beyond Excel precision', () => {
  for (const bad of [{ price: 0 }, { subscribers: 0.5 }, { price: 10000, subscribers: 1e9 },
    ...expenseFields.flatMap(({ key }) => [-1, 0.005, 1e9 + 1, NaN, Infinity, '1'].map(value => ({ [key]: value })))]) {
    for (const inputs of [bad, { ...example, ...bad }]) {
      assert.deepEqual(estimateExpenses(inputs), { status: 'invalid', ...empty });
    }
  }
});

test('custom Excel keeps editable numbers and sort-safe formulas with accurate cached totals', async () => {
  const original = pilotExpensesWorkbook(initialPilotExpenses).sheets[0];
  for (const [inputs, results] of [[example, [0.87, 0.88, -0.01]], [zero, [0, 0, 0]],
    [{ ...zero, price: undefined }, Array(3).fill('Unknown')], [{ ...zero, subscribers: 2.5 }, Array(3).fill('Check inputs')]]) {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await buildSelectionWorkbook(pilotExpensesWorkbook(inputs)));
    assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Pilot expenses']);
    const sheet = book.worksheets[0];
    assert.equal(sheet.autoFilter, 'A5:C11');
    expenseFields.forEach(({ key }, i) => {
      const cell = sheet.getCell('B' + (6 + i));
      assert.equal(cell.value, inputs[key] ?? null);
      assert.equal(cell.fill.fgColor.argb, 'FFFFF1CC');
    });
    results.forEach((result, i) => {
      const cell = sheet.getCell('B' + (16 + i));
      assert.equal(cell.formula, original.summary.rows[i][1].formula);
      assert.equal(cell.result, result);
    });
  }
});
