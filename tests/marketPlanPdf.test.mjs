import assert from 'node:assert/strict';
import test from 'node:test';
import { jsPDF } from 'jspdf';
import { MARKETS } from '../src/data/marketCatalog.ts';
import { buildMarketPlanPdf } from '../src/services/marketPlanPdf.ts';
import { buildMarketPlanExport, createMarketPlans, updateMarketNextStep } from '../src/services/marketPlans.ts';

const edited = '2026-10-28T09:24:15.003Z';

async function open(state, selected) {
  const lines = [];
  jsPDF.API.events.push(['preProcessText', event => lines.push(...event.text)]);
  let bytes;
  try { bytes = await buildMarketPlanPdf(state, selected); }
  finally { jsPDF.API.events.pop(); }
  assert.ok(bytes instanceof Uint8Array);
  const pdf = Buffer.from(bytes).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-'));
  return { pdf, lines, text: lines.join(' ').replace(/\s+/g, ' '), pages: (pdf.match(/\/Type \/Page\b/g) ?? []).length };
}

test('a selected market keeps its private note, UTC edit date and official links separate from evidence', async () => {
  let state = updateMarketNextStep(createMarketPlans(), 'malaysia', 'Call the supplier.\nCheck the delivery date.', edited);
  state = updateMarketNextStep(state, 'singapore', 'Private unrelated note 中文', edited);
  const selected = ['malaysia', 'malaysia', 'unreleased'];
  const { pdf, text, pages, lines } = await open(state, selected);
  assert.equal(pages, 1);
  assert.ok(text.includes('City starting point · Kuala Lumpur'));
  assert.ok(text.includes('Edited 2026-10-28 at 09:24 UTC'));
  assert.ok(lines.includes('Call the supplier.') && lines.includes('Check the delivery date.'));
  assert.ok(text.includes(buildMarketPlanExport(state, selected).limitation));
  assert.doesNotMatch(text, /Singapore|Manila|Jakarta|Private unrelated note/);
  const malaysia = MARKETS.find(m => m.id === 'malaysia');
  for (const item of [malaysia.setup, malaysia.statistics, malaysia.cityPortal]) {
    assert.ok(text.includes(item.name));
    assert.ok(pdf.includes('/URI (' + item.url + ')'));
  }
  assert.doesNotMatch(pdf, /acra\.gov\.sg|Private unrelated note/);
});

test('all markets get city starting points and working source targets even with blank steps', async () => {
  const { pdf, text, pages } = await open(createMarketPlans(), MARKETS.map(m => m.id));
  assert.equal(pages, 2);
  assert.equal(text.split('No next step saved.').length - 1, MARKETS.length);
  assert.doesNotMatch(text, /Edited \d|Edit date unknown/);
  for (const market of MARKETS) {
    assert.ok(text.includes(market.name) && text.includes('City starting point · ' + market.city));
    for (const { url } of [market.setup, market.statistics, market.cityPortal]) assert.ok(pdf.includes('/URI (' + url + ')'));
  }
});

test('long multilingual notes flow across pages without losing text or inventing dates or links', async () => {
  const note = 'Tư vấn về giấy phép.\n' + 'W'.repeat(1900) + '\nEnd of note https://example.org/private';
  const state = updateMarketNextStep(createMarketPlans(), 'vietnam', note, 'unknown');
  const { pdf, text, pages } = await open(state, ['vietnam']);
  assert.ok(pages > 1);
  assert.match(text, /Edit date unknown.*Tư vấn về giấy phép\..*End of note/);
  assert.equal(text.split('W').length - 1, 1900);
  assert.doesNotMatch(pdf, /example\.org/);
});

test('empty selections and unsupported characters return useful errors without quoting private notes', async () => {
  const state = updateMarketNextStep(createMarketPlans(), 'thailand', 'Private text กรุงเทพ', edited);
  for (const selection of [[], ['unknown']]) await assert.rejects(buildMarketPlanPdf(state, selection), RangeError);
  await assert.rejects(buildMarketPlanPdf(state, ['thailand']), error => {
    assert.equal(error.name, 'ReportLanguageError');
    assert.match(error.message, /Excel or JSON/);
    assert.doesNotMatch(error.message, /Private text|กรุงเทพ/);
    return true;
  });
});
