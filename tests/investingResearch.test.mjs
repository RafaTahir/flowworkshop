import test from 'node:test';
import assert from 'node:assert/strict';
import { investingFilterHref, isInvestingFilter, spokenInvestingFilter } from '../src/features/entry/investingFilters.ts';
import {
  investingChecks, investingComparisonText, investingEvidence, investingFilters, investingProducts,
  investingProductsFor, investingResearchText, investingReview, spokenAnnualBalance,
} from '../src/features/entry/investingResearchData.ts';
import { nycBankingBarriers } from '../src/features/nyc/nycBankingBarriers.ts';
import { cashSettings, formatCashSettings } from '../src/features/entry/cashSettings.ts';
import { fundHoldings, formatFundHoldings } from '../src/features/entry/fundHoldings.ts';

test('spoken example balances accept one supported dollar amount', () => {
  for (const [answer, balance] of [
    ['Please show me twenty-five thousand dollars.', 25000], ['$10,000', 10000],
    ['use 25k', 25000], ['1 thousand', 1000], ['one thousand or ten thousand', null],
    ['one hundred dollars', 100], ['a hundred dollars', 100], ['$100', 100], ['100 or 1000', null],
    ['one thousand percent', null], ['£1000', null], ['five hundred dollars', null],
  ]) assert.equal(spokenAnnualBalance(answer), balance, answer);
});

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

test('HLAL appears as a brokerage-traded FTSE fund with the index rules and its own expense ratio', () => {
  const funds = investingProductsFor('fund');
  assert.deepEqual(funds.map(product => product.name), ['SPUS', 'HLAL']);
  const hlal = funds[1];
  assert.equal(hlal.period, 'September 30, 2026 summary prospectus');
  assert.match(hlal.summary, /Nasdaq-listed ETF.*FTSE Shariah USA Index.*brokers that offer the fund/);
  assert.match(hlal.service, /large- and mid-cap U\.S\. stocks in the FTSE USA Index.*business activities and financial ratios.*market capitalization/);
  assert.match(hlal.service, /reconstituted quarterly.*ongoing and annual checks.*Yasaar.*potential purification.*per-share purification amount/);
  assert.match(hlal.cost, /Brokerage charges and the bid–ask spread.*managed account has a separate advisory fee schedule.*Screening subscriptions/);
  assert.equal(hlal.sources.some(source => source.url === 'https://www.wahed.com/hlal'), true);
  assert.equal(hlal.sources.some(source => source.url.includes('ftse-yasaar-global-equity-shariah-index-series-ground-rules.pdf')), true);
  for (const notes of [investingComparisonText('fund', 10000), investingResearchText(10000)]) {
    assert.ok(notes.includes(`HLAL · ${investingFilters.fund}\n${hlal.price} · ${hlal.period}`));
    assert.match(notes, /HLAL · \$50/);
    assert.ok(notes.includes(hlal.sources[0].url));
  }
  assert.doesNotMatch(investingComparisonText('managed'), /^HLAL · /m);
});

