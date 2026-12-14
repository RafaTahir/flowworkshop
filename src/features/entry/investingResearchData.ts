import { defaultAnnualBalance, investingFilters, readAnnualBalance, type AnnualBalance, type InvestingFilter } from './investingFilters.ts';
import { spokenNumber } from '../voice/spokenValues.ts';
import { benchmarkText } from './investingBenchmarks.ts';
import { pennyPriceNote, pennyPro } from '../nyc/pennyPro.ts';
import { freeAlertQuestion, halalSh } from '../nyc/halalSh.ts';
import { screeningPriceCheck, zoyaPro } from '../nyc/screeningPlans.ts';
import { annualCostRows, hlalFund, manzilTrading, manzilTradingAnnualAmount, musaffaPremium, robinhoodOutboundTransfer, zoyaStandardPriceSource } from './investingAnnualCosts.ts';
import { formatScreeningExample, screeningExampleViews } from './screeningExample.ts';
import { formatDividendPurification } from './dividendPurification.ts';
import { defaultShares, type ExampleShares } from './historicalPayments.ts';
import { formatFundHoldings, fundHoldings } from './fundHoldings.ts';
import { cashSettings, formatCashSettings } from './cashSettings.ts';
import { investorMobileTrading, investorParticipation, investorParticipationReading } from '../nyc/investorParticipation.ts';
import { baruchMusaffa, baruchScreeningPractice } from '../nyc/baruchScreeningPractice.ts';
import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { boroughInvestingPlanPath } from './boroughInvestingRoute.ts';
import { brooklynFinancialEducation } from '../nyc/brooklynFinancialEducation.ts';
import { habibiTechSummit } from '../nyc/habibiTechSummit.ts';
import { householdSpending } from '../nyc/householdSpending.ts';
import { nycBankingBarriers } from '../nyc/nycBankingBarriers.ts';
import { queensLanguageAccess } from '../nyc/queensLanguageAccess.ts';
import { queensMuseumWorkshopFinding } from '../nyc/queensMuseumWorkshop.ts';
import { statenIslandFinancialEducation } from '../nyc/statenIslandFinancialEducation.ts';
import { statenIslandInvestHalal } from '../nyc/statenIslandInvestHalal.ts';
import { halalInvestingInterest } from '../nyc/halalInvestingInterest.ts';
import { screeningSource } from '../pilot/screeningTally.ts';
import { screeningRecruitment } from '../pilot/screeningRecruitment.ts';
import { paidPilotChannelFinding, paidPilotRoute } from '../pilot/paidPilotGuide.ts';
import { screeningPilotPath } from '../pilot/screeningPilotRoute.ts';
import { paidPilotTerms } from '../pilot/paidPilotRenewal.ts';

export { investingFilters, type InvestingFilter } from './investingFilters.ts';

export interface InvestingSource {
  title: string;
  url: string;
}

export const investingReview = { date: screeningPriceCheck, label: 'December 3–15, 2026' };
export { investingResearchFilename, investingResearchDownloadPath } from './investingFiles.ts';
export const nycInvestingTakeaway = 'Baruch students practice Shariah stock screening in a simulated portfolio. Test whether NYC investors would pay $5 a month for reports and alerts.';

interface InvestingProduct {
  name: string;
  cashExample?: true;
  kind: Exclude<InvestingFilter, 'all'>;
  price: string;
  period: string;
  summary: string;
  service: string;
  cost: string;
  renewal?: string;
  question: string;
  sources: InvestingSource[];
}

interface InvestingFinding {
  title: string;
  period: string;
  finding: string;
  question: string;
  sources: readonly InvestingSource[];
}

interface InvestingEvidenceGroup {
  title: string;
  local?: boolean;
  findings: InvestingFinding[];
}

const source = (title: string, url: string): InvestingSource => ({ title, url });

export const brokerIdentityCheck = {
  finding: 'In April 2026, New York’s attorney general described a NYC case in which a social media ad led an investor to a group posing as advisers.',
  action: 'For a firm that files Form CRS, search for the firm yourself on Investor.gov. Open its relationship summary and use the listed phone number or website to confirm who made the offer.',
  sources: [
    source('New York Attorney General · April 2026 investment scam alert', 'https://ag.ny.gov/press-release/2026/investor-alert-attorney-general-james-warns-new-yorkers-investment-scams-meta'),
    source('SEC Investor.gov · How to verify who contacted you', 'https://www.investor.gov/protect-your-investments/fraud/types-fraud/impersonation-schemes'),
  ],
};

