import { BANGKOK_LAUNCH_RESEARCH } from './bangkokLaunchResearch.ts';
import { MANILA_LAUNCH_RESEARCH } from './manilaLaunchResearch.ts';
import { JAKARTA_LAUNCH_RESEARCH } from './jakartaLaunchResearch.ts';
import { HO_CHI_MINH_LAUNCH_RESEARCH } from './ho-chi-minhLaunchResearch.ts';
import { SINGAPORE_WORK_POLICY_NOTES, type LaunchPolicyNote } from './launchPolicyNotes.ts';
import { NEW_YORK_LAUNCH_ROUTE, NEW_YORK_LAUNCH_SOURCES, NEW_YORK_LAUNCH_RESEARCH_LIMITS } from './newYorkLaunchRoute.ts';
import { SINGAPORE_LAUNCH_ROUTES, SINGAPORE_LAUNCH_SOURCES, SINGAPORE_LAUNCH_RESEARCH_LIMITS } from './singaporeLaunchRoutes.ts';
import { LONDON_LAUNCH_ROUTE, LONDON_LAUNCH_SOURCES, LONDON_LAUNCH_RESEARCH_LIMITS } from './londonLaunchRoute.ts';
import { KUALA_LUMPUR_LAUNCH_ROUTE, KUALA_LUMPUR_LAUNCH_SOURCES, KUALA_LUMPUR_LAUNCH_RESEARCH_LIMITS } from './kualaLumpurLaunchRoute.ts';

export interface LaunchSource {
  readonly title: string;
  readonly agency: string;
  readonly url: string;
  readonly readAt: string;
  readonly verification: 'official-page-content-read';
  readonly supports: string;
  readonly scope?: string;
  readonly policyDates?: readonly { readonly date: string; readonly meaning: string }[];
}
export interface LaunchRoute {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly appliesTo: string;
  readonly outsideScope: string;
  readonly decisionGate: string;
  readonly reviewedAt: string;
  readonly steps: readonly {
    readonly id: string;
    readonly title: string;
    readonly scope?: string;
    readonly action: string;
    readonly finding: string;
    readonly appliesWhen: string;
    readonly evidenceToCollect: string;
    readonly caveat: string;
    readonly sourceIds: readonly string[];
  }[];
}
export interface CityLaunchResearch {
  readonly cityId: string;
  readonly cityName: string;
  readonly routes: readonly LaunchRoute[];
  readonly sources: Readonly<Record<string, LaunchSource>>;
  readonly limits: readonly string[];
  readonly policyNotes?: readonly LaunchPolicyNote[];
}
export const CITY_LAUNCH_RESEARCH: Readonly<Record<string, CityLaunchResearch>> = {
  bangkok: BANGKOK_LAUNCH_RESEARCH,
  manila: MANILA_LAUNCH_RESEARCH,
  jakarta: JAKARTA_LAUNCH_RESEARCH,
  'ho-chi-minh-city': HO_CHI_MINH_LAUNCH_RESEARCH,
  'new-york': { cityId: 'new-york', cityName: 'New York', routes: [NEW_YORK_LAUNCH_ROUTE], sources: NEW_YORK_LAUNCH_SOURCES, limits: NEW_YORK_LAUNCH_RESEARCH_LIMITS },
  london: { cityId: 'london', cityName: 'London', routes: [LONDON_LAUNCH_ROUTE], sources: LONDON_LAUNCH_SOURCES, limits: LONDON_LAUNCH_RESEARCH_LIMITS },
  singapore: { policyNotes: SINGAPORE_WORK_POLICY_NOTES, cityId: 'singapore', cityName: 'Singapore', routes: SINGAPORE_LAUNCH_ROUTES, sources: SINGAPORE_LAUNCH_SOURCES, limits: SINGAPORE_LAUNCH_RESEARCH_LIMITS },
  'kuala-lumpur': { cityId: 'kuala-lumpur', cityName: 'Kuala Lumpur', routes: [KUALA_LUMPUR_LAUNCH_ROUTE], sources: KUALA_LUMPUR_LAUNCH_SOURCES, limits: KUALA_LUMPUR_LAUNCH_RESEARCH_LIMITS },
};

/** No user inputs or implied completions. A portable, source-linked research starting point. */
export function launchRouteText(research: CityLaunchResearch, route: LaunchRoute): string {
  return [
    `FLOW / ${research.cityName.toUpperCase()} / ${route.title.toUpperCase()}`,
    'Research starting point, not a licensing, work-permission or investment decision.',
    `Official sources read ${route.reviewedAt}. A read date is not an effective date or a freshness guarantee.`,
    '', route.summary, `Applies to: ${route.appliesTo}`, `Outside scope: ${route.outsideScope}`,
    `Decision to resolve: ${route.decisionGate}`, '',
    ...(research.policyNotes || []).flatMap(note => [note.title, note.summary, ...note.points, `Caution: ${note.caution}`, ...note.sourceIds.flatMap(id => { const source=research.sources[id]; return [`${source.agency} · ${source.title}: ${source.url} | read ${source.readAt}`, ...(source.scope?[`Source scope: ${source.scope}`]:[]), ...(source.policyDates || []).map(item=>`Source date ${item.date}: ${item.meaning}`)]; }), '']),
    ...route.steps.flatMap((step, index) => [
      `${index + 1}. ${step.title}`, ...(step.scope ? [`Scope: ${step.scope}`] : []),
      `Research action: ${step.action}`, `Official-source finding: ${step.finding}`,
      `Applies when: ${step.appliesWhen}`, `Evidence to collect: ${step.evidenceToCollect}`,
      `Caution: ${step.caveat}`,
      ...step.sourceIds.flatMap(id => {
        const source = research.sources[id];
        return [
          `${source.agency} · ${source.title}: ${source.url} | read ${source.readAt}`,
          ...(source.scope ? [`Source scope: ${source.scope}`] : []),
          ...(source.policyDates || []).map(item => `Source date ${item.date}: ${item.meaning}`),
        ];
      }), '',
    ]),
    'LIMITATIONS', ...research.limits,
  ].join('\n');
}
