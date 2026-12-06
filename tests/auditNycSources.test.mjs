import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPublicCatalog, publicCatalog } from '../scripts/audit-nyc-sources.mjs';
import { NYC_SECTOR_CODES } from '../src/features/nyc/sectorNames.ts';
import { getCertifiedSupplierLookup } from '../src/features/nyc/certifiedSuppliers.ts';
import { annualBalances, annualCostRows } from '../src/features/entry/investingAnnualCosts.ts';
import { screeningExampleSources } from '../src/features/entry/screeningExample.ts';
import { cashSettings } from '../src/features/entry/cashSettings.ts';

const catalog = await publicCatalog();
const source = pattern => catalog.find(entry => pattern.test(entry.url)).url;

test('cash references retain the statement and cash-split pages in the source audit', () => {
  for (const check of cashSettings.checks) {
    for (const { url, title } of check.sources) {
      const entry = catalog.find(item => item.url === url.split('#')[0]);
      assert.ok(entry?.citations.some(item => item.catalog === 'Uninvested cash checklist' && item.url === url && item.title === title), title);
    }
  }
});

test('the screening sample cites official accounting, market-value and screening references', () => {
  for (const source of screeningExampleSources) {
    const entry = catalog.find(item => item.url === source.url.split('#')[0]);
    assert.ok(entry?.citations.some(item => item.catalog === 'screening example references' && item.url === source.url && item.title === source.title));
  }
});

test('the guide source audit includes the Saudi securities regulator’s IPO table and published study', () => {
  for (const url of [
    'https://cma.gov.sa/en/Market/Documents/The_Impact_of_Shari%27a_Compliance_Advices.pdf',
    'https://doi.org/10.1016/j.pacfin.2019.101211',
  ]) {
    assert.ok(catalog.find(item => item.url === url)?.citations.some(item => item.catalog === 'investing research'));
  }
});

test('both primary references for the Queens Museum workshop appear in the public source catalogs', () => {
  for (const url of [
    'https://queensmuseum.org/event/bilalian-night-at-the-museum/',
    'https://nsengaknight.com/2023/09/30/bilalian-night-at-the-museum/',
  ]) {
    const entry = catalog.find(item => item.url === url);
    assert.deepEqual(new Set(entry?.citations.map(citation => citation.catalog)), new Set(['NYC_SOURCES', 'resourceNotes', 'investing research']));
  }
});

test('BDS citations retain the official data file, landing page and methodology', () => {
  const items = catalog.filter(entry => entry.citations.some(item => item.catalog === 'NYC employer locations'));
  assert.equal(items.length, 3);
  for (const suffix of ['/2023/bds2023_st_cty_sec.csv', '/bds/data.Datasets.html', '/bds/documentation/methodology.html']) {
    assert.ok(items.some(item => item.url.endsWith(suffix)));
  }
});

test('June jobs citations include each original county file, the dated release and both methods pages', () => {
  const items = catalog.filter(entry => entry.citations.some(item => item.catalog === 'NYC June payroll jobs'));
  const urls = new Set(items.map(item => item.url));
  assert.equal(urls.size, 13);
  for (const fips of ['36005', '36047', '36061', '36081', '36085']) {
    for (const year of [2025, 2026]) assert.ok(urls.has(`https://data.bls.gov/cew/data/api/${year}/2/area/${fips}.csv`));
  }
  assert.ok(urls.has('https://www.bls.gov/news.release/archives/cewqtr_12022026.htm'));
  assert.ok(urls.has('https://www.bls.gov/cew/additional-resources/open-data/csv-data-slices.htm'));
  assert.ok(urls.has('https://www.bls.gov/cew/about-data/over-the-year-calculations.htm'));
});

test('audit inventory contains only HTTPS catalog citations and deduplicates PDF page fragments', () => {
  const addresses = catalog.map(entry => entry.url);
  assert.equal(new Set(addresses).size, addresses.length);
  assert.ok(addresses.every(url => url.startsWith('https://') && !new URL(url).hash));
  const population = catalog.find(entry => entry.url === source(/new-york-city-population-estimates-and-trends/));
  assert.deepEqual(new Set(population.citations.map(citation => citation.catalog)), new Set(['NYC_SOURCES', 'resourceNotes']));
  assert.ok(population.citations.every(citation => citation.url.endsWith('#page=26')));
  assert.ok(catalog.some(entry => entry.citations.some(citation => citation.catalog === 'investing research')));
  assert.ok(catalog.some(entry => entry.url.includes('Research-UnbankedNYC-2023Data.pdf')));
  for (const path of ['submit-event', 'priority-listing-terms']) {
    const entry = catalog.find(item => item.url === `https://www.newyorkfintechweek.org/${path}`);
    assert.ok(entry?.citations.some(citation => citation.catalog === 'investing research'));
  }
});

