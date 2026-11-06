import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { emptyDecisionPlan } from '../src/lib/decisionPlan.ts';

const require = createRequire(import.meta.url);
async function load(relative) {
  const built = await build({ entryPoints: [fileURLToPath(new URL(relative, import.meta.url))], bundle: true, platform: 'node', format: 'cjs', write: false, packages: 'external', loader: { '.css': 'empty' } });
  const module = { exports: {} };
  runInNewContext(built.outputFiles[0].text, { module, exports: module.exports, require, React, URL, Date, TextEncoder, console });
  return module.exports;
}
const { CITY_MARKET_CONTEXT, MARKET_CONTEXT_CREDITS, marketContextCreditLines } = await load('../src/data/cityMarketContext.ts');
const { default: MarketContextFacts } = await load('../src/components/MarketContextFacts.tsx');
const { default: DecisionBrief } = await load('../src/components/DecisionBrief.tsx');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');

test('every market-context pack has explicit reusable-data credit and matching city identity', () => {
  const ids = new Set(GLOBE_CITIES.map(city => city.id));
  for (const [id, pack] of Object.entries(CITY_MARKET_CONTEXT)) {
    assert.ok(ids.has(id), id);
    const credit = MARKET_CONTEXT_CREDITS[id];
    assert.ok(credit?.label && credit.notice && credit.url, id);
    assert.equal(new URL(credit.url).protocol, 'https:');
    assert.equal(new Set(pack.facts.map(fact => fact.label)).size, pack.facts.length, id);
    assert.ok(pack.limitations.length >= 2, id);
    const lines = marketContextCreditLines(id).join('\n');
    for (const link of [credit, ...(credit.links || [])]) assert.ok(lines.includes(link.url), `${id}: ${link.url}`);
  }
});

test('city cards and printable briefs retain every observation, scope, source and credit', () => {
  for (const [cityId, pack] of Object.entries(CITY_MARKET_CONTEXT)) {
    const city = GLOBE_CITIES.find(item => item.id === cityId);
    const plan = emptyDecisionPlan();
    const before = JSON.stringify(plan);
    const cards = renderToStaticMarkup(React.createElement(MarketContextFacts, { cityId }));
    const brief = renderToStaticMarkup(React.createElement(DecisionBrief, { cities: [city], plan }));
    for (const html of [cards, brief]) {
      for (const fact of pack.facts) {
        for (const value of [fact.label, fact.value, fact.detail, fact.observedPeriod, fact.sourceUrl, fact.checkedAt]) assert.ok(html.includes(escape(value)), `${cityId}: ${value}`);
        assert.ok(html.includes(fact.scope), `${cityId}: scope`);
      }
      for (const limit of pack.limitations) assert.ok(html.includes(escape(limit)), `${cityId}: limitation`);
      const credit = MARKET_CONTEXT_CREDITS[cityId];
      assert.ok(html.includes(escape(credit.notice)), `${cityId}: attribution`);
      for (const link of [credit, ...(credit.links || [])]) assert.ok(html.includes(escape(link.url)), `${cityId}: credit link`);
    }
    assert.equal(JSON.stringify(plan), before, 'Published statistics must not fill user budgets or ratings');
    assert.ok(brief.includes('Unknown'), 'Blank user costs stay unknown');
  }
});

test('uncovered cities disclose missing context instead of falling back to a different geography', () => {
  const city = GLOBE_CITIES.find(item => !CITY_MARKET_CONTEXT[item.id]);
  assert.ok(city);
  const cards = renderToStaticMarkup(React.createElement(MarketContextFacts, { cityId: city.id }));
  const brief = renderToStaticMarkup(React.createElement(DecisionBrief, { cities: [city], plan: emptyDecisionPlan() }));
  assert.match(cards, /Local market evidence is not connected yet/);
  assert.match(brief, /No market-context pack is connected/);
  assert.equal(marketContextCreditLines(city.id).length, 0);
});
