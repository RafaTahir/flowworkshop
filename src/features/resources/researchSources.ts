import { NYC_SOURCES } from '../nyc/sources';
import { baruchEquitiesManual, baruchScreeningPractice } from '../nyc/baruchScreeningPractice';
import { investorMobileTrading, investorParticipation, investorParticipationReading } from '../nyc/investorParticipation';
import { householdSpending } from '../nyc/householdSpending';
import { halalInvestingInterest } from '../nyc/halalInvestingInterest';
import { queensMuseumWorkshop } from '../nyc/queensMuseumWorkshop';
import { schoolFoodExample, schoolMealRequests } from '../nyc/schoolFoodPurchase';
import { awardExample, buyerTools, goodsBuyerExample, procurementNotes, procurementReport } from './procurement';

export const researchTopics = {
  customers: 'Customers & demand',
  competitors: 'Competition',
  households: 'Households',
  rules: 'Rules & licensing',
  buyers: 'City buyers',
} as const;
export type ResearchTopic = keyof typeof researchTopics;
export type Resource = {
  topic: ResearchTopic;
  title: string;
  publisher: string;
  url: string;
  scope: string;
  period: string;
  question: string;
  limit: string;
  references?: readonly { title: string; url: string }[];
};

export const bankAccessReport = {
  title: 'Where Are the Unbanked in NYC?',
  publisher: 'NYC Department of Consumer and Worker Protection',
  url: 'https://www.nyc.gov/assets/dca/downloads/pdf/media/Research-UnbankedNYC-2023Data.pdf',
  period: '2023 estimates',
  city: { name: 'New York City', percent2021: 9.4, households: 238900, percent: 7.0 },
  boroughs: [
    { name: 'Bronx', percent2021: 17.2, households: 72500, percent: 13.5 },
    { name: 'Brooklyn', percent2021: 9.1, households: 68600, percent: 6.6 },
    { name: 'Manhattan', percent2021: 8.1, households: 47700, percent: 6.1 },
    { name: 'Queens', percent2021: 6.7, households: 42600, percent: 4.9 },
    { name: 'Staten Island', percent2021: 4.8, households: 7600, percent: 4.5 },
  ],
};

