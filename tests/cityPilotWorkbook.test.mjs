import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { cityPilotMeasures } from '../src/features/cities/cityPilotMeasures.ts';
import { comparisonResearch } from '../src/features/commerce/comparisonResearch.ts';
import { comparisonWorkbook } from '../src/features/commerce/comparisonWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';

const single = id => cityDataWorkbook(id, ['opportunity']).sheets;
const pair = (first, second) => comparisonWorkbook(comparisonResearch({ first, second }, 'opportunity'));

test('Jakarta compares the same breakfast offers in standalone and paired workbooks', () => {
  const offers = ['Room only', 'With breakfast', 'Room only', 'With breakfast'];
  const standalone = single('jakarta')[0];
  const comparison = pair('jakarta', 'singapore').sheets.find(sheet => sheet.title?.endsWith('· IDR'));
  for (const sheet of [standalone, comparison]) {
    assert.deepEqual(sheet.rows.map(row => row[1]), offers);
    assert.equal(sheet.columns[8], 'Direct costs');
    assert.equal(sheet.columns[10], 'Contribution per inquiry');
  }
});

test('the walks compare one variable at a time in each city’s currency', () => {
  const paired = pair('cape-town', 'kuala-lumpur');
  for (const [index, id, a, b, unit, currency] of [
    [1, 'cape-town', 'Hotel lobby', 'City meeting point', 'hotel referral', 'ZAR'],
    [2, 'kuala-lumpur', '10 am departure', '3 pm departure', 'invitation', 'MYR'],
  ]) {
    for (const sheet of [single(id)[0], paired.sheets[index]]) {
      assert.deepEqual(sheet.rows.map(row => row[1]), [a, b, a, b]);
      assert.equal(sheet.columns[5], 'Attendees');
      assert.equal(sheet.columns[10], 'Contribution per ' + unit);
      assert.ok(sheet.title.endsWith(currency));
    }
  }
});