const musaffaCRS = source('Musaffa relationship summary (SEC IAPD)', 'https://reports.adviserinfo.sec.gov/crs/crs_338525.pdf');
const alpacaReport = source('Alpaca Securities (FINRA BrokerCheck)', 'https://files.brokercheck.finra.org/firm/firm_288202.pdf');
const robinhoodFees = source('Robinhood Financial fee schedule', 'https://cdn.robinhood.com/assets/robinhood/legal/RHF%20Fee%20Schedule.pdf');
const robinhoodEligibility = source('Robinhood US brokerage eligibility', 'https://robinhood.com/us/en/support/articles/what-you-need-to-get-started/');
export const investingCostNote = 'Product cards use a $10,000 example where a balance matters. Plan offers can vary. Broker, fund, and tax costs can apply separately.';
export const annualCostNote = 'Assume the example balance stays the same for a year. Each amount covers the service named. Someone who uses a screening tool and owns a fund could pay both fees.';

export function spokenAnnualBalance(answer: string): AnnualBalance | null {
  const amount = answer.trim().toLowerCase().replace(/[.!?]$/, '')
    .replace(/^(?:please )?(?:show me |choose |use )?/, '').replace(/\s+dollars?$/, '').trim();
  if (!amount || /[%£€]|\b(?:percent|months?)\b/.test(amount)) return null;
  const thousands = amount.match(/^\$?(1|10|25)\s*(?:k|thousand)$/);
  return readAnnualBalance(thousands ? thousands[1] + '000' : spokenNumber(amount === 'a hundred' ? 'one hundred' : amount));
}

export function annualFeeHeading(balance: AnnualBalance) {
  return 'Annual fees at $' + balance.toLocaleString('en-US');
}

export function annualComparisonFor(filter: InvestingFilter, balance: AnnualBalance) {
  return annualCostRows(balance).filter(row => row.proposed || filter === 'all' || row.kind === filter);
}
export const investingDemandNote = 'Local programs show what organizers offered and where. The reported attendance and registration figures describe individual events. NYC subscription uptake and willingness to pay for stock screening still need direct testing.';

