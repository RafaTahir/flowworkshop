import test from 'node:test';
import assert from 'node:assert/strict';
import { annualBalances, annualCostRows, annualCostsCheckedOn, annualFeeShare } from '../src/features/entry/investingAnnualCosts.ts';
import { annualBalances as routeBalances } from '../src/features/entry/investingFilters.ts';
import { annualComparisonFor, investingFilters, investingProducts } from '../src/features/entry/investingResearchData.ts';
import { investingCostWorkbook } from '../src/features/entry/investingCostWorkbook.ts';
import { buildSelectionWorkbook } from '../src/lib/selectionWorkbook.ts';
import { investingCostVisuals } from '../src/features/entry/investingCostReport.ts';
import { screeningBenchmark } from '../src/features/cities/marketSignals/newYorkInvesting.ts';
import { buildCityDataWorkbook } from '../src/features/cities/cityDataWorkbook.ts';
import { musaffaPremium, zoyaPro } from '../src/features/nyc/screeningPlans.ts';
import ExcelJS from 'exceljs';

test('fee shares distinguish a pricing range, two options, no monthly fee and an unmet minimum', () => {
  const at = (balance, name) => annualFeeShare(annualCostRows(balance).find(row => row.name === name), balance);
  assert.equal(at(25000, 'Wahed Invest'), '0.24%–0.73%');
  assert.equal(at(1000, 'Musaffa Premium'), '20% or 24%');
  assert.equal(at(100, 'Robinhood self-directed cash account'), '0%');
  assert.equal(at(100, 'Musaffa Managed'), '');
});

test('annual fee exports keep the selection, assumptions and linked sources for each balance', () => {
  for (const balance of annualBalances) {
    for (const filter of Object.keys(investingFilters)) {
      const costs = annualComparisonFor(filter, balance);
      const [fees, assumptions, sources] = investingCostWorkbook(filter, balance).sheets;
      assert.deepEqual(fees.rows.map(row => row.slice(0, 3)), costs.map(cost => [
        cost.name, cost.proposed ? 'Proposed' : cost.name === 'Penny Pro' ? 'Apple / web' : 'Published', cost.amount,
      ]));
      assert.deepEqual(assumptions.rows.map(row => row[3]), costs.map(cost => cost.basis));
      assert.deepEqual(sources.rows.map(row => row[1].hyperlink),
        costs.flatMap(cost => [cost.source, ...(cost.references ?? [])].map(source => source.url)));
    }
  }
});

test('Penny’s two published quotes retain their source and billing interval in the city and investing guides', () => {
  assert.deepEqual(screeningBenchmark.points.filter(row => row.label.startsWith('Penny')), [
    { label: 'Penny · US App Store list', value: 4.99 }, { label: 'Penny · website', value: 6.99 },
  ]);
  assert.match(screeningBenchmark.note, /appears twice/);
  const { table, chart } = investingCostVisuals('screening', 10000);
  assert.deepEqual(table.rows.find(row => row[0] === 'Penny Pro'),
    ['Penny Pro', '$19.99 or $29.99 yearly', '0.2% or 0.3%', 'App Store or website']);
  assert.deepEqual(chart.points.filter(point => point.label.startsWith('Penny')), [
    { label: 'Penny Pro · App Store list', value: 19.99 }, { label: 'Penny Pro · website', value: 29.99 },
  ]);
  const penny = investingProducts.find(product => product.name === 'Penny Pro');
  assert.ok(penny.cost.includes('$4.99/month or $19.99/year') && penny.cost.includes('$6.99/month or $29.99/year'));
  assert.ok(penny.sources.some(({ url }) => url === 'https://www.getpenny.org/methodology'));
});

