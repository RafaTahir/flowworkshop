import { CITY_BUSINESS } from '../../data/cityBusiness.ts';
import { CITY_MARKET_CONTEXT, marketContextCreditLines } from '../../data/cityMarketContext.ts';
import type { GlobeCity } from '../../data/globeCities';
import { getNYCSectorBrief, formatNYCSectorBrief, NYC_NES_SOURCE, NYC_NES_YEAR, NYC_SOURCES } from '../nyc/index.ts';
import type { ActionStepId } from './planMetadata.ts';
import { boroughInvestingPlansPath } from './boroughInvestingRoute.ts';
import { buyerBriefPath, cityBuyerFinding } from '../resources/procurement.ts';
import { cityLaunchPilots } from '../cities/cityLaunchPilots.ts';

export type Finding = {
  title: string; reading: string; gap: string; action: string; source: string; url: string; period: string;
  relatedSources?: readonly { title: string; url: string }[];
};
type Step = { id: ActionStepId; title: string; detail: string };
export type Phase = { day: number; title: string; deliverable: string; steps: Step[]; buyerEvidence?: Finding };

export function checklistStatus(phases: Phase[], completed: readonly ActionStepId[]) {
  const tasks = phases.flatMap(phase => phase.steps.map(step => ({ ...step, day: phase.day })));
  const done = tasks.filter(step => completed.includes(step.id)).length;
  const days = Math.max(0, ...phases.map(phase => phase.day));
  const overview = `Your download includes a ${tasks.length}-task checklist for the first ${days} days, market evidence and source links.`;
  return { done, total: tasks.length, next: tasks.find(step => !completed.includes(step.id)), days, overview };
}

