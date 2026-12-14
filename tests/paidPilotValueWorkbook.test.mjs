import assert from 'node:assert/strict';
import { test } from 'node:test';
import ExcelJS from 'exceljs';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';
import { paidValueLabels, paidValueNote } from '../src/features/pilot/paidPilotValue.ts';
import { paidPilotWorkbook } from '../src/features/pilot/pilotWorkbooks.ts';

function estimates(A) {
  return paidPilotWorkbook({ A, B: {} }).sheets[1].rows.slice(3).map(row => row[1].result);
}

test('public estimates use entered prices and preserve zero, missing and negative net amounts', () => {
  const unknown = 'Unknown';
  assert.deepEqual(estimates({ paid: 2, renewed: 1, spend: 3 }), [unknown, unknown, unknown]);
  assert.deepEqual(estimates({ price: 0, paid: 0, spend: 0 }), [0, unknown, unknown]);
  assert.deepEqual(estimates({ price: 0, paid: 0, renewed: 0, spend: 0 }), [0, 0, 0]);
  assert.deepEqual(estimates({ price: 1.75, renewed: 2, spend: 1 }), [unknown, 3.5, unknown]);
  assert.deepEqual(estimates({ price: 4.21, paid: 3, renewed: 1 }), [12.63, 4.21, unknown]);
  assert.deepEqual(estimates({ price: 0.29, paid: 3, renewed: 2, spend: 1.46 }), [0.87, 0.58, -0.01]);
  const limit = 9_999_999_999_999.99;
  assert.deepEqual(estimates({ price: 997_307_270.37, paid: 10027, renewed: 0, spend: 0 }), [limit, 0, limit]);
});

test('all three estimates flag impossible counts, invalid amounts and individual or combined overflow', () => {
  for (const cohort of [
    { price: 0, paid: 1 }, { price: 0, renewed: 1 }, { price: 2, paid: 1.5 },
    { price: 4, qualified: 1, renewed: 2 }, { price: 1.001 }, { price: 1, spend: 0.123 },
    { price: -1 }, { price: 1, paid: 1, spend: -1 }, { price: 1, paid: 1_000_000_001 },
    { price: 1_000_000_000, paid: 10000 }, { price: 1_000_000_000, renewed: 10000 },
    { price: 1_000_000_000, paid: 5000, renewed: 5000, spend: 1 },
  ]) assert.deepEqual(estimates(cohort), Array(3).fill('Check inputs'), JSON.stringify(cohort));
});

test('Excel uses sortable cohort labels, live whole-cent USD estimates and rate-only bars', async () => {
  const report = paidPilotWorkbook({
    A: { price: 3.25, qualified: 24, paid: 6, spend: 24.77, eligible: 5, renewed: 2 },
    B: { price: 8.99, paid: 2, renewed: 0 },
  }, 'queens');
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(report));
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Cohort inputs', 'Calculated measures']);
  const [inputs, results] = book.worksheets;
  assert.equal(inputs.autoFilter, 'A5:C13');
  assert.match(results.getCell('A3').text, /estimate subscription value in USD/);
  assert.ok(results.getCell('A3').text.includes(paidValueNote));
  assert.deepEqual(results.conditionalFormattings.map(rule => rule.ref), ['B6:C6', 'B8:C8']);
  assert.deepEqual([9, 10, 11].map(row => results.getCell('A' + row).text),
    [paidValueLabels.first, paidValueLabels.second, paidValueLabels.afterSpend]);
  for (const [column, expected] of [['B', [19.5, 6.5, 1.23]], ['C', [17.98, 0, 'Unknown']]]) {
    const ref = row => `INDEX('Cohort inputs'!$${column}$6:$${column}$13,MATCH("${inputs.getCell('A' + row).text}",'Cohort inputs'!$A$6:$A$13,0))`;
    const [price, paid, spend, renewed] = [6, 8, 9, 11].map(ref);
    const cents = `ROUND(${price}*100,0)`;
    const payments = `SUM(${paid},${renewed})`;
    for (const row of [9, 10, 11]) {
      const { formula, result, numFmt } = results.getCell(column + row);
      assert.equal(result, expected[row - 9]);
      assert.equal(numFmt, '"$"#,##0.00');
      assert.ok(formula.length < 8192 && formula.includes(`'Cohort inputs'!$${column}$15="OK"`));
      assert.ok(formula.includes(`AND(${price}=0,${payments}>0)`));
      assert.ok(formula.includes(`${cents}*${payments}>999999999999999`));
      for (const item of [price, ...(row === 11 ? [paid, renewed, spend] : [row === 9 ? paid : renewed])]) {
        assert.ok(formula.includes(`ISBLANK(${item})`));
      }
      assert.ok(formula.includes(row === 11
        ? `(${cents}*${payments}-ROUND(${spend}*100,0))/100` : `${cents}*${row === 9 ? paid : renewed}/100`));
    }
  }
});
