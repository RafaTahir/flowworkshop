import test from 'node:test';
import assert from 'node:assert/strict';
import { investingFilterHref, isInvestingFilter } from '../src/features/entry/investingFilters.ts';
import {
  investingChecks, investingComparisonText, investingEvidence, investingFilters, investingProducts,
  investingProductsFor, investingResearchText, investingReview,
} from '../src/features/entry/investingResearchData.ts';

test('product filters partition the comparison by service', () => {
  assert.deepEqual(investingProductsFor('all'), investingProducts);
  const categories = Object.keys(investingFilters).filter(key => key !== 'all');
  const filtered = categories.flatMap(category => {
    const matches = investingProductsFor(category);
    assert.ok(matches.length > 0);
    assert.ok(matches.every(product => product.kind === category));
    return matches;
  });
  assert.deepEqual(new Set(filtered), new Set(investingProducts));
});

test('shareable category routes accept known filter ids and keep the unfiltered route short', () => {
  for (const filter of Object.keys(investingFilters)) {
    assert.ok(isInvestingFilter(filter));
    const route = investingFilterHref(filter);
    const selected = new URLSearchParams(route.split('?')[1]).get('filter') ?? 'all';
    assert.equal(selected, filter);
  }
  assert.equal(investingFilterHref('all'), '#/nyc/investing');
  for (const value of [null, '', 'Self-directed', 'broken', 'constructor', '__proto__']) assert.equal(isInvestingFilter(value), false);
});

test('comparison download keeps all visible price terms, questions, and primary links for its filter', () => {
  for (const category of Object.keys(investingFilters)) {
    const exported = investingComparisonText(category);
    const selected = investingProductsFor(category);
    assert.ok(exported.includes(investingReview.label));
    for (const product of selected) {
      for (const field of [product.name, product.price, product.period, product.service, product.cost, product.question]) {
        assert.ok(exported.includes(field), `${category} lost ${field}`);
      }
      for (const source of product.sources) assert.ok(exported.includes(source.url));
    }
    for (const product of investingProducts.filter(item => !selected.includes(item))) {
      assert.ok(!exported.includes(`${product.name} ·`));
    }
  }
});

test('research download retains dated local and national evidence plus the regulatory sources', () => {
  const exported = investingResearchText();
  const findings = [...investingEvidence.flatMap(group => group.findings), ...investingChecks];
  for (const finding of findings) {
    for (const field of [finding.title, finding.period, finding.finding, finding.question]) {
      assert.ok(exported.includes(field));
    }
    assert.ok(finding.sources.length > 0);
    for (const source of finding.sources) {
      assert.ok(exported.includes(source.url));
      assert.equal(new URL(source.url).protocol, 'https:');
    }
  }
});

test('Brooklyn summit proceedings and their limits appear in the investing guide and research notes', () => {
  const group = investingEvidence.find(item => item.title === 'Activity in New York City');
  const row = group.findings.find(item => item.title === 'Housing finance at the Habibi Tech Summit');
  assert.ok(row);
  assert.equal(row.period, 'August 30, 2025 · Industry City, Brooklyn · In person · Organizer recap');
  assert.match(row.finding, /recorded main stage describes interest-free home financing and halal real-estate investment/);
  assert.match(row.finding, /Session attendance and interest in a retail investing app remain unknown/);
  assert.equal(row.sources[0].url, 'https://www.aisdg.com/initiatives/habibi-tech');
  const notes = investingResearchText();
  for (const field of [row.title, row.period, row.finding, row.question, row.sources[0].url]) assert.ok(notes.includes(field));
  assert.ok(!investingComparisonText('all').includes(row.title));
});

test('the investing guide and research download share the statewide benchmark and the local pilot question', () => {
  const group = investingEvidence.find(item => item.title === 'Demographic and US product context');
  const row = group?.findings.find(item => item.title === 'Investing outside retirement accounts in New York State');
  assert.ok(row);
  assert.match(row.period, /June–October 2024 · New York State · 500 adults, state-weighted online survey/);
  assert.match(row.finding, /38% reported that they or their household held.*outside retirement accounts/);
  assert.match(row.finding, /local pilot would need to measure how many NYC Muslim investors would pay/);
  assert.match(row.question, /who already invest.*paid screening.*free option/);
  assert.ok(row.sources.some(item => item.url.endsWith('/2024-NFCS-State-Summaries.zip')));
  assert.ok(row.sources.some(item => item.url.endsWith('/nfcs/data-and-downloads')));
  const research = investingResearchText();
  for (const field of [row.title, row.period, row.finding, row.question, ...row.sources.map(item => item.url)]) {
    assert.ok(research.includes(field));
  }
  assert.ok(!investingComparisonText('all').includes(row.title));
});

test('screening comparison and full research preserve Zoya’s free baseline, paid features and provider interpretation', () => {
  const zoya = investingProductsFor('screening').find(product => product.name === 'Zoya Pro');
  assert.ok(zoya);
  assert.equal(zoya.price, '$9.99 or $14.99 for one month');
  assert.equal(zoya.period, 'US iPhone listing');
  assert.match(zoya.service, /Free users can check a stock’s status under AAOIFI/);
  assert.match(zoya.service, /Pro adds detailed reports, more screening rulebooks, email alerts when a status changes/);
  assert.match(zoya.service, /independent interpretation of each standard/);
  for (const notes of [investingComparisonText('screening'), investingResearchText()]) {
    for (const field of [zoya.price, zoya.period, zoya.service, investingReview.label]) assert.ok(notes.includes(field));
    assert.ok(notes.includes('https://help.zoya.finance/en/articles/8455907-what-is-included-in-a-zoya-pro-subscription'));
    assert.ok(notes.includes('https://help.zoya.finance/en/articles/4189798-how-does-zoya-screen-stocks-for-shariah-compliance'));
  }
});

test('self-directed clients can compare a mainstream cash brokerage with paid screening and trading', () => {
  const rows = investingProductsFor('selfDirected');
  const cash = rows.find(item => item.name === 'Robinhood self-directed cash account');
  assert.ok(cash && rows.some(item => item.name === 'Musaffa Self-Directed'));
  assert.match(cash.price, /\$0 commissions on US-listed stocks and ETFs/);
  assert.match(cash.period, /app and web/);
  assert.match(cash.service, /settlement.*one trading day/);
  assert.match(cash.service, /Margin borrowing requires a separate account type/);
  assert.match(cash.service, /18 or older.*SSN.*residential address.*visa/);
  assert.match(cash.cost, /maintenance cost \$0.*Regulatory charges.*transfers/);
  assert.match(cash.question, /how many of ten NYC volunteers would choose a proposed \$5\/month.*explanations and alerts.*stock’s screening status is free/i);
  assert.match(cash.question, /no-payment pilot measures stated preference/i);
  const exported = investingComparisonText('selfDirected');
  assert.ok(exported.includes(cash.question));
  for (const suffix of ['RHF%20Fee%20Schedule.pdf', '/trading-fees-on-robinhood/', '/robinhood-accounts/', '/what-you-need-to-get-started/', '/8455907-what-is-included-in-a-zoya-pro-subscription']) {
    assert.ok(cash.sources.some(item => item.url.endsWith(suffix)) && exported.includes(suffix));
  }
  assert.doesNotMatch(exported, /Robinhood Gold ·/);
  assert.ok(investingComparisonText('mainstream').includes('Robinhood Gold ·'));
});