export const investingProducts: InvestingProduct[] = [
  {
    name: 'Zoya Pro', kind: 'screening', price: `$${zoyaPro.storeMonthly[0]} or $${zoyaPro.storeMonthly[1]} for one month`, period: 'US iPhone listing',
    summary: 'Stock status is free. Pro adds screening reports, alerts and order entry through supported brokers. A standard Robinhood connection is read-only.',
    service: 'Free users can check a stock’s status under AAOIFI. Pro adds detailed reports, more screening rulebooks, email alerts when a status changes, and screening across all fund holdings. Zoya’s ratings reflect its independent interpretation of each standard. Its read-only AI assistant connector launched November 12, 2026. With paid Pro, consumers can look up business and financial screening reasons and the filing dates behind them. Free trials exclude the connector. In the Zoya app, Pro users can submit buy and sell orders through a supported linked broker. The broker executes the trades, and assets stay in the brokerage account.',
    cost: 'The U.S. App Store lists one-year plans from $59.99 to $119.99. Twelve monthly payments total $119.88 or $179.88 before tax. Zoya’s help center lists $14.99/month or $119.99/year for the U.S. Check your offer at checkout and any separate broker charges.',
    renewal: 'In Zoya, open Explore → Settings and check “Billing via.” Tap “Subscribed until…” to manage renewal through Apple, Google Play or Stripe. Paid access runs through the current billing cycle. To request a refund, contact the original app store or, for Stripe payments, Zoya.',
    question: 'Want to place Robinhood orders from Zoya? Link a dedicated Robinhood Agentic Trading account from a desktop browser first. Once it syncs, select that account when entering an order in the Zoya phone app.',
    sources: [source('US App Store prices', zoyaPro.storeSource.url), zoyaStandardPriceSource,
      screeningSource, source('How Zoya interprets screening standards', 'https://help.zoya.finance/en/articles/4189798-how-does-zoya-screen-stocks-for-shariah-compliance'),
      source('Zoya supported brokers and order routing', 'https://help.zoya.finance/en/articles/8272337-can-i-invest-using-zoya'),
      source('Zoya · Which Robinhood account can place orders?', 'https://help.zoya.finance/en/articles/17570250-how-do-i-trade-with-my-robinhood-account-in-zoya'),
      source('Zoya · Cancel a subscription', 'https://help.zoya.finance/en/articles/12003874-how-do-i-cancel-my-zoya-pro-subscription'),
      source('Zoya · Identify your biller and request a refund', 'https://help.zoya.finance/en/articles/13134471-how-do-i-request-a-refund-for-my-zoya-pro-subscription'),
      source('Robinhood · Which account can an external app trade in?', 'https://robinhood.com/us/en/support/articles/agentic-trading-overview/'),
      source('Zoya assistant connector launch · November 12, 2026', 'https://blog.zoya.finance/introducing-the-zoya-mcp/'),
      source('Zoya assistant connector access and permissions', 'https://help.zoya.finance/en/articles/18355499-what-is-the-zoya-mcp')],
  },
  {
    name: 'Musaffa Premium', kind: 'screening',
    price: `$${musaffaPremium.monthly}/month or $${musaffaPremium.prepaidAnnual} prepaid for one year`,
    period: 'U.S. research subscription · July 13, 2026 Form ADV',
    summary: 'See detailed stock and ETF compliance reports, portfolio tools and advanced research.',
    service: 'Premium provides screening and research tools as a non-advisory service. Self-directed and managed investing accounts have their own advisory fee schedules.',
    cost: `The U.S. brochure lists twelve monthly payments totaling $${musaffaPremium.monthly * 12}, or $${musaffaPremium.prepaidAnnual} prepaid for a year. ${musaffaPremium.storePrices}`,
    renewal: 'Check your receipt. For direct billing, manage your plan in the Musaffa dashboard. For an Apple-billed purchase, open Apple Subscriptions. Musaffa’s terms say recurring access continues through the paid period. Its terms exclude prepaid periods from automatic renewal, and its U.S. brochure lists the one-year prepayment as nonrefundable.',
    question: 'What would I use often enough to justify paying for a year of screening reports?',
    sources: [musaffaPremium.feeSource, musaffaPremium.featureSource, musaffaPremium.storeSource,
      source('Musaffa · Manage a direct subscription', 'https://musaffa.com/pricing/'),
      source('Musaffa · Renewal and cancellation terms, §5.5', 'https://musaffa.com/terms-of-use/'),
      source('Musaffa U.S. brochure · One-year prepaid fees (p. 15)', 'https://musaffa.com/assets/Form-ADV-Part-2A.pdf#page=15'),
      source('Apple · Manage an App Store subscription', 'https://support.apple.com/en-us/118428'),
      source('Musaffa adviser record (SEC IAPD)', 'https://adviserinfo.sec.gov/firm/summary/338525')],
  },
  {
    name: pennyPro.name, kind: 'screening',
    price: `$${pennyPro.purchases.monthly} or $${pennyPro.advertised.monthly} for one month`,
    period: 'US iPhone and web listings · December 14, 2026',
    summary: 'Penny offers a free portfolio check on the web. Its iPhone subscription adds stock screening explanations and alerts when a status changes.',
    service: 'Penny describes its rules as inspired by AAOIFI. It shows the figures behind each check and flags holdings for review. Its methodology explains why the result is educational and does not certify a holding.',
    cost: pennyPriceNote,
    renewal: 'Penny describes automatic renewal. Check the billing date in Apple Subscriptions and cancel at least 24 hours before the period ends.',
    question: 'At $5 a month, what would make a new screener worth choosing over Penny’s free web check or its yearly plan?',
    sources: [pennyPro.apple, pennyPro.website, pennyPro.method,
      source('Apple · Manage an App Store subscription', 'https://support.apple.com/en-us/118428')],
  },
  {
    name: halalSh.name, kind: 'screening',
    price: '$' + halalSh.monthly + '/month or $' + halalSh.annual + '/year',
    period: 'Website in USD · December 14, 2026',
    summary: 'After signup, halal.sh offers free email alerts for three stocks and explains status changes. Plus covers every stock on your watchlist.',
    service: 'Plus can read positions from supported brokers, including Robinhood. It cannot place trades or move money. The screener measures debt against market capitalization. Flow’s fictional example uses assets, so the two methods can give different results.',
    cost: 'Twelve monthly payments total $' + (halalSh.monthly * 12) + ' before tax. The first website trial lasts 14 days, requires a card and renews at the selected rate. Check the currency and tax at checkout. NYC availability and adoption have not been verified.',
    renewal: 'For web billing, open Subscription in your account. Cancel before the trial ends to avoid the first charge. Access continues through the trial or paid period. For store purchases, use Apple or Google subscription settings.',
    question: freeAlertQuestion,
    sources: [halalSh.home, halalSh.plans, halalSh.terms, halalSh.method, halalSh.brokers],
  },
  {
    name: 'Musaffa Self-Directed', kind: 'selfDirected', price: '$5/month below $24,000 advised', period: 'Direct account pricing',
    summary: 'Receive investment recommendations and choose your own trades.',
    service: 'Includes investment recommendations and trading functionality while the investor chooses what to trade. Musaffa’s agreement names Alpaca Securities as the brokerage and custodian. Opening an account requires age and identity checks.',
    cost: 'The provider’s $10,000 example is $60/year. Its direct schedule starts percentage-based fees at $24,000. The US App Store separately lists Invest Monthly at $15. Confirm the offer for your account and check excluded fees.',
    question: 'Which agreement applies to this purchase, and what would I pay for screening alone?',
    sources: [source('Musaffa direct pricing and excluded fees', 'https://musaffa.com/halal-investing-pricing/'),
      source('US App Store prices', 'https://apps.apple.com/us/app/musaffa-halal-investing-app/id1614624968'),
      source('Musaffa trading account agreement', 'https://musaffa.com/trading-customer-agreement/'), musaffaCRS, alpacaReport],
  },
  {
    name: manzilTrading.name, kind: 'selfDirected',
    price: `$${manzilTrading.annualFixedFee}/year + ${manzilTrading.assetFeeLabel} of invested assets on Core`,
    period: 'U.S. Trading plan · September 2026 Form CRS',
    summary: 'Choose and trade U.S. stocks and ETFs screened using Zoya’s AAOIFI methodology.',
    service: 'You choose which stocks to buy from Manzil’s screened list. Manzil describes its U.S. trading accounts as non-interest-bearing. Alpaca Securities LLC executes trades and holds the assets. SEC records show a New York adviser notice filing effective March 25, 2026. Account opening depends on your eligibility and the applicable brokerage agreement.',
    cost: `The published Core minimum is $${manzilTrading.minimumAssets} in assets. At a steady $10,000 fully invested, the standard fee is ${manzilTradingAnnualAmount(10000)} a year. The relationship summary shows the $${manzilTrading.annualFixedFee} fixed fee billed at $${manzilTrading.annualFixedFee / 12} a month. The fixed fee is waived at $${manzilTrading.subscriptionWaiverAssets.toLocaleString('en-US')}. Check your written fee schedule and any separate broker or fund fees.`,
    question: 'Will the screened list cover what I want to buy, and how do the account fees compare with keeping my current broker?',
    sources: [manzilTrading.feeSource, manzilTrading.relationshipSource, manzilTrading.billingSource,
      source('Manzil direct investing and Zoya screening', 'https://salaam.manzil.us/post/direct-investing-vs.-managed-investing'),
      source('Manzil’s self-directed execution and custody agreement', 'https://www.manzil.co/services-agreement#page=2'),
      source('Manzil Investment Advisors and New York notice filing (SEC IAPD)', 'https://adviserinfo.sec.gov/firm/summary/308500'), alpacaReport],
  },
  {
    name: 'Robinhood self-directed cash account', kind: 'selfDirected', price: '$0 commissions on US-listed stocks and ETFs', period: 'US individual brokerage · app and web orders',
    summary: 'Choose your own holdings. Fractional orders start at $1 for eligible stocks and ETFs. Check the ticker in the order preview.',
    service: 'A mainstream brokerage for choosing your own holdings. Stock sale proceeds can be traded again after settlement, normally one trading day. Margin borrowing requires a separate account type. NYC applicants need to be 18 or older, have a valid SSN and a qualifying residential address, and meet US citizenship, permanent residence or visa requirements.',
    cost: `Opening and account maintenance cost $0. Regulatory charges can apply to stock sales. Robinhood lists a $${robinhoodOutboundTransfer.fee} fee for full or partial outgoing brokerage transfers through ACATS. On a full transfer, Robinhood sells fractional shares and sends the cash later. On a partial transfer, the fractions stay in your Robinhood account. Gold is optional.`,
    question: 'How many of ten NYC volunteers would choose a proposed $5/month plan for explanations and alerts when a stock’s screening status is free? A no-payment pilot measures stated preference.',
    sources: [robinhoodFees, source('Robinhood trading and account charges', 'https://robinhood.com/us/en/support/articles/trading-fees-on-robinhood/'),
      source('Robinhood · Fractional order eligibility', 'https://robinhood.com/us/en/support/articles/fractional-shares/'),
      robinhoodOutboundTransfer.source,
      source('Robinhood cash and margin account rules', 'https://robinhood.com/us/en/support/articles/robinhood-accounts/'), robinhoodEligibility, screeningSource],
  },
  {
    name: 'Wahed Invest', kind: 'managed', price: '0.49% + $60/year below $100,000', period: 'US wrap-fee schedule',
    summary: 'Wahed chooses and rebalances a portfolio for you. Its US minimum to start investing is $100.',
    service: 'Wahed selects and rebalances a portfolio. Its US FAQ lists $100 to activate investing and requires US citizenship or residence, a US permanent address and an SSN. Its relationship summary names Apex Clearing as its recommended custodian.',
    cost: 'On $10,000 fully subject to the asset-based charge, the listed formula gives $109/year. Wahed excludes allocations to its own funds from its percentage charge. Underlying fund and some custody fees can still apply.',
    question: 'What are my all-in costs after the mix of Wahed and other holdings, and who calculates purification?',
    sources: [source('Wahed fee calculator and schedules', 'https://www.wahed.com/pricing'),
      source('Wahed US account eligibility', 'https://www.wahed.com/us/faqs'),
      source('Wahed relationship summary (SEC IAPD)', 'https://reports.adviserinfo.sec.gov/crs/crs_242793.pdf'),
      source('Apex Clearing (FINRA BrokerCheck)', 'https://files.brokercheck.finra.org/firm/firm_13071.pdf')],
  },
  {
    name: 'Musaffa Managed', kind: 'managed', price: 'From $5/month at $500–$4,999', period: 'Direct managed-account pricing',
    summary: 'Musaffa manages the portfolio. Its published opening minimum is $500.',
    service: 'Musaffa manages the portfolio. The published opening minimum is $500. The wrap fee brochure says Musaffa can waive it.',
    cost: 'The price at a $10,000 balance is $10/month, or $120 over 12 months. The provider publishes different flat and percentage tiers at other balances.',
    question: 'What are the ongoing charges at my balance, and what changes when I cross a fee tier?',
    sources: [source('Musaffa managed fee schedule', 'https://musaffa.com/managed-investing-pricing/'), musaffaCRS,
      source('Musaffa wrap fee brochure', 'https://musaffa.com/assets/20260518_Musaffa-Wrap-Fee-Program-Brochure.pdf')],
  },
  {
    name: 'SPUS', kind: 'fund', price: '0.45% annual fund operating expenses', period: 'March 30, 2026 summary prospectus · November 2026 index methodology',
    summary: 'Buy shares in a US fund that tracks a Shariah-screened stock index.',
    service: 'SPUS trades on NYSE Arca through brokerages that offer the fund. Its benchmark, the S&P 500 Shariah Industry Exclusions Index, starts with the S&P 500 Shariah and excludes aerospace and defense, financial exchanges and data, and transaction and payment processing services.',
    cost: 'At a steady $10,000, 0.45% is about $45/year in fund expenses. Broker charges and the bid–ask spread can affect the total cost.',
    question: 'What does the methodology screen out, and will my broker charge to hold, buy, or sell this fund?',
    sources: [source('SPUS summary prospectus (SEC EDGAR)', 'https://www.sec.gov/Archives/edgar/data/1742912/000199937126007133/spus-497k_033026.htm'),
      source('SP Funds holdings and fund documents', 'https://www.sp-funds.com/spus/'),
      source('S&P benchmark industry exclusions, November 2026', 'https://www.spglobal.com/spdji/en/documents/methodologies/methodology-sp-shariah-indices.pdf#page=10')],
  },
  {
    name: hlalFund.name, kind: 'fund', price: `${hlalFund.expenseLabel} annual fund operating expenses`, period: 'September 30, 2026 summary prospectus',
    summary: 'Wahed’s Nasdaq-listed ETF seeks to track the FTSE Shariah USA Index. Shares trade through brokers that offer the fund.',
    service: 'The benchmark screens large- and mid-cap U.S. stocks in the FTSE USA Index for business activities and financial ratios, then weights eligible stocks by market capitalization. The index is reconstituted quarterly. The prospectus describes ongoing and annual checks and says Yasaar reviews index constituents for potential purification. Wahed publishes a per-share purification amount each quarter.',
    cost: 'The annual expense ratio covers operating the fund. Brokerage charges and the bid–ask spread can add trading costs. Wahed’s managed account has a separate advisory fee schedule. Screening subscriptions charge for research and alerts.',
    question: 'How do the FTSE screening rules and holdings compare with SPUS, and what purification figures does each fund publish?',
    sources: [hlalFund.source, source('Wahed HLAL fund documents and quarterly purification amounts', 'https://www.wahed.com/hlal'),
      source('FTSE Yasaar index ground rules, sections 4–5', 'https://www.lseg.com/content/dam/ftse-russell/en_us/documents/ground-rules/ftse-yasaar-global-equity-shariah-index-series-ground-rules.pdf#page=9')],
  },
  {
    name: 'Robinhood Gold', kind: 'mainstream', cashExample: true, price: '$5/month or $50/year', period: 'US membership terms',
    summary: 'An optional brokerage membership with market data, eligible cash interest and margin features.',
    service: 'A premium brokerage membership for market data and other account features. The membership includes eligible cash interest and margin features to review separately.',
    cost: 'Twelve monthly payments total $60, or $50 on the annual plan. These are membership charges. Brokerage transaction fees can apply separately.',
    question: 'Does my account meet Robinhood’s citizenship, visa, address or identity requirements, and which cash or margin settings would apply?',
    sources: [source('Robinhood Gold pricing and features', 'https://robinhood.com/us/en/support/articles/gold-overview/'), robinhoodEligibility, robinhoodFees],
  },
];

