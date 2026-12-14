import test from 'node:test';
import assert from 'node:assert/strict';
import { spokenInvestingFilter, spokenInvestingService } from '../src/features/entry/investingFilters.ts';
import { dividendPurification } from '../src/features/entry/dividendPurification.ts';
import { investingProductsFor } from '../src/features/entry/investingResearchData.ts';

test('spoken provider products resolve to a visible product in the existing comparison filter', () => {
  for (const [phrase, filter, product] of [
    ['Zoya', 'screening', 'Zoya Pro'],
    ['Penny', 'screening', 'Penny Pro'],
    ['Show me Penny Pro.', 'screening', 'Penny Pro'],
    ['halal.sh', 'screening', 'halal.sh Plus'],
    ['Show me Halal dot S H Plus.', 'screening', 'halal.sh Plus'],
    ['Compare halal dot sh', 'screening', 'halal.sh Plus'],
    ['Musaffa Premium', 'screening', 'Musaffa Premium'],
    ['Please show me Zoya Pro.', 'screening', 'Zoya Pro'],
    ['Robin Hood cash account', 'selfDirected', 'Robinhood self-directed cash account'],
    ['Can you open the Robinhood self-directed cash account?', 'selfDirected', 'Robinhood self-directed cash account'],
    ['Robinhood Gold membership', 'mainstream', 'Robinhood Gold'],
  ]) {
    assert.deepEqual(spokenInvestingService(phrase), { filter, product }, phrase);
    assert.ok(investingProductsFor(filter).some(row => row.name === product), phrase);
  }
});

test('ambiguous Robinhood names ask which product and never default to the paid membership', () => {
  for (const phrase of ['Robinhood', 'Show me Robin Hood please', 'Robinhood account', 'Robinhood cash']) {
    const result = spokenInvestingService(phrase);
    assert.match(result.message, /Which Robinhood product/);
    assert.deepEqual(result.choices.map(({label, filter, product}) => [label, filter, product]), [
      ['Robinhood cash account', 'selfDirected', 'Robinhood self-directed cash account'],
      ['Robinhood Gold', 'mainstream', 'Robinhood Gold'],
    ]);
    for (const { label, filter, product } of result.choices) {
      assert.deepEqual(spokenInvestingService(label), { filter, product });
      assert.ok(investingProductsFor(filter).some(row => row.name === product));
    }
    assert.equal(result.filter, undefined);
    assert.equal(spokenInvestingFilter(phrase), null);
  }
  for (const phrase of ['Zoya or Robinhood Gold', 'not Robinhood cash account', 'buy Robinhood Gold', 'bank cash account', 'Zoe']) {
    assert.equal(spokenInvestingService(phrase), null, phrase);
  }
});

test('one named fund opens its comparison card under the existing fund filter', () => {
  for (const { fund, title } of dividendPurification.examples) {
    for (const phrase of [fund, title, title.replace(/ \(.+\)$/, ''), fund.split('').join(' '), fund.split('').join('.')]) {
      assert.deepEqual(spokenInvestingService(phrase), { filter: 'fund', fund }, phrase);
      assert.equal(spokenInvestingFilter(phrase), 'fund');
    }
  }
  for (const [phrase, fund] of [
    ['Can you show me the Wahed footsie U S A Sharia E T F, please?', 'HLAL'],
    ['SP Funds S and P five hundred Shariah industry exclusions ETF', 'SPUS'],
    ['Tell me about the H.L.A.L. fund.', 'HLAL'],
  ]) assert.deepEqual(spokenInvestingService(phrase), { filter: 'fund', fund }, phrase);
});

test('an explicit fund comparison selects the category and keeps both funds available', () => {
  for (const phrase of ['compare funds', 'compare halal funds', 'please compare the two halal ETFs',
    'Shariah-compliant exchange-traded funds', 'show me both funds', 'HLAL versus S P U S',
    'compare SPUS and HLAL', 'compare the Wahed FTSE USA Shariah ETF with the SP Funds S&P 500 Sharia Industry Exclusions ETF']) {
    assert.deepEqual(spokenInvestingService(phrase), { filter: 'fund' }, phrase);
  }
});

test('uncertain tickers, bare publishers, negation, mixed services and unknown funds leave the service unchanged', () => {
  for (const phrase of ['halal', 'Wahed', 'SP Funds', 'S&P 500', 'S P U', 'H L A', 'do not show SPUS',
    'HLAL or managed investing', 'HLAL or SPUS', 'screening and HLAL', 'SPUS vs VOO',
    'Wahed Dow Jones Islamic World ETF', 'compare halal funds except SPUS', 'compare hello funds', 'buy HLAL']) {
    assert.equal(spokenInvestingService(phrase), null, phrase);
  }
});
