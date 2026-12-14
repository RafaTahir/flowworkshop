import assert from 'node:assert/strict';
import test from 'node:test';
import { read, utils } from 'xlsx';
import { serializeCsv } from '../src/lib/serializeCsv.ts';

test('CSV preserves selected column order, numeric signs, booleans and blank cells', () => {
  const columns = ['price', 'change', 'active', 'notes', 'missing'];
  const rows = [
    { change: -4.75, price: 0, active: false, notes: null, other: 'omit' },
    { price: 12.5, change: 0, active: true, notes: '', missing: undefined },
  ];
  assert.equal(serializeCsv(columns, rows),
    '"price","change","active","notes","missing"\r\n0,-4.75,false,,\r\n12.5,0,true,"",\r\n');
  assert.equal(serializeCsv([], []), '');
  assert.equal(serializeCsv(['a'], []), '"a"\r\n');
  assert.equal(serializeCsv(['toString', '__proto__'], [{}]), '"toString","__proto__"\r\n,\r\n');
});

test('CSV round-trips quoted headers, multilingual text, multiline cells and nested JSON', () => {
  const columns = ['price, USD', 'A "quoted" label', '詳細', 'values'];
  const nested = { data: ['a,b', 'quoted "text"', 0, false, null] };
  const values = ['博多, 日本', 'She said "yes"\nمرحباً', nested, ['a', 'b']];
  const row = Object.fromEntries(columns.map((column, i) => [column, values[i]]));
  const csv = serializeCsv(columns, [row]);
  const book = read(Buffer.from('\uFEFF' + csv), { type: 'buffer', raw: true });
  assert.deepEqual(utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { header: 1 }), [
    columns, [values[0], values[1], JSON.stringify(nested), JSON.stringify(values[3])],
  ]);
  assert.equal(serializeCsv(['a\r\nb'], [{ 'a\r\nb': 'x\ry' }]), '"a\r\nb"\r\n"x\ry"\r\n');
});

test('CSV neutralizes formula-like strings in headers and values without changing negative numbers', () => {
  for (const text of ['=1+2', '+1', '-4.75', '@name', ' \t=2', '\r\n +3', '\u200B-2', '＝1', '＋2', '－3', '＠x']) {
    const csv = serializeCsv([text, 'numeric'], [{ [text]: text, numeric: -4.75 }]);
    assert.equal(csv, `"'${text}","numeric"\r\n"'${text}",-4.75\r\n`);
  }
  const csv = serializeCsv(['=1+2', 'note'], [{ '=1+2': '=1+2', note: 'a",=1+2,"b' }]);
  const book = read(csv, { type: 'string' });
  const sheet = book.Sheets[book.SheetNames[0]];
  assert.equal(sheet['!ref'], 'A1:B2');
  assert.equal(sheet.A1.f, undefined);
  assert.equal(sheet.A2.f, undefined);
  assert.equal(sheet.B2.v, 'a",=1+2,"b');
});