export function buildActionPlan(city: GlobeCity, industry: string, industryName: string) {
  const ny = city.id === 'new-york';
  const sector = ny && industry !== 'all' ? getNYCSectorBrief(industry) : null;
  const business = CITY_BUSINESS[city.id];
  const context = CITY_MARKET_CONTEXT[city.id];
  const population = context?.facts.find(fact => /population|residents/i.test(fact.label)) ?? context?.facts[0];
  const localRule = business?.facts.find(fact => fact.scope === 'city') ?? business?.facts[0];
  const subject = industry === 'all' ? 'your offer' : industryName.toLowerCase();
  const guidePilot = industry === 'all' ? Object.entries(cityLaunchPilots).find(([id]) => id === city.id)?.[1] : undefined;
  const nySales = context?.facts.find(fact => fact.label === 'Retail sales');
  const findings: Finding[] = [
    { title: 'Demand', reading: sector ? sector.marketReading : ny && nySales ? nySales.value + ' in New York City retail sales in 2022.' : city.tagline,
      gap: 'Which customers in ' + city.name + ' would choose ' + subject + ' and pay for it again?',
      action: sector ? sector.pilot : 'Choose one customer group and document its last purchase, alternative, and actual price.',
      source: ny && nySales ? nySales.sourceLabel : city.sources[0].label, url: ny && nySales ? nySales.sourceUrl : city.sources[0].url,
      period: sector ? 'Sector details and periods appear in the industry evidence below.' : ny && nySales ? nySales.observedPeriod : 'Research starting point' },
    { title: 'Competition', reading: ny ? 'NYC publishes licenses for businesses in activities overseen by Consumer and Worker Protection.' : 'The city guide lists starting points for researching businesses in ' + city.name + '.',
      gap: ny ? 'License counts cover selected activities. Online providers and unlicensed categories need a separate comparison.' : 'A verified competitor set for this offer still needs local research.',
      action: 'Compare three alternatives a customer can use today. Record the offer, full price, service area, and date checked.',
      source: ny ? 'NYC DCWP issued licenses' : city.sources[0].label, url: ny ? NYC_SOURCES.dcwp.url : city.sources[0].url, period: 'Check current offerings before a pilot' },
    { title: 'Regulations', reading: localRule ? localRule.label + ' · ' + localRule.value + '. ' + localRule.detail : city.launchChecklist[2],
      gap: 'Which rules apply to the activity, legal entity, customers, and operating address?',
      action: ny ? 'Use the NYC Business Wizard with the proposed activity and address. Record the responsible agency and deadline.' : business?.launchSteps[0]?.detail ?? city.launchChecklist[2],
      source: localRule?.sourceLabel ?? city.sources[0].label, url: localRule?.sourceUrl ?? city.sources[0].url, period: localRule ? 'Guidance checked ' + localRule.checkedAt : 'Confirm with the responsible agency' },
    { title: 'Demographics', reading: population ? population.label + ' · ' + population.value + '. ' + population.detail : city.launchChecklist[0],
      gap: 'A geographic total alone cannot establish who wants this offer.',
      action: 'Compare the reach of two distribution channels and measure the share of volunteers who match the intended use case.',
      source: population?.sourceLabel ?? city.sources[0].label, url: population?.sourceUrl ?? city.sources[0].url,
      period: population?.observedPeriod ?? 'Local evidence needed' },
  ];
  const phases: Phase[] = [
    { day: 30, title: 'Find the first customers', deliverable: 'A customer profile and a dated comparison of three alternatives.', steps: [
      { id: 'customers', title: 'Talk to potential customers', detail: sector?.demand.text ?? ('Ask prospective customers in ' + city.name + ' about the last time they paid for ' + subject + '. Record who made the decision and what they paid.') },
      { id: 'alternatives', title: 'Compare three alternatives', detail: sector?.competition.text ?? 'Choose three alternatives those customers mentioned. Record the price, terms, and date for each.' },
    ] },
    { day: 60, title: 'Run one small pilot', deliverable: 'A measured trial with a clear success threshold.', steps: [
      { id: 'requirements', title: 'Confirm the pilot requirements', detail: sector?.regulation.text ?? ('Before you test, ask the responsible agency which permissions apply to this activity in ' + city.name + '. Keep the source and the date checked.') },
      { id: 'pilot', title: 'Test one offer',
        detail: guidePilot
          ? guidePilot.action + ' Adapt this to your offer and set a success threshold before testing.'
          : (sector?.pilot ?? 'Try the offer through one opt-in channel and record how many people respond, buy, or decline.') + ' Set the success threshold before you start.' },
    ] },
    { day: 90, title: 'Decide whether to expand', deliverable: 'A written decision with an owner and review date.', steps: [
      { id: 'results', title: 'Review the results',
        detail: guidePilot
          ? guidePilot.measure + ' Compare the results with your threshold.'
          : 'Compare your pilot results with the threshold you set. Record the number who took part, cost per response, and the strongest reason to reconsider.' },
      { id: 'decision', title: 'Choose your next move', detail: 'Choose whether to expand, revise, or stop. Write down why, who owns the decision, and when you will review it.' },
    ] },
  ];
  if (ny && industry === 'all') phases[0].buyerEvidence = cityBuyerFinding;
  if (sector) {
    const sales = sector.taxableSales;
    const amount = sales.amount === null ? 'An amount is unavailable' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(sales.amount);
    findings[0] = {
      title: 'Demand', reading: amount + ' for ' + sales.title + ' in the NYC taxable sales and purchases series.',
      gap: 'This four-digit example covers taxable transactions. Demand for a new offer still needs a customer test.',
      action: sector.demand.text, source: NYC_SOURCES.sales.title, url: NYC_SOURCES.sales.url, period: sales.period + ' · ' + sales.status,
    };
    const establishments = sector.totals.establishments;
    const payrollReading = establishments === null
      ? 'A complete 2025 five-borough payroll establishment count is unavailable.'
      : 'BLS counted ' + establishments.toLocaleString('en-US') + ' establishments across five boroughs in 2025 (' + sector.cohort.toLowerCase() + ').';
    const { rows, totals } = sector.nonemployer;
    const outsideScope = rows.every(row => row.status === 'outside scope');
    const censusCount = rows.filter(row => row.status === 'published').length;
    let censusReading = 'The Census nonemployer series excludes this sector.';
    if (totals.establishments !== null) {
      censusReading = 'Census counted ' + totals.establishments.toLocaleString('en-US') + ' nonemployer establishments across five boroughs in ' + NYC_NES_YEAR + '.';
    } else if (!outsideScope) {
      censusReading = 'The ' + NYC_NES_YEAR + ' Census nonemployer series published ' + censusCount + ' of the five county rows.';
    }
    const competitionSource = outsideScope ? NYC_SOURCES.qcew : NYC_NES_SOURCE;
    findings[1] = { title: 'Competition',
      reading: payrollReading + ' ' + censusReading,
      gap: 'County figures describe overall business activity. Use current service areas, offers and prices to identify who serves the same customers.',
      action: sector.competition.text, source: competitionSource.title, url: competitionSource.url,
      period: outsideScope ? '2025 BLS annual average' : '2025 BLS annual average · ' + NYC_NES_YEAR + ' Census nonemployer activity' };
    const regulator = NYC_SOURCES[sector.regulation.sources[0]];
    findings[2] = { title: 'Regulations', reading: sector.regulation.text, gap: 'Applicability depends on the specific activity, entity and address.',
      action: 'Verify the applicable requirement with ' + regulator.publisher + ' before committing to the pilot.',
      source: regulator.title, url: regulator.url, period: 'Research checked December 3, 2026' };
    findings[3].action = sector.audience.text;
  }
  let sectorDetail = sector ? formatNYCSectorBrief(industry) : '';
  if (sector?.code === '52') {
    sectorDetail += '\n\nHALAL INVESTING LAUNCH PLANS\nChoose a borough for the six-task launch plan and volunteer test.\n'
      + 'https://flowworkshop.vercel.app' + boroughInvestingPlansPath;
  }
  return { city: city.name, industry: industryName, findings, phases, contextCredits: marketContextCreditLines(city.id), sectorDetail };
}

