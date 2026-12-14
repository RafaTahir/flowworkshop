import { annualBalances, type AnnualBalance, type InvestingFilter } from './investingFilters.ts';
import { halalSh } from '../nyc/halalSh.ts';
import { pennyPriceNote, pennyPro } from '../nyc/pennyPro.ts';

export { annualBalances, type AnnualBalance } from './investingFilters.ts';

export const annualCostsCheckedOn = '2026-12-03';

type FeeSource = { title: string; url: string };

export type AnnualCostRow = {
  name: string;
  kind: Exclude<InvestingFilter, 'all'>;
  amount: string;
  feeUsd: number | null;
  secondFeeUsd?: number;
  secondFeeKind?: 'upper' | 'alternative' | 'listings';
  basis: string;
  source: FeeSource;
  references?: readonly FeeSource[];
  proposed?: true;
};

export const musaffaPremium = {
  monthly: 20,
  prepaidAnnual: 200,
  storePrices: 'The U.S. App Store lists Premium offers at $14.99 or $18 per month and $89.99 or $144.99 per year. Check which offer appears at checkout.',
  storeSource: { title: 'Musaffa U.S. App Store purchases', url: 'https://apps.apple.com/us/app/musaffa-halal-investing-app/id1614624968' },
  feeSource: { title: 'Musaffa U.S. Premium fee in Form ADV, Item 5C', url: 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=13' },
  featureSource: { title: 'Musaffa app features and Premium FAQ', url: 'https://musaffa.com/halal-investing-app/#faq' },
};

export const zoyaStandardPriceSource = {
  title: 'Zoya’s published U.S. Pro prices',
  url: 'https://help.zoya.finance/en/articles/8307704-how-much-does-zoya-pro-cost',
};

export const robinhoodOutboundTransfer = {
  fee: 100,
  source: { title: 'Robinhood · Outbound transfers and fees', url: 'https://robinhood.com/us/en/support/articles/transfer-stocks-out-of-your-robinhood-account/' },
};

const manzilInvestedAssetRate = 0.004;
export const manzilTrading = {
  name: 'Manzil Trading',
  annualFixedFee: 48,
  assetFeeLabel: `${(manzilInvestedAssetRate * 100).toFixed(2)}%`,
  minimumAssets: 100,
  subscriptionWaiverAssets: 100000,
  feeSource: { title: 'Manzil Trading U.S. pricing and account minimums', url: 'https://www.manzil.co/halal-invest/trading' },
  relationshipSource: { title: 'Manzil September 2026 relationship summary (SEC IAPD)', url: 'https://reports.adviserinfo.sec.gov/crs/crs_308500.pdf' },
  billingSource: { title: 'Manzil self-directed trading agreement, Appendix B', url: 'https://www.manzil.co/services-agreement#page=9' },
};

const hlalOperatingExpenseRate = 0.005;
export const hlalFund = {
  name: 'HLAL',
  expenseLabel: `${(hlalOperatingExpenseRate * 100).toFixed(2)}%`,
  source: {
    title: 'HLAL September 2026 summary prospectus (SEC EDGAR)',
    url: 'https://www.sec.gov/Archives/edgar/data/1683471/000089418926029110/hlalsummary.htm',
  },
};

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const musaffaAccountMinimums = {
  title: 'Musaffa account minimums, Form ADV Item 7',
  url: 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=16',
};

function dollars(amount: number) {
  return currency.format(amount).replace(/\.00$/, '');
}

const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 });

export function annualFeeShare(row: AnnualCostRow, balance: AnnualBalance): string {
  if (row.feeUsd === null) return '';
  const share = percent.format(row.feeUsd / balance);
  if (row.secondFeeUsd === undefined) return share;
  const separator = row.secondFeeKind === 'upper' ? '–' : ' or ';
  return share + separator + percent.format(row.secondFeeUsd / balance);
}

function annualFee(feeUsd: number) {
  return { amount: dollars(feeUsd), feeUsd: Math.round(feeUsd * 100) / 100 };
}

function feePair(feeUsd: number, secondFeeUsd: number, separator: '–' | ' or ', suffix = '') {
  return {
    amount: dollars(feeUsd) + separator + dollars(secondFeeUsd) + suffix,
    feeUsd: Math.round(feeUsd * 100) / 100,
    secondFeeUsd: Math.round(secondFeeUsd * 100) / 100,
    secondFeeKind: separator === '–' ? 'upper' as const : 'alternative' as const,
  };
}

function manzilTradingFee(fullyInvestedBalance: AnnualBalance) {
  return annualFee(manzilTrading.annualFixedFee + fullyInvestedBalance * manzilInvestedAssetRate);
}

