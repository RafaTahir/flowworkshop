import type { GlobeCity } from '../data/globeCities';
import { CITY_BUSINESS } from '../data/cityBusiness';
import { CITY_MARKET_CONTEXT, marketContextCreditLines } from '../data/cityMarketContext';
import { LAUNCH_COVERAGE } from '../data/launchCoverage';
import { cityGuideHref } from './cityGuideRoute';

/** Export public research only. Dates, boundaries and reuse notices travel with it. */
export function cityResearchBrief(city: GlobeCity, createdOn: string, siteUrl: string): string {
  const setup = CITY_BUSINESS[city.id];
  const context = CITY_MARKET_CONTEXT[city.id];
  const launch = LAUNCH_COVERAGE[city.id];
  return [
    `FLOW / ${city.name.toUpperCase()} / BUSINESS RESEARCH BRIEF`,
    `Created ${createdOn}. Source-read dates accompany the observations below.`,
    'A source-read date is not an effective date or a freshness guarantee.',
    '', setup.summary, '', 'SETUP FACTS',
    ...setup.facts.flatMap(fact => [
      `${fact.label}: ${fact.value} [${fact.scope} scope]`, fact.detail,
      `Source: ${fact.sourceLabel} | ${fact.sourceUrl}`, `Read: ${fact.checkedAt}`, '',
    ]),
    'MARKET CONTEXT',
    ...(context?.facts.flatMap(fact => [
      `${fact.label}: ${fact.value} [${fact.scope} scope]`,
      `Observed: ${fact.observedPeriod}`, fact.detail,
      `Source: ${fact.sourceLabel} | ${fact.sourceUrl}`, `Read: ${fact.checkedAt}`, '',
    ]) || ['No quantitative context pack connected.']),
    ...(context ? ['CONTEXT DEFINITIONS & LIMITATIONS', ...context.limitations, ...marketContextCreditLines(city.id)] : []),
    '', 'GENERAL SETUP QUESTIONS',
    ...setup.launchSteps.flatMap((step, index) => [`${index + 1}. ${step.title}`, step.detail, step.sourceUrl, '']),
    ...(launch ? [
      'DEEPER LAUNCH RESEARCH', launch.title, launch.scope,
      `${launch.routes} scoped ${launch.routes === 1 ? 'route' : 'routes'}; ${launch.workstreams} research workstreams. These are not completed permissions.`,
      `Read the full route, official sources, policy dates and limitations: ${new URL(cityGuideHref(city.id, 'Launch path'), siteUrl).href}`,
      'This summary does not reproduce the full route. Its separate research download retains those detailed findings and caveats.', '',
    ] : []),
    'OPEN RESEARCH QUESTIONS', ...city.launchChecklist.map(question => `• ${question}`), '',
    'Limits: selected official guidance, not an exhaustive legal/tax assessment. Filing fees are not total setup costs. Ownership, immigration, premises, permits and sector-specific rules need confirmation. No current hiring quote, rent quote or business-demand forecast is supplied.',
  ].join('\n');
}
