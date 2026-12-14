import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { releasedCities } from '../src/data/cityReleases.ts';
import { businessLabel } from '../src/features/cities/businessCatalog.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { buildSectorPdf } from '../src/features/cities/sectorPdf.ts';

const normalize = text => text.replace(/[\u2010-\u2015]/g, '-').replace(/₹/g, 'INR')
  .replace(/₱/g, 'PHP').replace(/₦/g, 'NGN').replace(/\s/g, '');
const links = page => [...page[2].matchAll(/\/Dest \[(\d+) 0 R \/XYZ/g)].map(link => link[1]);

function verify(business, ids) {
  // Attribute the text to its printed page before jsPDF encodes the embedded font.
  const text = [];
  jsPDF.API.events.push(['preProcessText', function (event) {
    const index = this.internal.getCurrentPageInfo().pageNumber - 1;
    (text[index] ??= []).push(...event.text);
  }]);
  let body;
  try {
    const bytes = buildSectorPdf(business, ids);
    assert.ok(bytes instanceof Uint8Array);
    body = Buffer.from(bytes).toString('latin1');
  } finally {
    jsPDF.API.events.pop();
  }
  const pages = [...body.matchAll(/(\d+) 0 obj\s*<<\s*\/Type \/Page\b([\s\S]+?)endobj/g)];
  const offset = ids.length > 1 ? 1 : 0;
  assert.equal(pages.length, ids.length + offset);
  const targets = offset ? pages.slice(1).map(page => page[1]) : [];
  assert.deepEqual(links(pages[0]), targets);
  const bookmarks = [...body.matchAll(/\/Title \(([^)]*)\)\s*\/Parent \d+ 0 R[^>]+?\/Dest \[(\d+) 0 R/g)];
  assert.deepEqual(bookmarks.map(match => match[2]), targets);
  if (offset) {
    assert.ok(text[0].includes(businessLabel(business) + ' opportunities'));
    assert.ok(text[0].includes('How to compare the offers'));
    assert.equal(pages[0][2].includes('/URI ('), false);
  }

  for (const [i, id] of ids.entries()) {
    const page = pages[i + offset];
    const { name, priorities } = cityHubContent[id];
    const entry = priorities.find(item => item.id === business);
    if (offset) {
      assert.ok(bookmarks[i][1].startsWith(name));
      assert.deepEqual(links(page), [pages[0][1]], name + ' returns to contents');
    }
    const printed = normalize(text[i + offset].join(' '));
    const checkText = value => assert.ok(printed.includes(normalize(value)), name + ' missing ' + value);
    for (const value of [name, entry.title, entry.scope, 'First test', entry.test]) checkText(value);
    const urls = new Set(['https://flowworkshop.vercel.app/cities/' + id + '#business-' + business]);
    for (const item of [entry.demand, entry.competition, entry.cost, entry.rules]) {
      for (const value of [item.title, item.reading, item.scope, item.period, item.limit]) checkText(value);
      for (const { publisher, url } of item.sources) {
        checkText(publisher);
        urls.add(url);
      }
    }
    for (const url of urls) assert.ok(page[2].includes('/URI (' + url.replace(/[()\\]/g, '\\$&') + ')'), name + ' missing ' + url);
    assert.equal(new Set([...page[2].matchAll(/\/URI \((.*?)\) >>/g)].map(match => match[1])).size, urls.size);
  }
}

test('all 72 offers keep the evidence, limits, sources and local test on one page each', () => {
  let total = 0;
  for (const business of ['finance', 'digital-services', 'retail', 'food-service']) {
    const ids = releasedCities.map(city => city.id).filter(id => cityHubContent[id].priorities.some(item => item.id === business));
    total += ids.length;
    verify(business, ids.reverse());
  }
  assert.equal(total, 72);
});

test('single and shorter selections preserve the chosen order without extra cover pages', () => {
  verify('food-service', ['ho-chi-minh-city']);
  verify('retail', ['sao-paulo', 'new-york']);
  verify('digital-services', ['kuala-lumpur', 'sydney', 'jakarta', 'bangkok']);
  verify('retail', ['mumbai', 'sao-paulo', 'singapore', 'manila', 'toronto', 'london', 'shanghai', 'san-francisco']);
});

test('empty, duplicate, unknown and unavailable selections cannot produce partial reports', () => {
  for (const ids of [[], ['london', 'london'], ['toronto', 'missing']]) {
    assert.throws(() => buildSectorPdf('retail', ids), RangeError);
  }
  assert.throws(() => buildSectorPdf('digital-services', ['london', 'new-york']), RangeError);
  assert.throws(() => buildSectorPdf('finance', ['new-york', 'london']), RangeError);
});