test('each city measures conversion separately from volume and contribution in local currency', () => {
  assert.deepEqual(Object.keys(cityPilotMeasures).sort(), releasedCities.map(c => c.id).sort());
  for (const { id } of releasedCities) {
    const sheets = single(id);
    assert.deepEqual(sheets.map(s => s.name), ['Opportunity', 'Sources']);
    const { reached, converted, quantity, currency, unit, setup } = cityPilotMeasures[id];
    const { title, columns, rows, editableColumns, numberFormats } = sheets[0];
    const hourly = id === 'toronto' || id === 'berlin';
    const rate = hourly ? 11 : 10;
    assert.deepEqual([columns[2], columns[3], columns[5]], [reached, converted, quantity], id);
    assert.equal(columns[6], id === 'auckland' ? 'Paid pickups per 100 offers' : quantity + ' per ' + unit, id);
    assert.equal(columns[rate], 'Contribution per ' + (hourly ? 'guide hour' : unit), id);
    assert.ok(title.endsWith(currency), id);
    const amount = ['JPY', 'KRW', 'VND'].includes(currency) ? '#,##0;[Red](#,##0);0' : '#,##0.00;[Red](#,##0.00);0.00';
    for (const col of [7, 8, 9, rate]) assert.equal(numberFormats[col], amount, id);
    assert.equal(numberFormats[6], '#,##0.00');
    assert.deepEqual(sheets[0].wholeCountColumns, [2, 3, 5], id);
    assert.deepEqual(rows.map(row => row[0]), ['A', 'B', 'A repeat', 'B repeat']);
    assert.equal(new Set(setup).size, 2, id);
    assert.ok(setup.every(label => label.trim()), id);
    assert.deepEqual(rows.map(row => row[1]), [...setup, ...setup], id);
    assert.equal(numberFormats[4], '0.0%');
    assert.deepEqual(editableColumns, [1, 2, 3, 5, 7, 8, ...(hourly ? [10] : []), rate + 1]);
    for (const [i, row] of rows.entries()) {
      const n = i + 6;
      const checks = [[4, 'D' + n + '/C' + n], [6, 'F' + n + '/C' + n],
        [9, 'H' + n + '-I' + n], [rate, 'J' + n + (hourly ? '/K' : '/C') + n]];
      for (const [index, expression] of checks) {
        const { formula } = row[index];
        assert.ok(formula.includes(expression), id + ' · ' + formula);
        assert.match(formula, /^IFERROR\(.*"".*Check/);
      }
      assert.ok(row[4].formula.includes(`D${n}>C${n}`));
      assert.ok(!row[6].formula.includes(`F${n}>C${n}`), 'Seats or nights may exceed the number of bookings');
      assert.equal(row[6].formula.includes('*100'), id === 'auckland', id);
      assert.ok(row[9].formula.includes(`I${n}<0`));
      assert.ok(row[rate].formula.includes((hourly ? 'K' : 'C') + n + '<=0'));
      if (hourly) assert.equal(row[10], null);
    }
  }
});

test('all ordered pilot comparisons preserve each city’s worksheet and units', () => {
  const local = new Map(releasedCities.map(({ id }) => [id, single(id)[0]]));
  let pairs = 0;
  for (const a of releasedCities) for (const b of releasedCities) {
    if (a.id === b.id) continue;
    const { sheets } = pair(a.id, b.id);
    assert.deepEqual(sheets.map(s => s.name), ['Pilot ideas', a.name, b.name, 'Sources']);
    assert.deepEqual(sheets[1], { ...local.get(a.id), name: a.name }, a.name);
    assert.deepEqual(sheets[2], { ...local.get(b.id), name: b.name }, b.name);
    pairs++;
  }
  assert.equal(pairs, 552);
});

test('Excel keeps Manila groups and Toronto guide hours distinct', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(pair('manila', 'toronto')));
  const manila = book.getWorksheet('Manila');
  const toronto = book.getWorksheet('Toronto');
  assert.equal(manila.getCell('C5').text, 'Groups invited');
  assert.equal(manila.getCell('F5').text, 'Attendees');
  assert.equal(toronto.getCell('B6').value, 'Short route');
  assert.match(toronto.getCell('K5').text, /guide hours/i);
  assert.equal(toronto.getCell('K6').numFmt, '#,##0.00');
  assert.equal(toronto.getCell('K6').fill.fgColor.argb, 'FFFFF1CC');
  for (const sheet of [manila, toronto]) {
    for (const address of ['C6', 'D7', 'F9']) {
      const validation = sheet.getCell(address).dataValidation;
      assert.equal(validation.type, 'whole');
      assert.equal(validation.operator, 'greaterThanOrEqual');
      assert.deepEqual(validation.formulae, [0]);
      assert.equal(validation.showErrorMessage, true);
    }
    assert.equal(sheet.getCell('I6').dataValidation, undefined);
    for (const [row, id] of [[14, 'A'], [15, 'B']]) {
      // Excel otherwise inserts @ into IFERROR(range), replacing the four rows with one value.
      for (const col of ['B', 'C', 'D', 'F', 'H', 'I', ...(sheet === manila ? ['L'] : ['K', 'M'])]) {
        const value = sheet.getCell(col + row).value;
        assert.equal(value.shareType, 'array');
        assert.equal(value.ref, col + row);
      }
      const count = sheet.getCell('B' + row).formula;
      assert.doesNotMatch(count, /LEFT\(/);
      assert.ok(count.includes('COUNTIF($A$6:$A$9,"' + id + '")=1'));
      assert.ok(count.includes('COUNTIF($A$6:$A$9,"' + id + ' repeat")=1'));
      assert.match(count, /Check labels/);
      assert.ok(sheet.getCell('D' + row).formula.includes('IFERROR($D$6:$D$9,0)'));
      assert.match(sheet.getCell((sheet === manila ? 'L' : 'M') + row).formula, /Restore test labels/);
    }
    const contribution = sheet === manila ? 'K9' : 'L9';
    assert.equal(sheet.conditionalFormattings[0].ref, 'E6:E9');
    assert.equal(sheet.conditionalFormattings[1].ref, 'E14:E15');
    assert.equal(sheet.autoFilter, 'A5:' + (sheet === manila ? 'L' : 'M') + '9');
    assert.match(sheet.getCell('B14').formula, /ISNUMBER\(\$E\$6:\$E\$9\)/);
    assert.ok(sheet.getCell('B14').formula.includes(sheet === manila ? '$K$6:$K$9' : '$L$6:$L$9'));
    assert.match(sheet.getCell('C14').formula, /SUMPRODUCT.*\$C\$6:\$C\$9/);
    assert.match(sheet.getCell('E14').formula, /D14\/C14/);
    assert.match(sheet.getCell('E15').formula, /D15\/C15/);
    assert.deepEqual(sheet.conditionalFormattings[0].rules[0].cfvo.map(stop => stop.value), [0, 1]);
    assert.equal(sheet.getCell('E9').numFmt, '0.0%');
    assert.equal(sheet.getCell('H9').fill.fgColor.argb, 'FFFFF1CC');
    assert.equal(sheet.getCell(contribution).numFmt, sheet.getCell('J9').numFmt);
    assert.match(sheet.getCell(contribution).formula, sheet === manila ? /J9\/C9/ : /J9\/K9/);
  }
});