test('speaking a service accepts one label or intent and leaves ambiguous requests undecided', () => {
  for (const [key, label] of Object.entries(investingFilters)) assert.equal(spokenInvestingFilter(label), key);
  for (const [request, key] of [
    ['Please show me self-directed.', 'selfDirected'], ['I want to pick my own stocks', 'selfDirected'],
    ['Screen stocks please', 'screening'], ['Compare ETFs', 'fund'], ['managed portfolio', 'managed'],
    ['screening or funds', null], ['not managed', null], ['do not trade stocks', null], ['', null],
  ]) assert.equal(spokenInvestingFilter(request), key, request);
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

test('the two August holdings schedules use their own total net assets for the common-stock comparison', () => {
  assert.deepEqual([...fundHoldings.rows, fundHoldings.combined], [
    { company: 'NVIDIA', spus: '13.81%', hlal: '12.80%' },
    { company: 'Apple', spus: '12.02%', hlal: '11.61%' },
    { company: 'Microsoft', spus: '9.73%', hlal: '9.55%' },
    { company: 'Three stocks combined', spus: '35.56%', hlal: '33.96%' },
  ]);
  const holdings = formatFundHoldings();
  for (const filter of Object.keys(investingFilters)) {
    assert.equal(investingComparisonText(filter, 100).includes(holdings), ['all', 'fund'].includes(filter));
  }
  assert.ok(holdings.includes('August 31, 2026') && fundHoldings.sources.every(source => holdings.includes(source.url)));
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

test('the cash checklist follows its product in comparison downloads and is complete in the research download', () => {
  const link = 'https://flowworkshop.vercel.app/nyc/investing#' + cashSettings.id;
  for (const category of Object.keys(investingFilters)) {
    assert.equal(investingComparisonText(category).includes(link), ['all', 'mainstream'].includes(category), category);
  }
  assert.equal(investingResearchText().split(formatCashSettings()).length, 2);
});

test('the prospective New York Fintech Week recruiting route stays with launch checks', () => {
  const channel = investingChecks.find(row => row.title === 'Recruit at New York Fintech Week');
  assert.ok(channel);
  assert.match(channel.period, /April 12–17, 2027 · NYC · Prospective recruiting channel/);
  assert.match(channel.finding, /Luma.*calendar review.*Optional priority placement costs \$1,000 per event per calendar date/);
  assert.match(channel.finding, /no sponsorship or guarantee of turnout/);
  assert.match(channel.question, /fintech industry.*NYC adults who invest for themselves.*separate interview.*retail opt-ins and completed interviews/);
  const [evidence, checks] = investingResearchText().split('\nWhat to check before launch\n');
  assert.doesNotMatch(evidence, /New York Fintech Week/);
  for (const source of channel.sources) assert.ok(checks.includes(source.url));
});

test('historical spending includes the national allocation and keeps paid app demand unmeasured', () => {
  const finding = investingEvidence.flatMap(group => group.findings).find(item => /households in 2016/.test(item.title));
  assert.ok(finding);
  assert.match(finding.period, /2016 estimate.*2018/);
  assert.match(finding.finding, /nearly \$17 billion.*consumer spending/);
  assert.match(finding.finding, /12\.7% of a 2014 US Muslim consumer spending estimate/);
  assert.match(finding.finding, /Current spending on investing tools requires separate local evidence/);
  assert.ok(investingResearchText().includes(finding.sources[0].url));
  for (const product of investingProducts) assert.ok(investingComparisonText(product.kind).includes(product.summary));
});

test('research notes separate paid publishing and personalized advice from trade execution and custody', () => {
  const advice = investingChecks.find(row => row.title === 'Does a paid stock screen give investment advice?');
  const trading = investingChecks.find(row => row.title === 'Who handles trades and holds the assets?');
  assert.ok(advice && trading);
  assert.match(advice.period, /Federal and New York law · checked December 3, 2026/);
  assert.match(advice.finding, /can cover a business paid to publish stock analysis/);
  assert.match(advice.finding, /impersonal newsletters.*public.*market events/);
  assert.match(advice.finding, /in or from the state.*bona fide newspapers and news magazines/);
  assert.match(advice.question, /same scheduled stock report.*buy or sell based on their holdings or goals/);
  assert.match(trading.period, /SEC guidance, September 4, 2024/);
  assert.match(trading.finding, /fees tied to a transaction’s size or outcome.*handling customer funds or securities as factors/);
  assert.match(trading.question, /which broker executes it, who holds the assets/);
  const notes = investingResearchText();
  for (const [row, urls] of [
    [advice, ['https://uscode.house.gov/us/usc/t15/s80b-2/', 'https://www.govinfo.gov/content/pkg/USREPORTS-472/pdf/USREPORTS-472-181.pdf#page=29', 'https://www.nysenate.gov/legislation/laws/GBS/359-EEE']],
    [trading, ['https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/broker-dealers', 'https://brokercheck.finra.org/']],
  ]) {
    for (const url of urls) assert.ok(row.sources.some(source => source.url === url) && notes.includes(url));
    assert.ok(notes.includes(row.finding) && notes.includes(row.question));
    assert.ok(!investingComparisonText('selfDirected').includes(row.finding));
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

test('the historical Queens Museum workshop contributes local educational evidence to the guide and full download', () => {
  const group = investingEvidence.find(item => item.title === 'Activity in New York City');
  const row = group.findings.find(item => item.title === 'Investing workshop at Bilalian Night');
  assert.equal(row.period, 'September 23, 2023 · Queens Museum · Organizer recap');
  assert.match(row.finding, /Black Muslim heritage.*financial literacy and investing workshop from an Islamic perspective/);
  assert.match(row.finding, /Subscription demand requires separate evidence/);
  assert.deepEqual(row.sources.map(source => source.url), [
    'https://nsengaknight.com/2023/09/30/bilalian-night-at-the-museum/',
    'https://queensmuseum.org/event/bilalian-night-at-the-museum/',
  ]);
  const notes = investingResearchText();
  for (const field of [row.title, row.period, row.finding, row.question, ...row.sources.map(source => source.url)]) {
    assert.ok(notes.includes(field));
  }
  assert.ok(!investingComparisonText('all').includes(row.title));
});

test('the bank-account barrier comparison retains its citywide denominator and sources in research notes', () => {
  const { title, period, finding, question, sources } = nycBankingBarriers;
  const localGroup = investingEvidence.find(group => group.title === 'Activity in New York City');
  assert.ok(localGroup?.findings.includes(nycBankingBarriers));
  assert.match(period, /^Citywide · 2023 FDIC household survey · Published February 11, 2025$/);
  assert.match(finding, /25\.6%.*28\.3%.*53\.9% of the main reasons reported by unbanked NYC households/);
  assert.match(finding, /37\.7% in the principal cities of 145 U\.S\. metro areas, excluding NYC \(10\.7% fees and 27\.0% minimum balances\)/);
  assert.match(finding, /full NYC survey sample was 440 households\. The chart covers the smaller group that reported a main reason/);
  assert.match(question, /monthly screening subscription price.*brokerage fees and account minimums.*first payments separately/);
  const notes = investingResearchText();
  for (const value of [title, period, finding, question, ...sources.flatMap(item => [item.title, item.url])]) {
    assert.ok(notes.includes(value), value);
  }
  assert.deepEqual(sources.map(item => new URL(item.url).hash), ['#page=8', '#page=19']);
});

test('the investing guide and download distinguish statewide ownership from understanding of investment risk', () => {
  const group = investingEvidence.find(item => item.title === 'What New York State respondents reported');
  const row = group?.findings.find(item => item.title === 'Investment ownership and risk in New York State');
  assert.ok(row);
  assert.match(row.period, /June–October 2024 · New York State · 500 adults, state-weighted online survey/);
  assert.match(row.finding, /38% reported that they or their household held.*outside retirement accounts/);
  assert.match(row.finding, /separate question.*single company’s stock.*safer return than a stock mutual fund.*45% correctly answered false, 44% answered “don’t know,” and 10% answered true/);
  assert.match(row.finding, /opt-in online panels using quotas.*State weights adjust for age and gender together, ethnicity, and education/);
  assert.match(row.finding, /local pilot would need to measure how many NYC Muslim investors would pay/);
  assert.match(row.question, /who already invest.*paid screening.*free option/);
  assert.ok(row.sources.some(item => item.url.endsWith('/2024-NFCS-State-Summaries.zip') && item.title.endsWith('New York, pp. 2 and 4')));
  assert.ok(row.sources.some(item => item.url.endsWith('/nfcs/data-and-downloads')));
  assert.ok(row.sources.some(item => item.url.endsWith('/NFCS-2024-State-by-State-Questionnaire.pdf#page=33')));
  assert.ok(row.sources.some(item => item.url.endsWith('/NFCS-2024-State-by-State-Methodology.pdf#page=2')));
  const research = investingResearchText();
  for (const field of [row.title, row.period, row.finding, row.question, ...row.sources.map(item => item.url)]) {
    assert.ok(research.includes(field));
  }
  assert.ok(!investingComparisonText('all').includes(row.title));
});

test('mobile trading evidence preserves FINRA’s national investor base, answer categories, and limits', () => {
  const group = investingEvidence.find(item => item.title === 'Demographic and US product context');
  const row = group?.findings.find(item => item.title === 'Mobile app trading among U.S. investors');
  assert.ok(row);
  assert.match(row.period, /July–December 2024 · Published December 2025 · United States · 2,861 adults age 18 and older with non-retirement investments/);
  assert.match(row.finding, /46% reported sometimes or frequently placing buy or sell orders through a mobile app for their non-retirement accounts/);
  assert.match(row.finding, /C22_4.*primary or shared household investment decision-makers.*full sample, weighted by age and education/);
  assert.match(row.finding, /national survey measures self-reported trading methods.*Local use of Shariah screening and willingness to pay/);
  assert.match(row.question, /last considered buying a stock on your phone.*where did you check/);
  assert.deepEqual(row.sources.map(item => item.url), [
    'https://www.finrafoundation.org/sites/finrafoundation/files/2025-11/NFCS_Investor_Survey_Report_White_Paper.pdf#page=14',
    'https://finrafoundation.org/sites/finrafoundation/files/2025-11/NFCS-2024-Investor-Questionnaire.pdf#page=7',
    'https://finrafoundation.org/sites/finrafoundation/files/2025-11/NFCS-2024-Investor-Methodology.pdf#page=2',
  ]);
  const notes = investingResearchText();
  for (const field of [row.title, row.period, row.finding, row.question, ...row.sources.map(item => item.url)]) {
    assert.ok(notes.includes(field));
  }
  assert.doesNotMatch(investingComparisonText('all'), /46% reported/);
});

test('screening comparison and full research preserve Zoya’s free baseline, paid features and provider interpretation', () => {
  const zoya = investingProductsFor('screening').find(product => product.name === 'Zoya Pro');
  assert.ok(zoya);
  assert.equal(zoya.price, '$9.99 or $14.99 for one month');
  assert.equal(zoya.period, 'US iPhone listing');
  assert.match(zoya.service, /Free users can check a stock’s status under AAOIFI/);
  assert.match(zoya.service, /Pro adds detailed reports, more screening rulebooks, email alerts when a status changes/);
  assert.match(zoya.service, /independent interpretation of each standard/);
  assert.doesNotMatch(zoya.summary, /connector|filing dates/);
  assert.match(zoya.service, /read-only AI assistant connector launched November 12, 2026/);
  assert.match(zoya.service, /With paid Pro, consumers can look up business and financial screening reasons and the filing dates behind them\. Free trials exclude the connector/);
  assert.match(zoya.service, /In the Zoya app, Pro users can submit buy and sell orders through a supported linked broker.*broker executes the trades.*assets stay in the brokerage account/);
  assert.match(zoya.summary, /standard Robinhood connection is read-only/);
  assert.match(zoya.question, /Robinhood Agentic Trading account from a desktop browser.*Zoya phone app/);
  for (const notes of [investingComparisonText('screening'), investingResearchText()]) {
    for (const field of [zoya.price, zoya.period, zoya.service, investingReview.label]) assert.ok(notes.includes(field));
    assert.ok(notes.includes('https://help.zoya.finance/en/articles/8455907-what-is-included-in-a-zoya-pro-subscription'));
    assert.ok(notes.includes('https://help.zoya.finance/en/articles/4189798-how-does-zoya-screen-stocks-for-shariah-compliance'));
    assert.ok(notes.includes('https://help.zoya.finance/en/articles/8272337-can-i-invest-using-zoya'));
    assert.ok(notes.includes(zoya.question));
    assert.ok(notes.includes('https://help.zoya.finance/en/articles/17570250-how-do-i-trade-with-my-robinhood-account-in-zoya'));
    assert.ok(notes.includes('https://blog.zoya.finance/introducing-the-zoya-mcp/'));
    assert.ok(notes.includes('https://help.zoya.finance/en/articles/18355499-what-is-the-zoya-mcp'));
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
  assert.match(cash.summary, /Fractional orders start at \$1 for eligible stocks and ETFs/);
  assert.match(cash.cost, /\$100 fee for full or partial outgoing brokerage transfers through ACATS/);
  assert.match(cash.cost, /full transfer.*sells fractional shares.*partial transfer.*fractions stay/);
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

test('screening downloads show how to stop each provider’s renewal and find its billing evidence', () => {
  const [zoya, musaffa] = investingProductsFor('screening');
  assert.match(zoya.renewal, /Billing via.*Apple, Google Play or Stripe.*Paid access.*billing cycle.*refund/);
  assert.match(musaffa.renewal, /dashboard.*Apple Subscriptions.*prepaid periods.*one-year prepayment as nonrefundable/);
  for (const [product, fragment] of [[zoya, '12003874-how-do-i-cancel'], [musaffa, 'Form-ADV-Part-2A.pdf#page=15']]) {
    const citation = product.sources.find(ref => ref.url.includes(fragment));
    assert.ok(citation);
    for (const notes of [investingComparisonText('screening'), investingResearchText()]) {
      assert.ok(notes.includes('How to stop renewal\n' + product.renewal));
      assert.ok(notes.includes(citation.url));
    }
    assert.ok(!investingComparisonText('selfDirected').includes(product.renewal));
  }
});

test('Manzil Trading distinguishes screened trading, brokerage custody and the New York adviser filing', () => {
  const manzil = investingProductsFor('selfDirected').find(item => item.name === 'Manzil Trading');
  assert.match(manzil.summary, /Choose and trade U\.S\. stocks and ETFs screened using Zoya’s AAOIFI methodology/);
  assert.match(manzil.service, /choose which stocks to buy from Manzil’s screened list.*Alpaca Securities LLC executes trades and holds the assets/);
  assert.match(manzil.service, /New York adviser notice filing effective March 25, 2026.*your eligibility and the applicable brokerage agreement/);
  const sources = manzil.sources.map(source => source.url);
  for (const url of [
    'https://adviserinfo.sec.gov/firm/summary/308500',
    'https://files.brokercheck.finra.org/firm/firm_288202.pdf',
    'https://www.manzil.co/services-agreement#page=2',
    'https://salaam.manzil.us/post/direct-investing-vs.-managed-investing',
  ]) assert.ok(sources.includes(url));
  for (const notes of [investingComparisonText('selfDirected'), investingResearchText()]) {
    for (const term of [manzil.summary, manzil.service, manzil.cost, ...sources]) assert.ok(notes.includes(term));
  }
  assert.doesNotMatch(investingComparisonText('screening'), /Manzil Trading ·/);
});

test('HalalWallet interest keeps the New York response base, commercial setting and source in the research download', () => {
  const finding = investingEvidence.flatMap(section => section.findings).find(row => row.finding.includes('HalalWallet'));
  assert.ok(finding);
  assert.match(finding.period, /March 7–April 26, 2026.*New York State.*39 responses/);
  assert.match(finding.finding, /23% selected halal investing/);
  assert.match(finding.finding, /commercial comparison site.*no borough breakdown, stock trades or paid subscriptions/);
  const download = investingResearchText();
  for (const source of finding.sources) assert.ok(download.includes(source.url));
  assert.ok(download.includes(finding.question));
});
