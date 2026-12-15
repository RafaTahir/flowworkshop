import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { householdBudgetSheet } from '../src/features/cities/householdBudgetSheet.ts';
import { householdBudgets } from '../src/features/cities/marketSignals/householdBudgets.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

test('Spending adds a printable, editable budget with its own source and a separately published total', async () => {
  for (const { id } of releasedCities) {
    const data = householdBudgets[id];
    const omitted = cityDataWorkbook(id, ['demand', 'competition']);
    assert.ok(!omitted.sheets.some(tab => tab.name === 'Household budget'), id);
    assert.ok(!omitted.sheets.at(-1).rows.some(([topic]) => topic === 'Household budget'), id);

    const report = cityDataWorkbook(id, ['spending', 'spending']);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await buildSelectionWorkbook(report));
    assert.deepEqual(book.worksheets.map(s => s.name), ['Spending', 'Household budget', 'Sources'], id);

    const sheet = book.getWorksheet('Household budget');
    const last = 5 + data.items.length;
    const total = last + 2;
    for (const term of [data.currency, data.unit, data.interval]) assert.ok(sheet.getCell('A2').text.includes(term), id);
    for (const term of [data.scope, data.period, data.note]) assert.ok(sheet.getCell('A3').text.includes(term), id);
    assert.equal(sheet.getCell('F1').hyperlink, report.customizeUrl);
    assert.equal(sheet.pageSetup.fitToHeight, 1);
    assert.equal(sheet.autoFilter, 'A5:F' + last);
    assert.equal(sheet.getRow(last + 1).actualCellCount, 0, 'Leave a spacer outside the filter');
    assert.equal(sheet.getCell('B' + total).value, data.total);
    assert.equal(sheet.getCell('A' + total).hyperlink, data.source.url);
    const sourceRows = book.getWorksheet('Sources').getColumn('B').values;
    assert.ok(sourceRows.some(cell => cell?.hyperlink === data.source.url && cell.text === data.source.title), id);
    const bar = sheet.conditionalFormattings[0];
    assert.equal(bar.ref, 'C6:C' + last);
    assert.deepEqual(bar.rules[0].cfvo, [{ type: 'num', value: 0 }, { type: 'num', value: 1 }]);

    for (const [i, { label, value }] of data.items.entries()) {
      const row = 6 + i;
      assert.equal(sheet.getCell('A' + row).text, label);
      const amount = sheet.getCell('B' + row);
      const share = sheet.getCell('C' + row);
      const gap = sheet.getCell('E' + row);
      assert.equal(share.numFmt, '0.0#%');
      for (const column of ['D', 'F']) {
        assert.equal(sheet.getCell(column + row).value, null);
        assert.equal(sheet.getCell(column + row).fill.fgColor.argb, 'FFFFF1CC');
      }
      assert.equal(gap.result, '—');
      assert.ok(gap.formula.startsWith(`IFERROR(IF(ISBLANK(D${row}),"—",`));
      assert.ok(gap.formula.includes(`ISNUMBER(D${row}),D${row}>=0`));
      if (data.sharesOnly) {
        assert.equal(amount.value, 'Share only');
        assert.equal(share.value, value / 100);
        assert.equal(sheet.getCell('D' + row).numFmt, '0.00%');
        assert.ok(gap.formula.includes(`ROUND((D${row}-C${row})*100,2)`));
        assert.ok(!gap.formula.includes('B' + row));
        assert.ok(gap.numFmt.includes('" pp"'));
      } else {
        assert.equal(amount.value, value);
        assert.equal(share.result, value / data.total);
        assert.ok(share.formula.includes(`B${row}/$B$${total}`));
        assert.ok(share.formula.includes(`$B$${total}>0`));
        assert.ok(share.formula.includes(`B${row}<=$B$${total}`));
        assert.ok(gap.formula.includes(`ROUND(D${row}-B${row},2)`));
        assert.ok(gap.formula.includes(`ROUND(D${row},2)=D${row}`));
      }
    }
  }
});

test('percentage-only comparisons guard the whole observed split and keep references stable when reordered', () => {
  const data = householdBudgets.manila;
  assert.ok(data.sharesOnly);
  const items = [...data.items].reverse();
  const sheet = householdBudgetSheet({ ...data, items });
  const range = '$D$6:$D$' + (5 + items.length);
  for (const [i, item] of items.entries()) {
    const [label, , share, , gap] = sheet.rows[i];
    const row = 6 + i;
    assert.equal(label, item.label);
    assert.equal(share, item.value / 100);
    assert.ok(gap.formula.includes(`D${row}<=1`));
    assert.ok(gap.formula.includes(`ROUND(D${row},4)=D${row}`));
    assert.ok(gap.formula.includes(`COUNT(${range})=COUNTA(${range})`));
    assert.ok(gap.formula.includes(`MIN(${range})>=0`));
    assert.ok(gap.formula.includes(`ROUND(SUM(${range}),4)<=1`));
    assert.ok(gap.formula.includes(`D${row}-C${row}`));
  }
});
