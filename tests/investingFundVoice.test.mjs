import test from 'node:test';
import assert from 'node:assert/strict';
import { spokenInvestingFilter, spokenInvestingService } from '../src/features/entry/investingFilters.ts';
import { dividendPurification } from '../src/features/entry/dividendPurification.ts';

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
