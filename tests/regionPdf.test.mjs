import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { marketRegions } from '../src/data/marketRegions.ts';
import { shortlistMarkets } from '../src/features/entry/shortlistMarkets.ts';
import { buildShortlistPdf } from '../src/features/entry/shortlistPdf.ts';

async function readReport(ids, region) {
  // Capture visible text before the embedded fonts encode it.
  const printed = [];
  jsPDF.API.events.push(['preProcessText', event => printed.push(...event.text)]);
  try {
    const pdf = Buffer.from(await buildShortlistPdf(ids, region)).toString('latin1');
    const pages = [...pdf.matchAll(/\d+ 0 obj\s*<<\s*\/Type \/Page\b([\s\S]+?)endobj/g)].map(match => match[1]);
    return { text: printed.join(' '), pages };
  } finally { jsPDF.API.events.pop(); }
}

for (const { name, ids } of marketRegions) {
  test(name + ' markets keeps a public heading, one page per city and local source links', async () => {
    const { text, pages } = await readReport(ids, name);
    assert.ok(text.includes(name + ' markets'));
    assert.doesNotMatch(text, /saved cit|saved order/i);
    const cover = Number(ids.length > 1);
    assert.equal(pages.length, ids.length + cover);
    if (cover) {
      assert.ok(text.includes(ids.length + ' cities · Demand, spending and local tests'));
      assert.equal((pages[0].match(/\/Dest \[/g) ?? []).length, ids.length);
    } else {
      assert.ok(text.includes('1 city · Dubai, United Arab Emirates'));
      assert.ok(text.includes('Airport retail in Dubai'));
    }
    for (const [index, city] of shortlistMarkets(ids).entries()) {
      const page = pages[index + cover];
      const sources = [...city.demand.sources, ...city.spending.sources, ...city.rivals.map(rival => rival.source)];
      for (const url of [city.guideUrl, ...sources.map(item => item.url)]) {
        assert.ok(page.includes('/URI (' + url.replace(/[()\\]/g, '\\$&') + ')'), city.name + ' missing ' + url);
      }
    }
  });
}

test('a public heading requires the exact region and directory order', async () => {
  await assert.rejects(buildShortlistPdf(['dubai'], 'World'), RangeError);
  await assert.rejects(buildShortlistPdf(['auckland', 'sydney'], 'Oceania'), RangeError);
  await assert.rejects(buildShortlistPdf(['dubai'], ''), RangeError);
});

test('omitting the region preserves saved city headings even for a complete region', async () => {
  assert.match((await readReport(['dubai'])).text, /United Arab Emirates · Saved city/);
  assert.match((await readReport(['sydney', 'auckland'])).text, /2 markets · In your saved order/);
});