export const researchSources: Resource[] = [
  { topic: 'customers', ...baruchEquitiesManual, publisher: 'Baruch Islamic Investment Research Group',
    scope: 'Manhattan · Student analyst training', period: 'August 2026',
    question: 'What does a local student analyst record when screening a stock?',
    limit: baruchScreeningPractice.finding + ' The manual provides no figures on paid subscriptions.' },
  { topic: 'customers', ...NYC_SOURCES.queensMuseumProgram, scope: 'Queens · Historical investing education',
    period: queensMuseumWorkshop.date, question: 'How did the Queens Museum include investing education in a heritage program?',
    limit: NYC_SOURCES.queensMuseumProgram.scope + ' Subscription demand requires separate evidence.' },
  { topic: 'customers', ...NYC_SOURCES.queensMuseumRecap, scope: 'Queens · Historical investing education',
    period: queensMuseumWorkshop.date, question: 'What happened at the Bilalian Night investing workshop?',
    limit: NYC_SOURCES.queensMuseumRecap.scope + ' Subscription demand requires separate evidence.' },
  { topic: 'customers', title: halalInvestingInterest.dataset.title, url: halalInvestingInterest.dataset.url,
    publisher: halalInvestingInterest.publisher, scope: halalInvestingInterest.scope, period: halalInvestingInterest.period,
    question: halalInvestingInterest.question,
    limit: halalInvestingInterest.finding + ' ' + halalInvestingInterest.limit + ' Flow summarizes the NY row under CC BY 4.0.' },
  { topic: 'customers', title: 'Commercial District Needs Assessments', publisher: 'NYC Small Business Services',
    url: 'https://www.nyc.gov/site/sbs/neighborhoods/commercial-district-needs-assessments.page', scope: 'Commercial corridors', period: 'Varies by district report',
    question: 'What do shoppers and merchants in a specific neighborhood say is missing?', limit: 'Each report covers selected corridors and survey participants. Check fieldwork dates and the number of respondents.' },
  { topic: 'customers', ...NYC_SOURCES.sales, scope: 'NYC tax jurisdiction', period: 'Quarterly',
    question: 'Which taxable categories already generate sales in the city?', limit: 'Taxable sales and purchases cover only part of the market. Choose the matching industry and compare the same quarter across years.' },
  { topic: 'customers', ...investorParticipation.summary, publisher: investorParticipation.publisher,
    scope: investorParticipation.scope, period: investorParticipation.period, question: 'What do New York State adults report about investing and risk?',
    limit: investorParticipationReading, references: investorParticipation.riskReferences },
  { topic: 'customers', title: investorMobileTrading.title, url: investorMobileTrading.report.url, publisher: investorMobileTrading.publisher,
    scope: investorMobileTrading.scope, period: investorMobileTrading.period, question: investorMobileTrading.question,
    limit: [investorMobileTrading.finding, investorMobileTrading.method, investorMobileTrading.limit].join(' ') },
  { topic: 'customers', title: 'Employment discrimination reported by Muslim New Yorkers', publisher: 'NYC Commission on Human Rights',
    url: 'https://www.nyc.gov/assets/cchr/downloads/pdf/publications/MASAJS_Report.pdf#page=12',
    scope: 'Five boroughs · residents age 16 and older', period: 'Survey fielded October 12–December 4, 2017',
    question: 'Which interview times would let volunteers take part around work or religious commitments?',
    limit: 'Of 3,105 respondents, 50.4% identified as Muslim. Among Muslim respondents, 18.7% reported discrimination tied to race, religion or ethnicity in their job or while seeking work since July 2016. This survey describes participants’ experiences. It cannot establish citywide prevalence or demand for an investment app.' },
  { topic: 'customers', title: 'Consumer Complaint Database', publisher: 'Consumer Financial Protection Bureau',
    url: 'https://www.consumerfinance.gov/data-research/consumer-complaints/', scope: 'United States with local filters', period: 'Ongoing',
    question: 'What friction do people describe when using a financial service?', limit: 'Published complaints come from people who reported an issue. Use recurring themes to draft interview questions. Complaint counts cannot establish prevalence.' },
  { topic: 'competitors', ...NYC_SOURCES.qcew, scope: 'County × industry', period: '2025 annual average used in Flow',
    question: 'How many employer locations already operate in this industry?', limit: 'One company can operate several establishments. The series omits most self-employed workers and suppresses some data.' },
  { topic: 'competitors', title: 'Nonemployer Statistics', publisher: 'U.S. Census Bureau',
    url: 'https://www.census.gov/data/developers/data-sets/nonemp-api.2024.html', scope: 'County × industry', period: '2024 reference year',
    question: 'How much competition comes from businesses without paid employees?', limit: 'The series covers 18 sectors and qualifying tax filers. Receipts measure business revenue before expenses.' },
  { topic: 'competitors', title: 'Storefront Vacancy Dashboard', publisher: 'NYC Comptroller',
    url: 'https://comptroller.nyc.gov/services/for-the-public/storefront-vacancy/dashboard/', scope: 'Neighborhood storefronts', period: 'Quarter-end observations',
    question: 'Where are storefronts occupied or vacant in a candidate area?', limit: 'The field survey describes physical storefronts. Online businesses and upper-floor offices require other sources.' },
  { topic: 'households', ...householdSpending.source, scope: 'Muslim households in New York City', period: householdSpending.period,
    question: 'How did researchers estimate NYC Muslim household spending in 2016?', limit: [householdSpending.finding, householdSpending.method, householdSpending.limit].join(' ') },
  { topic: 'households', ...bankAccessReport, scope: 'City and five boroughs',
    question: 'How common is living in a household without a bank account?', limit: 'The unit is a household. The report supplies no religious affiliation, investment intent or subscription take-up.' },
  { topic: 'households', ...NYC_SOURCES.population, scope: 'NYC boroughs', period: 'July 1, 2025 estimates',
    question: 'How many residents are in each borough?', limit: 'This is a count of residents of all ages. Define eligibility before estimating a serviceable market.' },
  { topic: 'households', ...NYC_SOURCES.prri, scope: 'City and five counties', period: '2023 model',
    question: 'What does the publisher estimate about religious affiliation among NYC adults?', limit: 'Use the publisher’s estimates and methodology. A modeled adult share cannot identify individuals or predict interest in an investment product.' },
  { topic: 'rules', title: 'Step by Step business requirements', publisher: 'NYC Business',
    url: 'https://nyc-business.nyc.gov/nycbusiness/wizard', scope: 'Business activity and location', period: 'Current provider guidance',
    question: 'Which permits should an operator investigate before opening?', limit: 'The city tailors results to the activity. Verify fees, effective dates and applicability with each issuing agency.' },
  { topic: 'rules', title: 'Investment adviser registration FAQ', publisher: 'New York Attorney General',
    url: 'https://ag.ny.gov/investment-advisers-faq', scope: 'New York State', period: 'Current provider guidance',
    question: 'Which adviser registration questions does the planned service raise?', limit: 'Review the actual services, compensation and parties with qualified counsel. A subscription fee alone cannot determine registration duties.' },
  { topic: 'rules', title: 'Investment professional background check', publisher: 'U.S. Securities and Exchange Commission',
    url: 'https://www.investor.gov/backgroundcheck', scope: 'US advisers and brokers', period: 'Current public filings',
    question: 'Where can I check an advisory or brokerage partner’s registration history?', limit: 'Search by the legal entity and confirm the registration number. A listing does not establish suitability or Shariah compliance.' },
  { topic: 'buyers', ...procurementReport.source,
    references: [...new Set([...procurementReport.references, ...goodsBuyerExample.sources])] },
  { topic: 'buyers', ...schoolFoodExample.source, scope: 'NYC Public Schools', period: schoolFoodExample.period,
    question: schoolFoodExample.title, limit: schoolFoodExample.reading },
  { topic: 'buyers', ...schoolMealRequests.report, publisher: 'NYC Department of Education via NYC Council',
    scope: 'NYC public school meals', period: 'FY 2026 school-year meals through December 31, 2025',
    question: schoolMealRequests.title, limit: schoolMealRequests.reading + ' ' + schoolMealRequests.action,
    references: [schoolMealRequests.source] },
  ...buyerTools.map(tool => ({ topic: 'buyers' as const, ...tool.source })),
  { topic: 'buyers', ...awardExample.source },
];

