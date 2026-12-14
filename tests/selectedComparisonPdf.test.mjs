import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { comparisonResearch, comparisonTopics } from '../src/features/commerce/comparisonResearch.ts';
import { buildComparisonPdf, buildSelectedComparisonPdf } from '../src/features/commerce/comparisonPdf.ts';

const normalize = text => text.normalize('NFC').replace(/[\u2010-\u2015]/g, '-').replace(/\s/g, '')
  .replaceAll('₹', 'INR').replaceAll('₱', 'PHP').replaceAll('₦', 'NGN');
const destinations = page => [...page[2].matchAll(/\/Dest \[(\d+) 0 R \/XYZ/g)].map(match => match[1]);
const urls = page => [...page[2].matchAll(/\/URI \(((?:\\.|[^)\\])*)\)/g)].map(match => match[1].replace(/\\([()\\])/g, '$1'));

function read(draw) {
  // Capture labels by printed page before jsPDF encodes the embedded typeface.
  const printed = [];
  jsPDF.API.events.push(['preProcessText', function (event) {
    const index = this.internal.getCurrentPageInfo().pageNumber - 1;
    (printed[index] ??= []).push(...event.text);
  }]);
  let pdf;
  try { pdf = Buffer.from(draw()).toString('latin1'); }
  finally { jsPDF.API.events.pop(); }
  assert.ok(pdf.startsWith('%PDF-'));
  const pages = [...pdf.matchAll(/(\d+) 0 obj\s*<<\s*\/Type \/Page\b([\s\S]+?)endobj/g)];
  const bookmarks = [...pdf.matchAll(/\/Title \(([^)]*)\)\s*\/Parent \d+ 0 R[^>]+?\/Dest \[(\d+) 0 R/g)];
  return { pages, bookmarks, text: printed.map(lines => normalize(lines.join(' '))) };
}

function check(first, second, topics) {
  const comparisons = topics.map(key => comparisonResearch({ first, second }, key));
  const { pages, bookmarks, text } = read(() => buildSelectedComparisonPdf(comparisons));
  // Each chapter fits one sheet except competitors, with one sheet per city.
  assert.equal(pages.length, 1 + topics.length + Number(topics.includes('competitors')));
  assert.ok(text[0].includes(normalize(comparisons[0].cities.map(city => city.name).join(' and '))));
  assert.deepEqual(bookmarks.map(entry => entry[1]), comparisons.map(item => item.label));
  assert.deepEqual(destinations(pages[0]), bookmarks.map(entry => entry[2]));
  for (const page of pages.slice(1)) assert.deepEqual(destinations(page), [pages[0][1]]);
  assert.deepEqual(new Set(pages.flatMap(urls)), new Set(comparisons.flatMap(item =>
    item.cities.flatMap(city => city.sources.map(source => source.url)))));

  let start = 1;
  for (const [index, { label, topic, note, cities }] of comparisons.entries()) {
    assert.equal(bookmarks[index][2], pages[start][1], label);
    assert.ok(text[start].includes(normalize(note)), note);
    for (const [i, city] of cities.entries()) {
      const page = start + (topic === 'competitors' ? i : 0);
      const { name, series, finding, rivals, pilot } = city;
      const expected = [name, city.focus, finding?.title, finding?.detail, finding?.period, finding?.scope,
        pilot?.hypothesis, pilot?.test, ...rivals?.flatMap(r => [r.name, r.offer, r.channel, r.scope]) ?? []];
      if (series) {
        expected.push(series.title, series.scope, series.period, series.unit);
        if (series.insight) expected.push(series.insight.printDisplay ?? series.insight.display, series.insight.label);
        if (series.scaleMax) expected.push('scale to ' + series.scaleMax.toLocaleString('en-US'));
        for (const point of series.points) expected.push(point.label, point.value.toLocaleString('en-US', { maximumFractionDigits: 4 }));
        assert.ok(text[topic === 'demographics' ? 0 : page].includes(normalize(series.note)));
      }
      for (const item of expected.filter(Boolean)) assert.ok(text[page].includes(normalize(item)), name + ' missing ' + item);
      const local = topic === 'demographics' ? finding.sources : city.sources;
      for (const { url } of local) assert.ok(urls(pages[page]).includes(url), name + ' missing ' + url);
    }
    start += topic === 'competitors' ? 2 : 1;
  }
}

test('one topic keeps the original PDF and an empty selection is rejected', () => {
  const item = comparisonResearch({ first: 'auckland', second: 'manila' }, 'demand');
  assert.deepEqual(read(() => buildSelectedComparisonPdf([item])).text, read(() => buildComparisonPdf(item)).text);
  assert.throws(() => buildSelectedComparisonPdf([]), RangeError);
});

test('two selected topics keep the requested order and only their sources', () => {
  check('london', 'mumbai', ['spending', 'demand']);
  check('ho-chi-minh-city', 'auckland', ['regulations', 'demographics']);
});

test('a full comparison keeps even long tables, explanations and citations in their chapters', () => {
  const topics = comparisonTopics.map(item => item.key);
  check('manila', 'auckland', topics);
  check('auckland', 'shanghai', topics);
  check('shanghai', 'jakarta', topics.reverse());
});