const localEvidence: readonly [scope: AtlasBoroughId | 'citywide', finding: InvestingFinding][] = [
  ['manhattan', baruchScreeningPractice],
  ['queens', queensLanguageAccess],
  ['citywide', nycBankingBarriers],
  ['queens', queensMuseumWorkshopFinding],
  ['brooklyn', {
    title: habibiTechSummit.title, period: [habibiTechSummit.date, habibiTechSummit.venue, habibiTechSummit.format, habibiTechSummit.evidenceType].join(' · '),
    finding: habibiTechSummit.scope,
    question: 'When Brooklyn volunteers describe their financial goals, how many ask about home financing, stock screening, or both?',
    sources: [habibiTechSummit.source],
  }],
  ['brooklyn', brooklynFinancialEducation],
  ['bronx', {
    title: 'Financial-literacy workshop in the Bronx', period: 'May 17, 2026 · The Bronx',
    finding: 'Muslim Community Network reports a cohort workshop that covered saving, debt and riba. Its recap records the topics taught. Retail investing interest and subscription intent remain open questions.',
    question: 'Which real decisions do participants already seek help with, and where do they get that help?',
    sources: [source('Muslim Community Network workshop recap', 'https://www.mcnny.org/events/mwcep-spring-cohort-2026-session-7-financial-literacy-project-management')],
  }],
  ['manhattan', {
    title: 'Islamic finance conference at Baruch', period: 'September 17, 2026 · Manhattan',
    finding: 'The student organizer reports more than 160 students, professionals and community leaders attended its inaugural conference. This is the headcount for a cross-campus event.',
    question: 'Would campus groups want to host voluntary research with early-career investors?',
    sources: [source('Baruch Muslim Business Association recap', 'https://baruch-mba.com/events')],
  }],
  ['manhattan', {
    title: 'Islamic investment industry forum', period: 'June 16, 2026 · Lower Manhattan',
    finding: 'The organizer reported 188 registered delegates for the IFN Investor Americas Forum. The agenda included a session on Shariah-compliant investment management. The count covers registrations for a professional event.',
    question: 'Which research, distribution or compliance teams could explain recurring needs and partner requirements?',
    sources: [source('IFN Investor Americas Forum event statistics', 'https://redmoneyevents.com/event/ifninvestoramericas2026/')],
  }],
  ['manhattan', baruchMusaffa],
  ['staten-island', statenIslandInvestHalal],
  ['staten-island', statenIslandFinancialEducation],
];

