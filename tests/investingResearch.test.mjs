import test from 'node:test';
import assert from 'node:assert/strict';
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
  assert.match(cash.question, /how many of ten volunteers.*proposed \$5\/month/i);
  const exported = investingComparisonText('selfDirected');
  assert.ok(exported.includes(cash.question));
  for (const suffix of ['RHF%20Fee%20Schedule.pdf', '/trading-fees-on-robinhood/', '/robinhood-accounts/', '/what-you-need-to-get-started/']) {
    assert.ok(cash.sources.some(item => item.url.endsWith(suffix)) && exported.includes(suffix));
  }
  assert.doesNotMatch(exported, /Robinhood Gold ·/);
  assert.ok(investingComparisonText('mainstream').includes('Robinhood Gold ·'));
});
