import { createReportPdf } from '../../lib/reportPdf.ts';
import { boroughInvestingPlansPath } from '../entry/boroughInvestingRoute.ts';
import { affiliationComparison, affiliationLimit } from './boroughAffiliation.ts';
import { atlasBasePath } from './boroughAtlasRoute.ts';
import { boroughLayerNote } from './boroughBrief.ts';
import { summerHalalMeals } from './summerHalalMeals.ts';
import {
  financeEventSources, getNYCAtlasBrief, NYC_CELLULAR_ONLY_NOTE, NYC_CHECKED_ON, NYC_COUNSELING_SCOPE,
  NYC_HOUSEHOLD_NOTE, NYC_HOUSEHOLD_PERIOD, NYC_POPULATION_PERIOD, NYC_QCEW_PERIOD, NYC_SOURCES,
  type NYCHouseholdRow,
} from './index.ts';

const origin = 'https://flowworkshop.vercel.app';
const number = new Intl.NumberFormat('en-US');
const count = (n: number | null) => n == null ? 'Unavailable' : number.format(n);
type Estimate = NYCHouseholdRow['totalHouseholds'];
const interval = (e: Estimate) => count(e.estimate) + ' ± ' + count(e.marginOfError);
const percent = (e: Estimate) => e.estimate.toFixed(1) + '% ± ' + e.marginOfError.toFixed(1);

