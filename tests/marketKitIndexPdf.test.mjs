import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { cityHubPath, releasedCities } from '../src/data/cityReleases.ts';
import { marketRegions } from '../src/data/marketRegions.ts';
import { marketKitIndexPdf } from '../src/features/entry/marketKitIndexPdf.ts';

function readIndex(region) {
  const printed = [];
  jsPDF.API.events.push(['preProcessText', event => printed.push(...event.text)]);
  try {
    const pdf = Buffer.from(marketKitIndexPdf(region)).toString('latin1');
    const links = [...pdf.matchAll(/\/URI \(([^)]+)\)/g)].map(match => match[1]);
    return { pages: pdf.match(/\/Type \/Page\b/g)?.length, links, text: printed.join(' ').replace(/\s+/g, ' ') };
  } finally { jsPDF.API.events.pop(); }
}

for (const region of marketRegions) {
  test(region.name + ' kit has one page, all filenames and only the included online guides', () => {
    const { pages, links, text } = readIndex(region);
    assert.equal(pages, 1);
    assert.ok(text.includes(region.name + ' market kit'));
    for (const file of [
      '01 Market brief.pdf', '02 Market tracker.xlsx', '01 City guide.pdf', '02 City data.xlsx',
      '03 Test an offer.pdf', '04 Test results.xlsx', '05 Launch plan.pdf', '06 Launch tracker.xlsx',
    ]) assert.ok(text.includes(file), file);
    assert.match(text, /gold cells/);
    assert.match(text, /Opportunities sheet/);
    assert.match(text, /Opportunities folder/);
    assert.match(text, /dates, areas/);
    assert.match(text, /currencies/);
    assert.deepEqual(links, region.ids.map(id => 'https://flowworkshop.vercel.app' + cityHubPath(id)));
    for (const city of releasedCities) {
      if (region.ids.includes(city.id)) assert.ok(text.includes(city.name), city.name);
    }
  });
}

test('a kit cannot claim a region with missing, reordered or duplicate cities', () => {
  const world = marketRegions.find(region => region.name === 'World');
  for (const ids of [world.ids.slice(1), [...world.ids].reverse(), world.ids.map(() => world.ids[0])]) {
    assert.throws(() => marketKitIndexPdf({ ...world, ids }), RangeError);
  }
});
