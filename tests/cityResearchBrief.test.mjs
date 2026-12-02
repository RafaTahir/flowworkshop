import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';
import { GLOBE_CITIES } from '../src/data/globeCities.ts';
import { SEA_MARKETS } from '../src/lib/seaFocus.ts';

const built = await build({ entryPoints: ['src/lib/cityResearchBrief.ts','src/data/cityMarketContext.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, outdir: 'ignored' });
const modules = {};
for (const file of built.outputFiles) {
  const module = { exports: {} };
  runInNewContext(file.text, { module, exports: module.exports, URL });
  modules[basename(file.path)] = module.exports;
}
const { cityResearchBrief } = modules['cityResearchBrief.js'];
const { CITY_MARKET_CONTEXT, marketContextCreditLines } = modules['cityMarketContext.js'];
const origin = 'https://flow-workshop.rafaeitahirmy.chatgpt.site/';

test('city brief exports preserve every context observation, scope and reuse notice', () => {
  for (const city of GLOBE_CITIES) {
    const text = cityResearchBrief(city, '2026-11-07', `${origin}#/city/${city.id}/market-context`);
    assert.ok(text.startsWith(`FLOW / ${city.name.toUpperCase()}`));
    assert.ok(text.includes('Created 2026-11-07'));
    assert.ok(text.includes('not an effective date or a freshness guarantee'));
    const context = CITY_MARKET_CONTEXT[city.id];
    if (!context) assert.ok(text.includes('No quantitative context pack connected.'));
    else {
      for (const fact of context.facts) {
        for (const field of ['label','value','detail','observedPeriod','sourceUrl','sourceLabel','checkedAt']) assert.ok(text.includes(fact[field]), `${city.id}: ${field}`);
        assert.ok(text.includes(`[${fact.scope} scope]`));
      }
      for (const line of [...context.limitations, ...marketContextCreditLines(city.id)]) assert.ok(text.includes(line), city.id);
    }
  }
});

test('six-city briefs distinguish general setup from linked scoped launch research', () => {
  for (const market of SEA_MARKETS) {
    const city = GLOBE_CITIES.find(item => item.id === market.cityId);
    const text = cityResearchBrief(city, '2026-11-06', origin);
    assert.ok(text.includes('GENERAL SETUP QUESTIONS'));
    assert.ok(text.includes('DEEPER LAUNCH RESEARCH'));
    assert.ok(text.includes(`${origin}#/city/${city.id}/launch-path`));
    assert.ok(text.includes('not completed permissions'));
    assert.ok(text.includes('does not reproduce the full route'));
  }
});

test('responsive review provides direct setup, context and launch views for every SEA focus city', async () => {
  const html = await readFile(new URL('../public/review.html', import.meta.url), 'utf8');
  for (const { cityId } of SEA_MARKETS) for (const section of ['', '/market-context', '/launch-path']) assert.ok(html.includes(`value="#/city/${cityId}${section}"`));
  assert.ok(html.includes('not real touch, device performance or WebGL support'));
});