export function isResearchTopic(value: string | null): value is ResearchTopic {
  return value !== null && Object.prototype.hasOwnProperty.call(researchTopics, value);
}

export function resourceNotes(topic?: ResearchTopic) {
  const rows = researchSources.filter(row => !topic || row.topic === topic);
  const lines = ['FLOW / NYC RESEARCH SOURCES', topic ? researchTopics[topic] : 'All topics', 'References checked 3 December 2026.', ''];
  for (const row of rows) {
    lines.push(row.title, row.publisher + ' · ' + row.scope + ' · ' + row.period, row.question, row.limit, row.url);
    for (const reference of row.references ?? []) lines.push(reference.title, reference.url);
    lines.push('');
  }
  if (!topic || topic === 'households') {
    lines.push('HOUSEHOLDS WITHOUT A BANK ACCOUNT · 2023', ...[bankAccessReport.city, ...bankAccessReport.boroughs].map(row =>
      row.name + ' · ' + row.households.toLocaleString('en-US') + ' households · ' + row.percent.toFixed(1) + '% of households in this area'),
      'Rounded estimates. The citywide total is published separately.', '',
      'CHANGE IN HOUSEHOLD SHARE WITHOUT A BANK ACCOUNT',
      ...[bankAccessReport.city, ...bankAccessReport.boroughs].map(row =>
        row.name + ' · 2021: ' + row.percent2021.toFixed(1) + '% · 2023: ' + row.percent.toFixed(1) + '% · ' +
        (row.percent - row.percent2021).toFixed(1) + ' percentage points'), bankAccessReport.url);
  }
  if (!topic || topic === 'buyers') lines.push('', ...procurementNotes());
  return lines.join('\n');
}
