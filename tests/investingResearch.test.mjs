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