const allLocalFindings = localEvidence.map(([, finding]) => finding);

export function localInvestingFindings(borough?: AtlasBoroughId) {
  if (borough === undefined) return allLocalFindings;
  return localEvidence.filter(([scope]) => scope === borough).map(([, finding]) => finding);
}

export const investingEvidence: InvestingEvidenceGroup[] = [
  { title: 'Activity in New York City', local: true, findings: allLocalFindings },
  { title: 'What New York State respondents reported', findings: [
    { title: halalInvestingInterest.title, period: halalInvestingInterest.period + ' · ' + halalInvestingInterest.scope,
      finding: halalInvestingInterest.finding + ' ' + halalInvestingInterest.limit,
      question: halalInvestingInterest.question,
      sources: [halalInvestingInterest.dataset, halalInvestingInterest.table, halalInvestingInterest.license] },
    { title: 'Investment ownership and risk in New York State', period: investorParticipation.period + ' · ' + investorParticipation.scope,
      finding: investorParticipationReading,
      question: 'Among local volunteers who already invest, how many choose paid screening when a free option is available?',
      sources: [investorParticipation.summary, ...investorParticipation.riskReferences, investorParticipation.data] },
  ] },
  { title: 'Demographic and US product context', findings: [
    { title: householdSpending.title, period: householdSpending.period,
      finding: [householdSpending.finding, householdSpending.method, householdSpending.limit].join(' '),
      question: householdSpending.question, sources: [householdSpending.source] },
    { title: investorMobileTrading.title, period: investorMobileTrading.period + ' · ' + investorMobileTrading.scope,
      finding: [investorMobileTrading.finding, investorMobileTrading.method, investorMobileTrading.limit].join(' '),
      question: investorMobileTrading.question,
      sources: [investorMobileTrading.report, investorMobileTrading.questionnaire, investorMobileTrading.methodology] },
    { title: 'New York metro religious affiliation', period: '2023–24 survey · NYC metro and United States',
      finding: 'Pew estimates 3% of metro adults identified as Muslim and 1.2% of US adults did nationally. Pew gives a ±3.0 percentage-point margin for its overall metro figures. The survey geography extends beyond the five boroughs.',
      question: 'How would a borough-level pilot measure actual investing activity and willingness to pay?',
      sources: [source('Pew Research Center, NYC metro profile', 'https://www.pewresearch.org/religious-landscape-study/metro-area/new-york-city-ny/'),
        source('Pew Research Center, national survey report', 'https://www.pewresearch.org/religion/2025/02/26/decline-of-christianity-in-the-us-has-slowed-may-have-leveled-off/')] },
    { title: 'Borough-level demographic estimates', period: '2023 estimates · Five NYC counties',
      finding: 'PRRI publishes county-level estimates of adult religious affiliation and reports a higher Muslim share in New York City than nationally. The estimates describe affiliation. Product use, investment account access and subscription demand require separate research.',
      question: 'Which opt-in channels would reach different boroughs and investor experience levels?',
      sources: [source('PRRI NYC demographic analysis', 'https://prri.org/spotlight/mapping-new-york-citys-religious-landscape-after-a-historic-mayoral-race/')] },
    { title: 'Assets in two US Shariah-screened funds', period: 'August 31, 2026 · Fund-wide',
      finding: 'SPUS reported $3.136 billion in net assets and HLAL reported $944.5 million on the same date. These amounts include changes in security prices. The filings give no subscriber or borough breakdown.',
      question: 'When NYC volunteers already own a screened fund, what would they pay a separate tool to help them do?',
      sources: fundHoldings.sources },
  ] },
];

