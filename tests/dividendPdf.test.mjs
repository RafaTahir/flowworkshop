import assert from 'node:assert/strict';
import test from 'node:test';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { dividendPdf } from '../src/features/nyc/dividendPdf.ts';
import { dividendCity, dividendNotes, dividendSources } from '../src/features/nyc/dividendReturns.ts';

for (const { id, name } of [{ id: undefined, name: dividendCity.name }, ...boroughGeography]) {
  test(name + ' dividend chart fits one page and links the IRS workbook and methodology', () => {
    const pdf = Buffer.from(dividendPdf(id)).toString('latin1');
    assert.ok(pdf.startsWith('%PDF-'));
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1);
    assert.ok(pdf.includes('/Title (' + dividendNotes.title + ')'));
    assert.ok(pdf.includes('/Subject (' + name + ' · Investing research)'));
    const urls = [...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]);
    assert.deepEqual(urls, dividendSources.map(source => source.url));
  });
}