export function formatActionPlan(plan: ReturnType<typeof buildActionPlan>, completed: readonly ActionStepId[] = []) {
  const status = checklistStatus(plan.phases, completed);
  return [
    'FLOW • MARKET-ENTRY ACTION PLAN', plan.city + ' / ' + plan.industry, status.overview, '',
    'CHECKLIST PROGRESS', status.done + ' of ' + status.total + ' tasks complete',
    status.next ? 'Next action by day ' + status.next.day + ': ' + status.next.title : 'All checklist tasks complete.', '',
    ...plan.phases.flatMap(phase => ['DAY ' + phase.day + ' · ' + phase.title,
      ...phase.steps.flatMap(step => [(completed.includes(step.id) ? '[x] ' : '[ ] ') + step.title, '    ' + step.detail]),
      'What you’ll create', phase.deliverable,
      ...(phase.buyerEvidence ? ['', phase.buyerEvidence.title, phase.buyerEvidence.reading, phase.buyerEvidence.period,
        phase.buyerEvidence.gap, phase.buyerEvidence.action, phase.buyerEvidence.source + ' · ' + phase.buyerEvidence.url,
        'Explore City buyers · https://flowworkshop.vercel.app' + buyerBriefPath] : []), '']),
    'MARKET EVIDENCE', '',
    ...plan.findings.flatMap(item => [item.title.toUpperCase(), item.reading, item.period, 'Open question: ' + item.gap, 'Next action: ' + item.action,
      item.source + ' — ' + item.url, ...(item.relatedSources ?? []).map(source => source.title + ' — ' + source.url), '']),
    ...plan.contextCredits, '', plan.sectorDetail,
  ].join('\n').trimEnd() + '\n';
}