test('NYC lists each monthly screening price once per provider and compares twelve payments with the proposed $60', async () => {
  assert.equal(zoyaPro.storeMonthly[1], zoyaPro.standardMonthly);
  assert.deepEqual(screeningBenchmark.points.filter(row => row.label.startsWith('Zoya')).map(row => row.value), [9.99, 14.99]);
  assert.deepEqual(screeningBenchmark.points.filter(row => row.label.startsWith('Musaffa')).map(row => row.value), [14.99, 18, 20]);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildCityDataWorkbook('new-york', ['competition']));
  const sheet = book.getWorksheet('Investing subscriptions');
  const annual = book.getWorksheet('Screening prices');
  assert.equal(annual.getCell('A6').value, 5);
  assert.equal(annual.getCell('F7').result, -0.12);
  assert.equal(annual.getCell('G7').result, -40.01);
  assert.match(sheet.getCell('A3').text, /monthly checkout quote.*12 monthly payments.*prepaid discounts/);
  assert.equal(sheet.conditionalFormattings[0].ref, 'B6:B13');
  const payments = [59.88, 83.88, 84, 119.88, 179.88, 179.88, 216, 240];
  const gaps = [-0.12, 23.88, 24, 59.88, 119.88, 119.88, 156, 180];
  for (const [i, { label, value }] of screeningBenchmark.points.entries()) {
    const n = 6 + i;
    assert.equal(sheet.getCell('A' + n).text, label);
    assert.equal(sheet.getCell('B' + n).value, value);
    assert.equal(sheet.getCell('C' + n).value, null);
    const total = sheet.getCell('D' + n);
    for (const expr of [`ISNUMBER(B${n})`, `ISNUMBER(C${n})`, `ISBLANK(C${n})`, 'Check price', '*12']) assert.ok(total.formula.includes(expr));
    assert.equal(total.result, payments[i]);
    assert.ok(sheet.getCell('E' + n).formula.includes(`D${n}-60`));
    assert.equal(sheet.getCell('E' + n).result, gaps[i]);
  }
  const links = book.getWorksheet('Sources').getColumn(2).values;
  for (const { url } of [zoyaPro.storeSource, zoyaPro.standardSource, musaffaPremium.storeSource, musaffaPremium.feeSource]) {
    assert.ok(links.some(cell => cell?.hyperlink === url));
    assert.ok(investingProducts.some(product => product.sources.some(source => source.url === url)));
  }
});

test('halal.sh Plus compares one prepaid year with twelve monthly payments and excludes the trial', () => {
  assert.match(screeningBenchmark.scope, /Four providers/);
  assert.deepEqual(screeningBenchmark.points.map(point => point.value), [4.99, 6.99, 7, 9.99, 14.99, 14.99, 18, 20]);
  assert.equal(screeningBenchmark.points[2].label, 'halal.sh Plus');
  assert.match(screeningBenchmark.note, /free alerts for three stocks/);
  assert.ok(screeningBenchmark.sources.some(source => source.url === 'https://halal.sh/plans'));
  const shares = ['70% or 84%', '7% or 8.4%', '0.7% or 0.84%', '0.28% or 0.34%'];
  for (const [index, balance] of annualBalances.entries()) {
    const rows = annualComparisonFor('screening', balance);
    assert.equal(rows.length, 5);
    assert.equal(rows[3].name, 'Penny Pro');
    const plus = rows[4];
    assert.equal(plus.name, 'halal.sh Plus');
    assert.equal(plus.secondFeeKind, 'alternative');
    assert.match(plus.basis, /USD before tax.*annual payment costs \$70.*Twelve monthly payments of \$7 total \$84/);
    assert.match(plus.basis, /exclude the 14-day trial.*section 15.*3 stocks after signup/);
    assert.equal(plus.source.url, 'https://halal.sh/plans');
    assert.deepEqual(plus.references.map(link => link.url), ['https://halal.sh/terms', 'https://halal.sh/']);
    const { table, chart } = investingCostVisuals('screening', balance);
    assert.deepEqual(table.rows[4], ['halal.sh Plus', '$70 or $84', shares[index], 'Prepaid or monthly · trial excluded']);
    assert.deepEqual(chart.points.slice(-2), [
      { label: 'halal.sh Plus · prepaid', value: 70 }, { label: 'halal.sh Plus · 12 payments', value: 84 },
    ]);
  }
  assert.match(investingCostWorkbook('screening', 100).sheets[2].description, /halal\.sh Plus checked 2026-12-14/);
  assert.doesNotMatch(investingCostWorkbook('fund', 100).sheets[2].description, /halal\.sh/);
});

test('annual fee Excel cells distinguish alternatives, ranges, zero fees and unavailable accounts', async () => {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await buildSelectionWorkbook(investingCostWorkbook('all', 100)));
  const fees = book.getWorksheet('Annual costs');
  const prices = new Map();
  fees.eachRow((row, number) => {
    if (number >= 6) prices.set(row.getCell('A').value, [row.getCell('D').value, row.getCell('F').value]);
  });
  assert.deepEqual(prices.get('Robinhood self-directed cash account'), [0, null]);
  assert.deepEqual(prices.get('Musaffa Managed'), [null, null]);
  assert.deepEqual(prices.get('Zoya Pro'), [59.99, 119.99]);
  assert.deepEqual(prices.get('Musaffa Premium'), [200, 240]);
  assert.deepEqual(prices.get('Penny Pro'), [19.99, 29.99]);
  assert.deepEqual(prices.get('halal.sh Plus'), [70, 84]);
  assert.equal(fees.getCell('A10').value, 'halal.sh Plus');
  assert.equal(fees.getCell('E10').result, 0.7);
  assert.equal(fees.getCell('G10').result, 0.84);
  assert.match(book.getWorksheet('Assumptions').getCell('D10').value, /exclude the 14-day trial/);
  assert.deepEqual(prices.get('Wahed Invest'), [60, 60.49]);
  assert.equal(fees.getCell('E6').result, 0.6);
  assert.match(fees.getCell('E6').formula, /D6\/100/);
  assert.match(fees.getCell('G7').formula, /F7\/100/);
  assert.equal(fees.conditionalFormattings[0].rules[0].type, 'dataBar');
  assert.equal(book.getWorksheet('Sources').getCell('B6').hyperlink, 'https://flowworkshop.vercel.app/nyc/investing/pilot');
});

