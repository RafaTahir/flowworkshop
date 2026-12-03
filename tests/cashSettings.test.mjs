import assert from 'node:assert/strict';
import test from 'node:test';
import { cashSettings, formatCashSettings } from '../src/features/entry/cashSettings.ts';

test('the dated Robinhood example separates brokerage-held cash and the bank sweep', () => {
  assert.equal(cashSettings.id, 'fi-cash-settings');
  assert.equal(cashSettings.heading, 'Where does uninvested cash go?');
  assert.equal(cashSettings.period, 'Robinhood High-Yield Cash Program Agreement · November 2, 2026');
  assert.match(cashSettings.example, /Suppose one person has \$12,000 in settled, eligible cash awaiting investment across enrolled taxable self-directed individual accounts/);
  assert.match(cashSettings.example, /Both balances below earn the same base interest rate under the program/);
  assert.deepEqual(cashSettings.records.map(({ label, amount }) => [label, amount]), [
    ['Brokerage-held cash', '$10,000'],
    ['Bank sweep', '$2,000'],
  ]);
  assert.match(cashSettings.records[0].detail, /at the brokerage.*cash available for future trades/);
  assert.match(cashSettings.records[1].detail, /FDIC insurance can apply after placement at an insured bank if pass-through requirements are met/);
});

test('the cash checklist preserves the different limits, statement checks and turn-off path with primary sources', () => {
  const [broker, bank, setting] = cashSettings.checks;
  assert.match(broker.text, /legal name on your statement.*SIPC member directory/);
  assert.match(broker.text, /If a member fails.*missing eligible securities and cash held to buy securities.*up to \$500,000 per customer in each separate capacity, including up to \$250,000 for cash/);
  assert.match(broker.text, /SIPC excludes market losses/);
  assert.match(bank.text, /each program bank’s balances, interest rate and interest earned on the statement.*other deposits.*same ownership category/);
  assert.match(bank.text, /insured bank failures.*\$250,000 per depositor, per insured bank, per ownership category/);
  assert.match(setting.text, /Account → Menu → Investing → High-Yield Cash program.*Disable High-Yield Cash/);
  assert.match(setting.text, /Manzil says its U\.S\. self-directed Trading product offers no interest-bearing accounts and names Alpaca Securities LLC as custodian/);
  assert.equal(cashSettings.filename, 'flow-uninvested-cash-checklist.txt');
  assert.equal(cashSettings.downloadPath, '/nyc/investing/examples/flow-uninvested-cash-checklist.txt');
  assert.equal(cashSettings.downloadLabel, 'Download the cash checklist');

  const sources = cashSettings.checks.flatMap(check => check.sources.map(source => source.url));
  assert.deepEqual(sources, [
    'https://cdn.robinhood.com/assets/robinhood/legal/IntraFi%20Network%20Deposit%20Sweep%20Program%20Agreement.pdf#page=2',
    'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/investor-bulletin-sipc-protection-part-1-sipc-basics',
    'https://www.sipc.org/list-of-members',
    'https://cdn.robinhood.com/assets/robinhood/legal/IntraFi%20Network%20Deposit%20Sweep%20Program%20Agreement.pdf#page=10',
    'https://www.fdic.gov/resources/deposit-insurance/faq',
    'https://banks.data.fdic.gov/bankfind-suite/bankfind',
    'https://robinhood.com/us/en/support/articles/high-yield-cash-program/#Howtoenableit',
    'https://www.manzil.co/halal-invest/trading',
  ]);

  const exportText = formatCashSettings();
  assert.ok(exportText.startsWith(cashSettings.heading + '\n' + cashSettings.intro));
  assert.ok(exportText.includes(cashSettings.period + '\n' + cashSettings.example));
  for (const { label, amount, detail } of cashSettings.records) assert.ok(exportText.includes(`${label} · ${amount} · ${detail}`));
  for (const { title, text, sources: citations } of cashSettings.checks) {
    assert.ok(exportText.includes(title + '\n' + text));
    for (const source of citations) assert.ok(exportText.includes(`${source.title} — ${source.url}`));
  }
});
