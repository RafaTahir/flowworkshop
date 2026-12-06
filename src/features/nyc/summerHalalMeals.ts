import type { AtlasBoroughId } from './boroughAtlasRoute.ts';
import type { NYCSource } from './sources.ts';

export const summerHalalMealsFragment = 'summer-halal-meal-locations';

const counts: Readonly<Record<AtlasBoroughId, number>> = {
  bronx: 6,
  brooklyn: 8,
  manhattan: 6,
  queens: 8,
  'staten-island': 2,
};

const sources = [
  {
    id: 'nycps-2026-summer-halal-locations',
    title: 'NYC Public Schools · 2026 summer halal meal locations',
    url: 'https://pwsblobprd.schools.nyc/prd-pws/docs/default-source/school-menus/summer2024halal.pdf#page=1',
    publisher: 'NYC Public Schools Office of Food & Nutrition Services',
    use: 'Data',
    scope: 'One published roster with a 2026 heading. Lists the borough and address of each summer halal meal location.',
  },
  {
    id: 'nycps-2026-summer-meals-window',
    title: 'NYC Public Schools · 2026 summer meal dates',
    url: 'https://www.schools.nyc.gov/school-life/summer-101',
    publisher: 'NYC Public Schools',
    use: 'Reference',
    scope: 'The 2026 general summer meal program ran June 29 through September 4. Each location could have a shorter schedule.',
  },
] as const satisfies readonly NYCSource[];

export const summerHalalMeals = {
  title: 'Summer halal meal locations',
  period: 'June 29–September 4, 2026 · General summer meal program window',
  counts,
  total: Object.values(counts).reduce((total, count) => total + count, 0),
  method: 'Flow counted distinct addresses in the NYC Public Schools summer halal meal roster, grouped by the borough on each row.',
  limit: 'The roster describes historical service locations. Meal uptake, order sizes and participants’ religious affiliation require separate evidence.',
  queensNote: 'One Queens location was listed only through August 21, 2026.',
  supplierCheck: 'Use the summer roster to compare delivery areas. Confirm current distributor requirements, service dates and order volumes before quoting a route.',
  sources,
} as const;

export function summerHalalMealCount(borough: AtlasBoroughId): string {
  const count = summerHalalMeals.counts[borough];
  return `${count} listed summer halal meal ${count === 1 ? 'location' : 'locations'}`;
}