export function manzilTradingAnnualAmount(fullyInvestedBalance: AnnualBalance) {
  return manzilTradingFee(fullyInvestedBalance).amount;
}

export function annualCostRows(balance: AnnualBalance): AnnualCostRow[] {
  if (!annualBalances.includes(balance)) throw new RangeError('Choose one of the example balances.');

  const selfDirectedAssetFee = balance >= 24000;
  const managedAssetFee = balance >= 15000;
  const managedMonthlyFee = balance < 5000 ? 5 : 10;

  return [
    {
      name: 'Proposed $5 screening plan', kind: 'screening', proposed: true,
      ...annualFee(5 * 12),
      basis: 'Twelve $5 payments for screening explanations and alerts would equal '
        + (60 / balance).toLocaleString('en-US', { style: 'percent', maximumFractionDigits: 2 })
        + ' of this example balance. The pilot asks volunteers to choose an option and collects no payments.',
      source: { title: 'Flow screening price test', url: 'https://flowworkshop.vercel.app/nyc/investing/pilot' },
    },
    {
      name: 'Zoya Pro', kind: 'screening',
      ...feePair(59.99, 119.99, '–', ' yearly'),
      basis: `U.S. App Store one-year Pro listings. Twelve monthly payments at $9.99 or $14.99 total ${dollars(9.99 * 12)} or ${dollars(14.99 * 12)}, respectively. Zoya’s help center lists $14.99/month or $119.99/year for the U.S. Check your offer at checkout. Tax may apply.`,
      source: { title: 'Zoya U.S. App Store purchases', url: 'https://apps.apple.com/us/app/zoya-halal-investing-app/id1447547610' },
      references: [zoyaStandardPriceSource],
    },
    {
      name: 'Musaffa Premium', kind: 'screening',
      ...feePair(musaffaPremium.prepaidAnnual, musaffaPremium.monthly * 12, ' or '),
      basis: `U.S. brochure price for the research subscription. One ${dollars(musaffaPremium.prepaidAnnual)} prepaid year or twelve ${dollars(musaffaPremium.monthly)} monthly payments. Advisory accounts use separate fee schedules. ${musaffaPremium.storePrices}`,
      source: musaffaPremium.feeSource,
      references: [musaffaPremium.featureSource, musaffaPremium.storeSource],
    },
    {
      name: pennyPro.name, kind: 'screening',
      ...feePair(pennyPro.purchases.yearly, pennyPro.advertised.yearly, ' or ', ' yearly'),
      secondFeeKind: 'listings',
      basis: pennyPriceNote + ' Twelve monthly payments would total ' + dollars(pennyPro.purchases.monthly * 12)
        + ' or ' + dollars(pennyPro.advertised.monthly * 12) + '. The two yearly figures are separate published quotes.',
      source: pennyPro.apple,
      references: [pennyPro.website, pennyPro.method],
    },
    {
      name: halalSh.name, kind: 'screening',
      ...feePair(halalSh.annual, halalSh.monthly * 12, ' or '),
      basis: `Regular website prices in USD before tax. One annual payment costs ${dollars(halalSh.annual)}. Twelve monthly payments of ${dollars(halalSh.monthly)} total ${dollars(halalSh.monthly * 12)}. `
        + `Both totals exclude the 14-day trial described in section 15 of the terms. Only the Plus subscription is counted. Free monitoring covers up to ${halalSh.freeLimit} stocks after signup.`,
      source: halalSh.plans,
      references: [halalSh.terms, halalSh.home],
    },
    {
      name: 'Musaffa Self-Directed', kind: 'selfDirected',
      ...annualFee(selfDirectedAssetFee ? balance * 0.0025 : 5 * 12),
      basis: (selfDirectedAssetFee ? 'Direct advisory fee of 0.25% a year on $24,000–$99,999 advised.' : 'Direct advisory fee of $5 a month below $24,000 advised.')
        + (balance === 100 ? ' The standard opening minimum is $100. Of that, $15 is initially held as cash for fees. That cash remains yours.' : '')
        + ' Apple separately lists Invest Monthly at $15, or $180 for twelve payments. Confirm which charges apply to your account.',
      source: { title: 'Musaffa adviser brochure, Item 5', url: 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=11' },
      references: [
        { title: 'Musaffa direct self-directed pricing and exclusions', url: 'https://musaffa.com/halal-investing-pricing/' },
        musaffaPremium.storeSource,
        musaffaAccountMinimums,
      ],
    },
    {
      name: manzilTrading.name,
      kind: 'selfDirected',
      ...manzilTradingFee(balance),
      basis: `Standard Core plan with the full example balance invested. ${dollars(manzilTrading.annualFixedFee)} a year plus ${manzilTrading.assetFeeLabel} of invested assets. The percentage fee excludes uninvested cash. Account terms and separate broker or fund fees can vary.`
        + (balance === manzilTrading.minimumAssets ? ' This balance meets the $100 Core minimum.' : ''),
      source: manzilTrading.feeSource,
      references: [manzilTrading.relationshipSource, manzilTrading.billingSource],
    },
    {
      name: 'Robinhood self-directed cash account', kind: 'selfDirected',
      ...annualFee(0),
      basis: 'Account opening and maintenance. Robinhood charges $0 commissions for U.S.-listed stocks and ETFs in the app or website. Regulatory sale and outgoing transfer fees are separate.'
        + (balance === robinhoodOutboundTransfer.fee ? ' A full or partial outgoing brokerage transfer through ACATS costs ' + dollars(robinhoodOutboundTransfer.fee) + ', the entire example balance.' : ''),
      source: { title: 'Robinhood U.S. account and trading fees', url: 'https://robinhood.com/us/en/support/articles/trading-fees-on-robinhood/' },
      references: [{ title: 'Robinhood Financial standard fee schedule', url: 'https://cdn.robinhood.com/assets/robinhood/legal/RHF%20Fee%20Schedule.pdf#page=1' }, robinhoodOutboundTransfer.source],
    },
    {
      name: 'Wahed Invest', kind: 'managed',
      ...feePair(60, 60 + balance * 0.0049, '–'),
      basis: 'Wrap bounds at 0%–100% fee-eligible holdings. $60 fixed plus 0.49% on the eligible portion of the combined balance. Wahed uses the greater of portfolio or net liquidation value and exempts Wahed-fund holdings from the percentage charge. Fund and some custody expenses are separate.'
        + (balance === 100 ? ' This balance meets Wahed’s $100 U.S. starting minimum.' : ''),
      source: { title: 'Wahed October 2026 wrap brochure (SEC IAPD)', url: 'https://files.adviserinfo.sec.gov/IAPD/Content/Common/crd_iapd_Brochure.aspx?BRCHR_VRSN_ID=1060902#page=6' },
      references: [{ title: 'Wahed U.S. pricing and holdings calculator', url: 'https://www.wahed.com/pricing' },
        { title: 'Wahed U.S. account minimum and eligibility', url: 'https://www.wahed.com/us/faqs' }],
    },
    {
      name: 'Musaffa Managed', kind: 'managed',
      ...(balance < 500 ? { amount: 'Below $500 minimum', feeUsd: null }
        : annualFee(managedAssetFee ? balance * 0.0075 : managedMonthlyFee * 12)),
      basis: balance < 500
        ? 'Musaffa lists $500 to start its managed portfolio. It may waive the minimum individually. This example uses the published terms.'
        : (managedAssetFee ? 'Annual wrap fee of 0.75% on $15,000–$99,999 managed.' : `Wrap fee of ${dollars(managedMonthlyFee)} a month at this balance.`)
          + ' Fund expenses and certain custody charges can apply separately.',
      source: { title: 'Musaffa managed wrap brochure, Item 4', url: 'https://musaffa.com/assets/20260518_Musaffa-Wrap-Fee-Program-Brochure.pdf#page=5' },
      references: [{ title: 'Musaffa managed pricing tiers', url: 'https://musaffa.com/managed-investing-pricing/' }, musaffaAccountMinimums],
    },
    {
      name: 'SPUS', kind: 'fund',
      ...annualFee(balance * 0.0045),
      basis: 'Annual fund operating expenses of 0.45%, assuming the full balance is held in SPUS. Brokerage costs and the bid–ask spread can apply separately.',
      source: { title: 'SPUS March 2026 summary prospectus (SEC EDGAR)', url: 'https://www.sec.gov/Archives/edgar/data/1742912/000199937126007133/spus-497k_033026.htm' },
    },
    {
      name: hlalFund.name, kind: 'fund',
      ...annualFee(balance * hlalOperatingExpenseRate),
      basis: `Annual fund operating expenses of ${hlalFund.expenseLabel}, assuming the full balance is held in HLAL. Brokerage charges and the bid–ask spread can apply separately.`,
      source: hlalFund.source,
    },
    {
      name: 'Robinhood Gold', kind: 'mainstream',
      ...feePair(50, 5 * 12, ' or '),
      basis: 'Optional membership. One $50 annual payment or twelve $5 monthly payments after any trial. Brokerage and margin charges are separate.',
      source: { title: 'Robinhood Gold Agreement', url: 'https://cdn.robinhood.com/assets/robinhood/legal/Robinhood%20Gold%20Agreement.pdf#page=1' },
    },
  ];
}
