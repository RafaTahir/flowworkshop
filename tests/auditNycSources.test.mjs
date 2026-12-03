import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPublicCatalog, publicCatalog } from '../scripts/audit-nyc-sources.mjs';

const catalog = await publicCatalog();
const source = pattern => catalog.find(entry => pattern.test(entry.url)).url;

test('audit inventory contains only HTTPS catalog citations and deduplicates PDF page fragments', () => {
  const addresses = catalog.map(entry => entry.url);
  assert.equal(new Set(addresses).size, addresses.length);
  assert.ok(addresses.every(url => url.startsWith('https://') && !new URL(url).hash));
  const population = catalog.find(entry => entry.url === source(/new-york-city-population-estimates-and-trends/));
  assert.deepEqual(new Set(population.citations.map(citation => citation.catalog)), new Set(['NYC_SOURCES', 'resourceNotes']));
  assert.ok(population.citations.every(citation => citation.url.endsWith('#page=26')));
  assert.ok(catalog.some(entry => entry.citations.some(citation => citation.catalog === 'investing research')));
  assert.ok(catalog.some(entry => entry.url.includes('Research-UnbankedNYC-2023Data.pdf')));
});

test('audit records distinct transport outcomes and only requests exact public catalog URLs', async () => {
  const throttled = source(/csv-data-slices/);
  const skipped = source(/cew\/questions-and-answers/);
  const missing = source(/naics\.html$/);
  const gone = source(/computer_software\.htm/);
  const redirect = source(/opendata\/get-started/);
  const target = source(/geosearch\.planninglabs\.nyc\/docs/);
  const outOfScope = source(/appearance-enhancement-business/);
  const unauthorized = source(/nysenate\.gov\/legislation\/laws\/GBS/);
  const challenge = source(/\/firm_288202\.pdf/);
  const unavailable = source(/consumer-complaints/);
  const timeout = source(/ag\.ny\.gov\/investment-advisers-faq/);
  const networkFailure = source(/op\.nysed\.gov\//);
  const loopA = source(/prri\.org\/spotlight/);
  const loopB = source(/prri\.org\/research/);
  const requested = [];
  const canned = new Map([
    [throttled, new Response(null, { status: 429, headers: { 'Retry-After': '60' } })],
    [missing, new Response(null, { status: 404 })],
    [gone, new Response(null, { status: 410 })],
    [redirect, new Response(null, { status: 301, headers: { Location: target } })],
    [outOfScope, new Response(null, { status: 302, headers: { Location: 'https://example.test/other?nonce=hidden' } })],
    [unauthorized, new Response(null, { status: 403 })],
    [challenge, new Response(null, { status: 200, headers: { 'CF-Mitigated': 'challenge' } })],
    [unavailable, new Response(null, { status: 503 })],
    [loopA, new Response(null, { status: 302, headers: { Location: loopB } })],
    [loopB, new Response(null, { status: 302, headers: { Location: loopA } })],
  ]);
  const now = () => new Date('2026-12-03T01:00:00.000Z');
  const audit = await auditPublicCatalog({
    now,
    pause: async () => {},
    request: async (url, options) => {
      requested.push(url);
      assert.equal(options.redirect, 'manual');
      assert.equal(options.headers.Range, 'bytes=0-0');
      if (url === timeout) throw new DOMException('Time limit', 'TimeoutError');
      if (url === networkFailure) throw new TypeError('Network unavailable');
      return canned.get(url) ?? new Response(null, { status: 206 });
    },
  });
  const result = url => audit.results.find(item => item.url === url);
  assert.ok(audit.results.every(item => item.contentVerified === false));
  assert.ok(audit.results.every(item => item.checkedAt === now().toISOString()));
  assert.ok(requested.every(url => catalog.some(entry => url === entry.url)));
  assert.equal(new Set(requested).size, requested.length);
  assert.equal(result(throttled).outcome, 'host-throttled');
  assert.equal(result(skipped).outcome, 'skipped-host-throttled');
  assert.equal(result(skipped).status, null);
  assert.equal(result(skipped).hops[0].retryAfter, '60');
  assert.equal(result(missing).outcome, 'http-not-found');
  assert.equal(result(gone).outcome, 'http-gone');
  assert.equal(result(unauthorized).outcome, 'access-restricted');
  assert.equal(result(challenge).outcome, 'bot-challenge');
  assert.equal(result(unavailable).outcome, 'server-unavailable');
  assert.equal(result(timeout).outcome, 'request-timeout');
  assert.equal(result(networkFailure).outcome, 'network-unavailable');
  assert.equal(result(redirect).outcome, 'http-success');
  assert.deepEqual(result(redirect).hops.map(hop => hop.status), [301, 206]);
  assert.equal(result(outOfScope).outcome, 'redirect-outside-catalog');
  assert.equal(result(outOfScope).hops[0].redirect, 'https://example.test/other?[query omitted]');
  assert.equal(result(loopA).outcome, 'redirect-loop');
});