export const screeningMethodEvidence = {
  finding: 'In the Saudi study of IPOs from 2005 to 2017, two scholars differed on 16 of the 76 IPOs with both opinions available. Table 2 records 27 of 103 IPOs with at least one opinion missing. U.S. screening use and report purchases require separate evidence.',
  question: 'Can readers identify the reviewer and rulebook and find the source of a rating?',
  sources: [
    source('Saudi IPO study, Table 2 (December 2018)', 'https://cma.gov.sa/en/Market/Documents/The_Impact_of_Shari%27a_Compliance_Advices.pdf#page=14'),
    source('Almansour’s published Saudi IPO study (December 2019)', 'https://doi.org/10.1016/j.pacfin.2019.101211'),
  ],
};

export const investingServiceChecks: InvestingFinding[] = [
  { title: 'Does a paid stock screen give investment advice?', period: 'Federal and New York law · checked December 3, 2026',
    finding: 'Federal adviser law can cover a business paid to publish stock analysis. In Lowe v. SEC, the federal publisher exclusion covered independent, impersonal newsletters available to the public and issued without timing them to market events. New York separately addresses paid securities reports issued as a regular business to the public in or from the state. Its publisher exclusion names bona fide newspapers and news magazines.',
    question: 'Would everyone see the same scheduled stock report? Would the app also tell someone to buy or sell based on their holdings or goals?',
    sources: [source('Federal adviser definition and publisher exclusion, 15 U.S.C. §80b–2(a)(11)', 'https://uscode.house.gov/us/usc/t15/s80b-2/'),
      source('Lowe v. SEC, US Supreme Court, June 10, 1985', 'https://www.govinfo.gov/content/pkg/USREPORTS-472/pdf/USREPORTS-472-181.pdf#page=29'),
      source('New York General Business Law §359-eee(1)(a)', 'https://www.nysenate.gov/legislation/laws/GBS/359-EEE'),
      source('New York Attorney General adviser FAQ', 'https://ag.ny.gov/investment-advisers-faq')] },
  { title: 'Who handles trades and holds the assets?', period: 'SEC guidance, September 4, 2024 · New York investor alert, April 6, 2026',
    finding: 'The SEC lists soliciting or executing trades, receiving fees tied to a transaction’s size or outcome, and handling customer funds or securities as factors in deciding whether a firm acts as a broker. ' + brokerIdentityCheck.finding,
    question: 'Which firm takes the order, which broker executes it, who holds the assets, and does the app earn a fee per trade? ' + brokerIdentityCheck.action,
    sources: [source('SEC broker-dealer guidance', 'https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/broker-dealers'),
      source('FINRA BrokerCheck', 'https://brokercheck.finra.org/'), ...brokerIdentityCheck.sources] },
  { title: 'Read the screening and purification method', period: 'Published standards · 2022 SEC settlement · historical Saudi IPO study',
    finding: 'AAOIFI publishes its shares-and-bonds standard. MSCI’s Islamic index series illustrate how total assets and average market capitalization produce different screens. In its Wahed settlement, the SEC found deficiencies in documented Shariah compliance procedures and disclosures about affiliated funds. ' + screeningMethodEvidence.finding,
    question: screeningMethodEvidence.question + ' Show which financial data the screen uses, when the rating was updated, and who handles dividend purification.',
    sources: [source('AAOIFI Shariah Standard 21', 'https://estandards.aaoifi.com/aaoifi-standards/ss-21-financial-paper-shares-and-bonds'),
      source('MSCI Islamic index approaches', 'https://www.msci.com/indexes/group/islamic-indexes'),
      source('SEC 2022 Wahed order', 'https://www.sec.gov/files/litigation/admin/2022/ia-5959.pdf'), ...screeningMethodEvidence.sources] },
  { title: 'Confirm renewal and cancellation before paying', period: 'US online offers · ' + paidPilotTerms.period,
    finding: ['Federal ROSCA requires clear material terms, informed consent and a simple way to stop covered online recurring charges.',
      paidPilotTerms.scope, ...paidPilotTerms.steps, paidPilotTerms.exemptions].join(' '),
    question: 'What will I pay after a trial or discount, when does it renew, and where can I cancel?',
    sources: [source('Federal statute, 15 U.S.C. §8403', 'https://uscode.house.gov/us/usc/t15/s8403/'), ...paidPilotTerms.sources] },
];