export function atlasMarketPdf(): Uint8Array {
  const atlas = getNYCAtlasBrief();
  const { activity, financeEvents, religion } = atlas;
  const pdf = createReportPdf({
    title: atlas.title, subtitle: 'New York City · Borough atlas', compactHeader: true,
    description: 'Compare local evidence across five boroughs. Use the program and household data to plan conversations with volunteers about Shariah-compliant investing.',
  });
  const chapters = [
    'Borough overview', 'Investing research', 'Finance programs', 'Households and access',
    'Employment and support', 'Food and grocery', 'Market evidence', 'Methods and sources',
  ];
  pdf.contents(chapters.map(title => ({ title, label: title })));
  const links = (items: readonly { title: string; url: string }[]) => pdf.links(items, false, 'title');

  pdf.section(chapters[0]);
  pdf.paragraph(religion.cityFinding + ' ' + religion.queensFinding);
  pdf.table(['Borough', 'County', 'Residents', 'Muslim adult share vs NYC', 'Finance programs'],
    activity.map(({ borough }) => [
      borough.name, borough.county, count(borough.population), affiliationComparison[borough.id],
      financeEvents.filter(event => event.boroughFips === borough.fips).length,
    ]), [.19, .23, .19, .22, .17]);
  pdf.caption('Population covers all ages on ' + NYC_POPULATION_PERIOD + '. PRRI models adult affiliation. The last column counts Islamic finance programs documented here. A zero means we have no example on file.');
  pdf.paragraph(affiliationLimit);
  links([NYC_SOURCES.prri, NYC_SOURCES.prriMap, NYC_SOURCES.population,
    { title: 'Explore the borough map', url: origin + atlasBasePath }]);

  pdf.section(chapters[1], 'Ask about previous choices and test a paid offer separately. Start with a local example and check whether it applies to the people you interview.', 40);
  links([{ title: 'Choose a borough launch plan', url: origin + boroughInvestingPlansPath },
    { title: 'Compare investing products and fees', url: origin + '/nyc/investing#fi-costs' }]);
  for (const row of activity) {
    for (const layer of ['finance', 'affiliation'] as const) {
      for (const example of boroughLayerNote(row, layer, atlas).localEvidence) {
        pdf.heading(example.title, 68);
        pdf.caption(example.period);
        pdf.paragraph(example.finding);
        pdf.paragraph(example.question);
        links(example.sources);
      }
    }
  }

  pdf.section(chapters[2], 'These examples describe activities at the listed venues. Locations give no information about where attendees live or whether they would buy an investing service.', 66);
  for (const event of financeEvents) {
    const place = atlas.boroughs.find(b => b.fips === event.boroughFips)!;
    pdf.heading(event.title, 49);
    pdf.caption([place.name, event.date, event.format, event.venue].join(' · '));
    pdf.paragraph(event.evidenceType + ' · ' + event.scope);
    links(financeEventSources(event));
  }

  pdf.section(chapters[3], 'U.S. Census Bureau · ' + NYC_HOUSEHOLD_PERIOD + '. All ± values show 90% margins of error. The margins on shares are approximate and expressed in percentage points.', 86);
  pdf.barChart({
    title: 'Households with a cellular plan as their only internet subscription',
    unit: 'Share of all households', scaleMax: 100, valueSuffix: '%',
    points: activity.map(({ borough, households }) => ({
      label: borough.name + '  ±' + households.cellularOnlyPercent.marginOfError.toFixed(1) + ' pp',
      value: Number(households.cellularOnlyPercent.estimate.toFixed(1)),
    })),
  });
  pdf.paragraph(NYC_CELLULAR_ONLY_NOTE);
  pdf.heading('Household income and internet access', 80);
  pdf.caption('Median income in inflation-adjusted 2025 USD. Both subscription shares use all households.');
  pdf.table(['Borough', 'Median income', 'Broadband share', 'Cellular only'],
    activity.map(({ borough, households: h }) =>
      [borough.name, interval(h.medianIncome), percent(h.broadbandPercent), percent(h.cellularOnlyPercent)]),
    [19, 31, 25, 25]);
  pdf.paragraph(NYC_HOUSEHOLD_NOTE);
  pdf.heading('Household counts and 90% margins', 84);
  pdf.table(['Borough and geography ID', 'All households', 'With broadband', 'Cellular only'],
    activity.map(({ borough, households: h }) => [
      borough.name + '\n' + h.geoid, interval(h.totalHouseholds), interval(h.broadbandHouseholds), interval(h.cellularOnlyHouseholds),
    ]), [25, 25, 25, 25]);
  links([NYC_SOURCES.acsIncome, NYC_SOURCES.acsBroadband, NYC_SOURCES.acsPrecision]);

  pdf.section(chapters[4], 'U.S. Bureau of Labor Statistics · Private finance and insurance employers · NAICS 52 · ' + NYC_QCEW_PERIOD, 73);
  pdf.table(['Borough', 'Establishments', 'Jobs', 'Annual wages in USD'],
    activity.map(({ borough, finance }) => [borough.name, count(finance.establishments), count(finance.jobs), count(finance.annualWages)]),
    [21, 22, 19, 38]);
  pdf.caption('These figures cover the entire private finance and insurance sector. They do not measure participation in Islamic finance.');
  links(activity.map(({ borough, finance }) => ({ title: borough.county + ' · BLS industry data (CSV)', url: finance.url })));
  pdf.heading('Free financial counseling', 84);
  pdf.caption(NYC_COUNSELING_SCOPE);
  pdf.table(['Borough', 'Provider and address', 'Service'],
    activity.map(({ borough, counseling }) => [borough.name, counseling.venue + '\n' + counseling.address, counseling.offering]), [18, 36, 46]);
  links([NYC_SOURCES.counseling]);

  pdf.section(chapters[5], 'Private establishments · BLS QCEW · ' + NYC_QCEW_PERIOD + '. Counts cover all businesses in each group. Check halal offerings with individual providers.', 85);
  pdf.table(['Borough', 'Restaurants (7225)', 'Special food services (7223)', 'Grocery and convenience (4451)'],
    activity.map(r => [r.borough.name, count(r.restaurants), count(r.cateringGroup), count(r.grocery)]), [20, 22, 25, 33]);
  pdf.barChart({
    title: summerHalalMeals.title, unit: summerHalalMeals.period,
    points: activity.map(({ borough }) => ({ label: borough.name, value: summerHalalMeals.counts[borough.id] })),
    insight: { display: String(summerHalalMeals.total), label: 'Listed summer halal meal locations across NYC' },
  });
  pdf.caption(summerHalalMeals.queensNote);
  pdf.caption(summerHalalMeals.method + ' ' + summerHalalMeals.limit);
  links(summerHalalMeals.sources);
  pdf.heading('One school menu example per borough', 55);
  for (const { borough, school } of activity) links([{ title: [borough.name, school.name, school.address].join(' · '), url: school.url }]);

  pdf.section(chapters[6], undefined, 50);
  for (const item of atlas.opportunities) {
    pdf.heading(item.title, 42);
    pdf.paragraph(item.body);
    links(item.sources.map(key => NYC_SOURCES[key]));
  }

  pdf.section(chapters[7], 'Source review · ' + NYC_CHECKED_ON, 40);
  pdf.heading('Adult affiliation and congregations', 27);
  pdf.paragraph(religion.methodology);
  pdf.caption(religion.reuse);
  pdf.paragraph(religion.comparison);
  pdf.caption(religion.pewDisclaimer);
  pdf.paragraph(religion.congregations);
  pdf.heading('Where the estimates stop', 32);
  atlas.limitations.forEach(pdf.paragraph);
  pdf.heading('Source directory', 33);
  for (const source of atlas.sources) {
    pdf.sourceEntry({ title: source.title + ' · ' + source.publisher + ' · ' + source.use, url: source.url, scope: source.scope });
  }
  return pdf.finish();
}
