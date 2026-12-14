import { atlasPath, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { boroughLayerNote, formatBoroughBrief } from '../nyc/boroughBrief.ts';
import { formatNYCCellularOnly, getNYCAtlasBrief, NYC_CELLULAR_ONLY_LABEL, NYC_HOUSEHOLD_PERIOD, NYC_SOURCES } from '../nyc/index.ts';
import { nycArabicFinancialCounseling } from '../nyc/nycArabicFinancialCounseling.ts';
import { nycBankingBarriers } from '../nyc/nycBankingBarriers.ts';
import { paidPilotRoute } from '../pilot/paidPilotGuide.ts';
import { screeningSource } from '../pilot/screeningTally.ts';
import { screeningPilotPath } from '../pilot/screeningPilotRoute.ts';
import { screeningFieldCardFor } from '../pilot/screeningFieldCards.ts';
import { investingServiceChecks } from './investingResearchData.ts';
import { screeningRuleChangeLink } from './screeningExample.ts';
import { cashSettings } from './cashSettings.ts';
import type { Finding, Phase } from './actionPlan.ts';

const guide = 'https://flowworkshop.vercel.app/nyc/investing';

export function buildBoroughInvestingPlan(borough: AtlasBoroughId) {
  const atlas = getNYCAtlasBrief();
  const row = atlas.activity.find(item => item.borough.id === borough);
  if (!row) throw new Error('Choose a New York City borough for the investing plan.');
  const name = row.borough.name;
  const location = borough === 'bronx' ? 'the Bronx' : name;
  const finance = boroughLayerNote(row, 'finance', atlas);
  const affiliation = boroughLayerNote(row, 'affiliation', atlas);
  const phases: Phase[] = [
    { day: 30, title: 'Learn how people screen stocks', deliverable: 'A record of opt-in choices and a comparison of three current alternatives.', steps: [
      { id: 'customers', title: 'Test free screening against the $5 option', detail: 'Invite adults in ' + location + ' who want to assess stocks against Shariah criteria. Show the free status, $5 monthly report and neither tiles. Record the anonymous tally.' },
      { id: 'alternatives', title: 'Compare the tools people already use', detail: 'Compare a screener such as Zoya, a self-directed broker and a managed service. Record where each gets its screening rules, who places trades and what a customer pays.' },
    ] },
    { day: 60, title: 'Prepare a paid screening pilot', deliverable: 'A reviewed offer and a dated record of people offered the subscription and first payments.', steps: [
      { id: 'requirements', title: 'Review the screen and the investing service', detail: 'Record the financial data, Shariah rulebook version, effective date, reviewer and update schedule. Explain whether the figures or the rule changed. Have counsel review paid reports and personalized recommendations. For trading, identify the executing broker and custodian.' },
      { id: 'pilot', title: 'Offer one clearly priced pilot', detail: 'Show the free option, monthly price, what the report includes, any deposit minimum and how to cancel. Set a decision threshold before launch. Count eligible people shown the offer and verified first payments.' },
    ] },
    { day: 90, title: 'Decide whether to expand', deliverable: 'A borough launch decision supported by first payments, renewal eligibility and acquisition cost.', steps: [
      { id: 'results', title: 'Check payments and renewals', detail: 'Compare first payments per eligible person offered the plan. Count month-two renewals only among subscribers due to renew. Keep the earlier volunteer tally separate.' },
      { id: 'decision', title: 'Choose the next step for ' + name, detail: 'Compare the results with the threshold you set. Record whether to expand, revise the offer or stop, and which observation would change that decision.' },
    ] },
  ];
  const findings: Finding[] = atlas.financeEvents.filter(event => event.boroughFips === row.borough.fips).map(event => ({
    title: event.title, reading: event.scope, period: event.date + ' · ' + event.venue,
    gap: 'How many volunteers in ' + location + ' would use a stock screen and then pay for a report?',
    action: 'Use the published program to understand the topics people encountered. Recruit your own opt-in sample.',
    source: event.source.title, url: event.source.url,
  }));
  for (const local of finance.localEvidence) {
    findings.push({ title: local.title, reading: local.finding, period: local.period, gap: 'Demand for paid stock screening in ' + location + ' remains unmeasured.',
      action: local.question,
      source: local.sources[0].title, url: local.sources[0].url, relatedSources: local.sources.slice(1) });
  }
  if (borough === 'brooklyn') findings.push(nycArabicFinancialCounseling);
  findings.push({
    title: 'Muslim affiliation in ' + location, reading: affiliation.evidence[0], period: 'PRRI county estimates · 2023',
    gap: affiliation.limit, action: affiliation.question, source: affiliation.sources[1].title, url: affiliation.sources[1].url,
  }, {
    title: nycBankingBarriers.title, reading: nycBankingBarriers.finding, period: nycBankingBarriers.period,
    gap: 'How do prospective users in ' + location + ' distinguish a screening fee from money needed to fund an account?',
    action: nycBankingBarriers.question, source: nycBankingBarriers.sources[0].title, url: nycBankingBarriers.sources[0].url,
  }, {
    title: NYC_CELLULAR_ONLY_LABEL + ' in ' + location, reading: formatNYCCellularOnly(row.households),
    period: NYC_HOUSEHOLD_PERIOD,
    gap: 'Where do volunteers need help when they use their own mobile connection?',
    action: 'Test a text-first demo over cellular data and see whether volunteers can resume after a connection drops.',
    source: NYC_SOURCES.acsBroadband.title, url: NYC_SOURCES.acsBroadband.url,
  });
  const origin = 'https://flowworkshop.vercel.app';
  const tools = [
    { title: 'Compare products and fees', url: guide + '#fi-products' },
    { title: 'Check registration, broker identity and Shariah methodology', url: guide + '#fi-checks' },
    { title: screeningRuleChangeLink.title, url: origin + screeningRuleChangeLink.url },
    { title: 'Check uninvested cash', url: guide + '#' + cashSettings.id },
    { title: 'Run the one-question volunteer test', url: origin + screeningPilotPath(borough) },
    { title: 'Printable interview card in English', url: origin + screeningFieldCardFor(borough).path },
    { title: 'Printable interview card in Bengali', url: origin + screeningFieldCardFor(borough, 'bn').path },
    { title: 'Printable interview card in Arabic', url: origin + screeningFieldCardFor(borough, 'ar').path },
    { title: 'Compare paid pilot results', url: origin + paidPilotRoute(borough).path },
  ];
  const planLinks = [
    'TOOLS FOR THIS PILOT',
    ...tools.map(tool => tool.title + ' · ' + tool.url),
    '',
    'PRIMARY SOURCES',
    ...[screeningSource, ...investingServiceChecks.flatMap(check => check.sources), ...nycBankingBarriers.sources].map(source => source.title + ' · ' + source.url),
  ];
  const sectorDetail = [formatBoroughBrief(borough, 'finance'), '', ...planLinks,
    ...affiliation.localEvidence.flatMap(local => ['', local.title, local.period, local.finding,
      ...local.sources.map(source => source.title + ' · ' + source.url)]),
  ].join('\n');
  return { city: name + ', New York City', industry: 'Halal investing launch plan', phases, findings, tools,
    contextCredits: ['Borough finance map · https://flowworkshop.vercel.app' + atlasPath({ borough, layer: 'finance' })], sectorDetail };
}