export const investingChecks: InvestingFinding[] = [
  ...investingServiceChecks,
  {
    title: screeningRecruitment.title,
    period: screeningRecruitment.period,
    finding: screeningRecruitment.steps + ' ' + screeningRecruitment.limits,
    question: screeningRecruitment.test,
    sources: screeningRecruitment.sources,
  },
  paidPilotChannelFinding,
];

export function investingProductsFor(filter: InvestingFilter): InvestingProduct[] {
  return filter === 'all' ? investingProducts : investingProducts.filter(product => product.kind === filter);
}

function exportSources(sources: readonly InvestingSource[]): string[] {
  return sources.map(item => `${item.title} — ${item.url}`);
}

export function investingComparisonText(filter: InvestingFilter, balance: AnnualBalance = defaultAnnualBalance, borough?: AtlasBoroughId): string {
  const pilotUrl = 'https://flowworkshop.vercel.app' + screeningPilotPath(borough);
  const name = boroughGeography.find(area => area.id === borough)?.name ?? 'NYC';
  return [
    `Compare US products — ${investingFilters[filter]}`,
    `Sources checked ${investingReview.label}.`, investingCostNote,
    ...investingProductsFor(filter).flatMap(product => [
      '', `${product.name} · ${investingFilters[product.kind]}`, `${product.price} · ${product.period}`, product.summary, product.service, product.cost,
      ...(product.renewal ? ['How to stop renewal', product.renewal] : []),
      product.question, ...exportSources(product.sources),
      ...(product.cashExample ? ['Check uninvested cash · https://flowworkshop.vercel.app/nyc/investing' + (borough ? '?borough=' + borough : '') + '#' + cashSettings.id] : []),
    ]),
    '', annualFeeHeading(balance), annualCostNote,
    ...annualComparisonFor(filter, balance).flatMap(row => [
      '', row.name + ' · ' + row.amount, row.basis,
      ...exportSources([row.proposed ? { ...row.source, url: pilotUrl } : row.source, ...(row.references ?? [])]),
    ]),
    ...(['all', 'fund'].includes(filter) ? ['', formatFundHoldings()] : []),
    ...(['all', 'screening', 'selfDirected'].includes(filter) ? ['', 'Test the proposed $5 monthly price with ' + name + ' volunteers', pilotUrl] : []),
  ].join('\n');
}

