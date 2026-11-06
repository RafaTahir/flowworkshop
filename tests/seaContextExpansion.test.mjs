import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

const built = await build({ entryPoints: ['src/data/cityMarketContext.ts'], bundle: true, platform: 'node', format: 'cjs', write: false });
const module = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module, exports: module.exports });
const { CITY_MARKET_CONTEXT, MARKET_CONTEXT_CREDITS, marketContextCreditLines } = module.exports;

test('Manila keeps its administrative city, real-price basis and observation vintage explicit', () => {
  const pack = CITY_MARKET_CONTEXT.manila;
  assert.equal(pack.facts.length, 3);
  assert.equal(pack.facts[0].value, '1,902,590 people');
  assert.equal(pack.facts[0].observedPeriod, '1 July 2024, 12:01 AM');
  assert.match(pack.facts[0].detail, /not Metro Manila/);
  assert.equal(pack.facts[1].value, '₱1,062.08bn · 2018 prices');
  assert.match(pack.facts[1].detail, /constant 2018 prices/);
  assert.match(pack.facts[1].detail, /not local customer demand, nominal revenue or company opportunity/);
  assert.equal(pack.facts[2].value, '1.9% year on year');
  assert.match(pack.facts[2].detail, /constant 2018 prices/);
  for (const fact of pack.facts) assert.equal(fact.scope, 'city');
  assert.match(pack.limitations.join(' '), /5.4%.*5.2%/);
  assert.match(pack.limitations.join(' '), /consistent release vintage/);
});

test('Manila credits retain both agencies terms, definitions and the original PDF without inventing a CC version', () => {
  const credit = MARKET_CONTEXT_CREDITS.manila;
  const text = marketContextCreditLines('manila').join('\n');
  assert.match(text, /version not specified/);
  assert.match(text, /reformatted.*summarised/);
  assert.match(text, /no PSA endorsement/);
  for (const url of ['https://psa.gov.ph/terms-of-use','https://rssoncr.psa.gov.ph/terms-use','https://rssoncr.psa.gov.ph/system/files/attachment-dir/CityofManila_PR_KMLP_JMS_CMN_EAGR_Fin.pdf']) assert.ok(text.includes(url));
  assert.ok(!credit.label.includes('4.0'));
});

test('unverified Jakarta and expanded HCMC statistics do not become product context', () => {
  assert.equal(CITY_MARKET_CONTEXT.jakarta, undefined);
  assert.equal(CITY_MARKET_CONTEXT['ho-chi-minh-city'], undefined);
  assert.equal(marketContextCreditLines('jakarta').length, 0);
  assert.equal(marketContextCreditLines('ho-chi-minh-city').length, 0);
});

test('Bangkok income is a dated household measure with documented report-specific rights', () => {
  const pack = CITY_MARKET_CONTEXT.bangkok;
  assert.equal(pack.facts.length, 1);
  assert.equal(pack.facts[0].value, '฿28,789 per month');
  assert.equal(pack.facts[0].observedPeriod, '2023 household survey');
  assert.match(pack.facts[0].detail, /not per-person pay/);
  assert.match(pack.limitations.join(' '), /Nonthaburi, Pathum Thani and Samut Prakan/);
  assert.match(pack.limitations.join(' '), /not a current or 2026/);
  assert.match(pack.limitations.join(' '), /Do not compare.*Singapore.*Kuala Lumpur/);
  const lines = marketContextCreditLines('bangkok').join('\n');
  assert.match(lines, /version not specified/);
  assert.ok(lines.includes('https://data.go.th/en/dataset/0404_08_0106'));
  assert.ok(lines.includes('https://www.nso.go.th/public/e-book/Analytical-Reports/Income-2566/44/'));
  assert.ok(!lines.includes('CC BY 4.0'));
  assert.ok(!JSON.stringify(pack).includes('5,422,568'));
  assert.ok(!JSON.stringify(pack).includes('8,890,112'));
});