test('annual costs share the route presets and cover each product plus a marked proposed price', () => {
  assert.equal(annualBalances, routeBalances);
  assert.deepEqual(annualBalances, [100, 1000, 10000, 25000]);
  assert.match(annualCostsCheckedOn, /^\d{4}-\d{2}-\d{2}$/);
  for (const balance of annualBalances) {
    const rows = annualCostRows(balance);
    assert.deepEqual(rows.filter(row => !row.proposed).map(({ name, kind }) => [name, kind]),
      investingProducts.map(({ name, kind }) => [name, kind]));
    const [proposed, ...otherProposals] = rows.filter(row => row.proposed);
    assert.ok(proposed);
    assert.equal(rows[0], proposed);
    assert.equal(otherProposals.length, 0);
    assert.equal(proposed.kind, 'screening');
    assert.equal(proposed.amount, '$60');
    const shares = { 100: '60%', 1000: '6%', 10000: '0.6%', 25000: '0.24%' };
    assert.ok(proposed.basis.includes(shares[balance] + ' of this example balance'));
    assert.match(proposed.basis, /Twelve \$5 payments.*collects no payments/);
    assert.match(proposed.source.url, /\/nyc\/investing\/pilot$/);
    for (const { source, references = [] } of rows) {
      for (const link of [source, ...references]) {
        assert.ok(link.title);
        assert.equal(new URL(link.url).protocol, 'https:');
      }
    }
  }
  assert.throws(() => annualCostRows(100000), RangeError);
});

