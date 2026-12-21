import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { comparisonPdf } from '../src/features/cities/localMarkets/comparisonPdf.ts';
import {
  localNumber, localSources, markets, nearbyNote, nearbySeries, observations,
} from '../src/features/cities/localMarkets/data.ts';

const normalize = str => str.normalize('NFC').replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, '');
const url = 'https://flowworkshop.vercel.app/cities/new-york?areas=soho--chinatown#market-map';

async function read(city, first, second) {
  // Capture positions before jsPDF encodes glyphs into the embedded font.
  const text = [];
  const boxes = [];
  jsPDF.API.events.push(['preProcessText', function (event) {
    const page = this.internal.getCurrentPageInfo().pageNumber;
    const size = this.getFontSize() / this.internal.scaleFactor;
    for (const [n, line] of event.text.entries()) {
      const w = this.getTextWidth(line);
      const left = event.x - ({ right: w, center: w / 2 }[event.options.align] ?? 0);
      const bottom = event.y + n * size * (event.options.lineHeightFactor ?? 1.15);
      boxes.push({ line, page, left, right: left + w, bottom, top: bottom - size * .8 });
      text.push(line);
    }
  }]);
  let file;
  try {
    file = Buffer.from(await comparisonPdf(city, first, second, url)).toString('latin1');
  } finally {
    jsPDF.API.events.pop();
  }
  assert.ok(file.startsWith('%PDF-'));
  const pages = file.match(/\/Type \/Page\b/g);
  assert.equal(pages.length, 2, city);
  assert.ok(boxes.length > 20, city);
  for (const [i, box] of boxes.entries()) {
    const { line, left, right, top, bottom, page } = box;
    assert.ok(left >= 16.9 && right <= 193.1 && top > 0 && bottom <= 287.1, city + ' outside page ' + line);
    for (const other of boxes.slice(0, i)) {
      if (page !== other.page || top >= other.bottom || other.top >= bottom) continue;
      assert.ok(right <= other.left || other.right <= left, city + ' overlap ' + line + ' / ' + other.line);
    }
  }
  const urls = [...file.matchAll(/\/URI \(((?:\\.|[^)\\])*)\)/g)]
    .map(m => m[1].replace(/\\([()\\])/g, '$1'));
  assert.deepEqual(new Set(urls), new Set([url, ...localSources(city).map(s => s.url)]), city);
  return normalize(text.join(' '));
}

test('the two-page report keeps the chosen pair, dates, caveats and sources in every market', async () => {
  for (const [city, data] of Object.entries(markets)) {
    const series = [...observations(data), ...nearbySeries(city)];
    // Exercise the most verbose scopes and table cells in each market.
    const sorted = data.places.map(([label, , , scope], i) => ({
      i, length: label.length + scope.length + series.reduce((sum, s) => sum + (s.qualifiers?.[i]?.length ?? 0), 0),
    })).sort((a, b) => b.length - a.length);
    const pair = [sorted[0].i, sorted[1].i];
    const result = await read(city, ...pair);
    const [a, b] = pair.map(i => normalize(data.places[i][0]));
    assert.ok(result.indexOf(a) < result.indexOf(b), city);
    const expected = ['Businesses within 350 m', nearbyNote, ...pair.map(i => data.places[i][3])];
    for (const s of series) {
      expected.push(s.label, s.unit, s.period, s.note);
      for (const i of pair) {
        expected.push(s.values[i] === null ? 'Unavailable' : localNumber(s.values[i]), s.qualifiers?.[i]);
      }
    }
    for (const item of expected.filter(Boolean)) assert.ok(result.includes(normalize(item)), city + ' missing ' + item);
  }
});

test('unavailable observations stay distinct from zero and pair order is preserved', async () => {
  const pair = await read('new-york', 2, 0);
  assert.ok(pair.indexOf('SoHo') < pair.indexOf('Chinatown'));
  assert.ok(pair.includes('Unavailable'));
  assert.ok(pair.includes('2,360'));
  assert.ok(pair.includes('2,511'));
  for (const args of [[0, 0], [-1, 1], [0, .5], [0, 100]]) {
    await assert.rejects(comparisonPdf('new-york', ...args, url), RangeError);
  }
});