export function investingReportScope(borough?: AtlasBoroughId) {
  const name = boroughGeography.find(area => area.id === borough)?.name;
  return {
    name,
    demand: name
      ? { title: name + ' findings and broader benchmarks', label: name + ' findings' }
      : { title: 'What the evidence says about NYC demand', label: 'NYC demand' },
    groups: investingEvidence.map(group => borough && group.local
      ? { ...group, title: name + ' activity', findings: localInvestingFindings(borough) }
      : group),
  };
}

export function investingResearchText(balance: AnnualBalance = defaultAnnualBalance, shares: ExampleShares = defaultShares, borough?: AtlasBoroughId): string {
  const { name, demand, groups } = investingReportScope(borough);
  const findingLines = (finding: InvestingFinding) => ['', finding.title, finding.period, finding.finding, finding.question, ...exportSources(finding.sources)];
  const groupLines = (group: InvestingEvidenceGroup) => ['', group.title, ...group.findings.flatMap(findingLines)];
  return [
    'Halal investing in New York' + (name ? ' · ' + name : ''),
    name ? 'Test whether ' + name + ' volunteers would pay $5 a month for screening reports and alerts. Track actual payments separately.' : nycInvestingTakeaway,
    '', investingComparisonText('all', balance, borough),
    '', demand.title, investingDemandNote,
    ...(borough ? [...groups.filter(group => group.local).flatMap(groupLines), '', 'The broader benchmarks below cannot establish local demand for a paid app.'] : []),
    '', ...benchmarkText(borough),
    ...groups.filter(group => !borough || !group.local).flatMap(groupLines),
    '', 'What to check before launch', formatCashSettings(), formatDividendPurification(shares), ...investingChecks.flatMap(findingLines),
    ...(borough ? ['Open the ' + name + ' launch plan · https://flowworkshop.vercel.app' + boroughInvestingPlanPath(borough)] : []),
    'Compare ' + (name ? name + ' ' : '') + 'paid pilots · https://flowworkshop.vercel.app' + paidPilotRoute(borough).path,
    '', 'Preview the proposed $5 screening plan', ...screeningExampleViews.map(formatScreeningExample),
  ].join('\n');
}