test('named fee examples follow the legal tiers and only price the relevant fee', () => {
  function examples(name) {
    return annualBalances.map(balance => annualCostRows(balance).find(row => row.name === name));
  }
  function amounts(name) {
    return examples(name).map(row => row.amount);
  }
  assert.deepEqual(amounts('Musaffa Self-Directed'), ['$60', '$60', '$60', '$62.50']);
  assert.deepEqual(amounts('Manzil Trading'), ['$48.40', '$52', '$88', '$148']);
  assert.deepEqual(amounts('Musaffa Managed'), ['Below $500 minimum', '$60', '$120', '$187.50']);
  assert.deepEqual(amounts('Wahed Invest'), ['$60–$60.49', '$60–$64.90', '$60–$109', '$60–$182.50']);
  assert.deepEqual(amounts('SPUS'), ['$0.45', '$4.50', '$45', '$112.50']);
  assert.deepEqual(amounts('HLAL'), ['$0.50', '$5', '$50', '$125']);
  assert.deepEqual(amounts('Zoya Pro'), annualBalances.map(() => '$59.99–$119.99 yearly'));
  assert.deepEqual(amounts('Musaffa Premium'), annualBalances.map(() => '$200 or $240'));
  assert.deepEqual(amounts('Penny Pro'), annualBalances.map(() => '$19.99 or $29.99 yearly'));
  for (const row of examples('Penny Pro')) {
    assert.equal(row.secondFeeKind, 'listings');
    assert.ok(row.basis.includes('$59.88 or $83.88'));
    assert.ok(row.source.url.startsWith('https://apps.apple.com/us/'));
    assert.ok(row.references.some(item => item.url === 'https://www.getpenny.org/'));
  }
  assert.deepEqual(amounts('Robinhood self-directed cash account'), annualBalances.map(() => '$0'));
  assert.deepEqual(amounts('Robinhood Gold'), annualBalances.map(() => '$50 or $60'));
  assert.match(examples('Musaffa Self-Directed')[0].basis, /\$100.*\$15.*cash for fees/);
  assert.match(examples('Musaffa Managed')[0].basis, /\$500 to start.*may waive/);

  const direct = examples('Musaffa Self-Directed').at(-1);
  assert.match(direct.basis, /0\.25%.*\$24,000–\$99,999 advised.*Apple separately lists Invest Monthly at \$15/);
  assert.match(direct.source.url, /Form-ADV-Part-2A\.pdf#page=11$/);
  const manzil = examples('Manzil Trading')[1];
  assert.equal(manzil.kind, 'selfDirected');
  assert.match(manzil.basis, /Standard Core plan with the full example balance invested.*\$48 a year plus 0\.40% of invested assets.*excludes uninvested cash.*separate broker or fund fees/);
  assert.equal(manzil.source.url, 'https://www.manzil.co/halal-invest/trading');
  assert.deepEqual(manzil.references.map(reference => reference.url), [
    'https://reports.adviserinfo.sec.gov/crs/crs_308500.pdf',
    'https://www.manzil.co/services-agreement#page=9',
  ]);
  const manzilProduct = investingProducts.find(product => product.name === manzil.name);
  assert.equal(manzilProduct.price, '$48/year + 0.40% of invested assets on Core');
  assert.match(manzilProduct.cost, /\$100 in assets.*fully invested.*\$88 a year.*\$48 fixed fee billed at \$4 a month.*waived at \$100,000/);
  assert.match(examples('Musaffa Managed').at(-1).basis, /0\.75%.*\$15,000–\$99,999 managed.*Fund expenses/);
  const wahed = examples('Wahed Invest')[0];
  assert.match(wahed.basis, /0%–100% fee-eligible holdings.*combined balance.*net liquidation value.*exempts Wahed-fund holdings.*Fund and some custody expenses/);
  assert.match(wahed.source.url, /BRCHR_VRSN_ID=1060902#page=6$/);
  assert.match(examples('SPUS')[0].basis, /0\.45%.*full balance is held in SPUS.*bid–ask spread/);
  const hlal = examples('HLAL')[0];
  assert.equal(hlal.kind, 'fund');
  assert.match(hlal.basis, /0\.50%.*full balance is held in HLAL.*Brokerage charges and the bid–ask spread/);
  assert.equal(hlal.source.url, 'https://www.sec.gov/Archives/edgar/data/1683471/000089418926029110/hlalsummary.htm');
  const hlalProduct = investingProducts.find(product => product.name === hlal.name);
  assert.equal(hlalProduct.price, '0.50% annual fund operating expenses');
  assert.deepEqual(hlalProduct.sources[0], hlal.source);
  assert.match(examples('Zoya Pro')[0].basis, /one-year Pro listings.*Twelve monthly payments.*\$119\.88 or \$179\.88.*checkout/);
  assert.match(examples('Zoya Pro')[0].basis, /help center lists \$14\.99\/month or \$119\.99\/year/);
  assert.equal(examples('Zoya Pro')[0].references[0].url, 'https://help.zoya.finance/en/articles/8307704-how-much-does-zoya-pro-cost');
  assert.match(investingProducts.find(product => product.name === 'Zoya Pro').cost, /one-year plans from \$59\.99 to \$119\.99.*\$119\.88 or \$179\.88/);
  const premium = examples('Musaffa Premium')[0];
  assert.equal(premium.kind, 'screening');
  assert.match(premium.basis, /research subscription.*\$200 prepaid year or twelve \$20 monthly payments.*Advisory accounts use separate fee schedules/);
  assert.match(premium.source.url, /Form-ADV-Part-2A\.pdf#page=13$/);
  const premiumProduct = investingProducts.find(product => product.name === premium.name);
  assert.equal(premiumProduct.price, '$20/month or $200 prepaid for one year');
  assert.match(premiumProduct.summary, /detailed stock and ETF compliance reports/);
  assert.match(premiumProduct.service, /non-advisory service.*advisory fee schedules/);
  assert.deepEqual(premiumProduct.sources[0], premium.source);
  assert.match(premium.basis, /U\.S\. brochure price/);
  for (const text of [premium.basis, premiumProduct.cost]) {
    assert.match(text, /App Store lists Premium offers at \$14\.99 or \$18 per month and \$89\.99 or \$144\.99 per year/);
  }
  assert.ok(premium.references.some(ref => ref.url === 'https://apps.apple.com/us/app/musaffa-halal-investing-app/id1614624968'));
  assert.match(examples('Robinhood self-directed cash account')[0].basis, /maintenance.*\$0 commissions.*Regulatory sale and outgoing transfer fees/);
  for (const balance of annualBalances) {
    const cash = annualCostRows(balance).find(row => row.name === 'Robinhood self-directed cash account');
    assert.equal(cash.amount, '$0');
    assert.equal(cash.basis.includes('costs $100, the entire example balance'), balance === 100);
  }
  assert.match(examples('Robinhood Gold')[0].basis, /\$50 annual payment or twelve \$5 monthly payments/);
});