test('audit preserves county profiles and sector example queries and shares one five-county directory request', () => {
  const profiles = catalog.filter(entry => new URL(entry.url).pathname === '/us-religion/census/congregational-membership');
  assert.deepEqual(profiles.map(entry => new URL(entry.url).searchParams.get('c')).sort(),
    ['36005', '36047', '36061', '36081', '36085']);
  for (const entry of profiles) {
    const url = new URL(entry.url);
    assert.equal(url.hostname, 'thearda.com');
    assert.deepEqual([url.searchParams.get('t'), url.searchParams.get('y'), url.searchParams.get('y2')], ['0', '2020', '0']);
    assert.ok(entry.citations.some(citation => citation.catalog === 'NYC borough atlas' && citation.url === entry.url));
  }

  const queries = catalog.filter(entry => {
    const url = new URL(entry.url);
    return url.hostname === 'sbsconnect.nyc.gov' && url.pathname === '/business-directory/' && url.searchParams.has('county');
  });
  assert.equal(queries.length, NYC_SECTOR_CODES.length + 1);
  const directory = queries.find(entry => !new URL(entry.url).searchParams.has('naics'));
  assert.equal(new URL(directory.url).searchParams.get('county'), 'bronx,kings,manhattan,queens,staten-island');
  assert.equal(directory.citations.length, NYC_SECTOR_CODES.length);
  for (const code of NYC_SECTOR_CODES) {
    const expected = getCertifiedSupplierLookup(code);
    const label = 'NYC suppliers · NAICS ' + code;
    assert.ok(directory.citations.some(citation => citation.catalog === label && citation.url === expected.directory.url));
    const example = queries.find(entry => entry.url === expected.example.url);
    assert.ok(example?.citations.some(citation => citation.catalog === label && citation.title === expected.example.title));
  }
});

test('audit covers each annual fee source across balances, including optional references and the exact Wahed filing', () => {
  for (const balance of annualBalances) {
    for (const row of annualCostRows(balance)) {
      if (row.proposed) {
        assert.ok(!catalog.some(entry => entry.url === row.source.url));
        continue;
      }
      for (const citation of [row.source, ...(row.references ?? [])]) {
        const address = new URL(citation.url);
        address.hash = '';
        const entry = catalog.find(item => item.url === address.href);
        const citations = entry?.citations.filter(item => item.catalog === 'Annual fees · ' + row.name
          && item.url === citation.url && item.title === citation.title);
        assert.equal(citations?.length, 1, citation.title);
      }
    }
  }
  const filing = 'https://files.adviserinfo.sec.gov/IAPD/Content/Common/crd_iapd_Brochure.aspx?BRCHR_VRSN_ID=1060902';
  assert.ok(catalog.find(entry => entry.url === filing)?.citations
    .some(item => item.catalog === 'Annual fees · Wahed Invest' && item.url === filing + '#page=6'));
});

test('audit records distinct transport outcomes and only requests exact public catalog URLs', async () => {
  const throttled = source(/csv-data-slices/);
  const skipped = source(/cew\/questions-and-answers/);
  const missing = source(/naics\.html$/);
  const gone = source(/computer_software\.htm/);
  const supplierBase = source(/sbsconnect\.nyc\.gov\/business-directory\/$/);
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
    [supplierBase, new Response(null, { status: 429, headers: { 'Retry-After': '120' } })],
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
  const supplierQueries = audit.results.filter(entry => entry.url.startsWith(supplierBase + '?'));
  assert.equal(supplierQueries.length, NYC_SECTOR_CODES.length + 1);
  assert.ok(supplierQueries.every(entry => entry.outcome === 'skipped-host-throttled' && entry.hops[0].throttledAt === supplierBase));
  assert.ok(!requested.some(url => url.startsWith(supplierBase + '?')));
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
