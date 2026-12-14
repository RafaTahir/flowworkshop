import { createReportPdf } from '../../lib/reportPdf.ts';
import { businessDynamicsHeading, businessDynamicsReading } from './businessDynamicsReading.ts';
import { hasIndustryMeasure } from './industryDownloads.ts';
import { jobsTrendCurrentLabel, jobsTrendHeading, jobsTrendPriorLabel, jobsTrendReading } from './jobsTrend.ts';
import {
  NYC_BOROUGHS, NYC_CELLULAR_ONLY_NOTE, NYC_CHECKED_ON, NYC_HOUSEHOLD_NOTE, NYC_HOUSEHOLD_PERIOD,
  NYC_NES_NOISE, NYC_NES_NOTES, NYC_NES_SOURCE, NYC_NES_YEAR, NYC_QCEW_PERIOD, NYC_SOURCES,
  type NYCHouseholdRow, type NYCSectorBrief,
} from './index.ts';

const number = new Intl.NumberFormat('en-US');
const signed = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' });
const count = (n: number | null) => n === null ? 'Incomplete' : number.format(n);
const money = (n: number | null) => n === null ? 'Incomplete' : '$' + number.format(n);
type Estimate = NYCHouseholdRow['totalHouseholds'];
const interval = (e: Estimate) => count(e.estimate) + ' ±' + count(e.marginOfError);
const percent = (e: Estimate) => e.estimate.toFixed(1) + '% ±' + e.marginOfError.toFixed(1);

const payroll = { title: 'Payroll employers', label: 'Employers' };
const change = { title: jobsTrendHeading, label: 'Job change' };
const businesses = { title: 'Businesses without paid employees', label: 'Nonemployers' };
const locations = { title: businessDynamicsHeading, label: 'Openings' };
const households = { title: 'Household income and internet access', label: 'Households' };
const pilot = { title: 'Test the opportunity', label: 'Demand' };
const competitors = { title: 'Competitors and City contracts', label: 'Competition' };
const references = { title: 'Methods and sources', label: 'Sources' };

export function industryBriefPdf(brief: NYCSectorBrief) {
  const pdf = createReportPdf({
    title: brief.title, subtitle: 'New York City · NAICS ' + brief.code,
    compactHeader: true,
  });
  const { rows, totals, jobsTrend, nonemployer, businessDynamics, certifiedSuppliers, taxableSales } = brief;
  const includeBusinesses = hasIndustryMeasure(brief, 'nonemployers');
  const includeOpenings = hasIndustryMeasure(brief, 'openings');
  pdf.contents([payroll, change, ...(includeBusinesses ? [businesses] : []), ...(includeOpenings ? [locations] : []),
    households, pilot, competitors, references], 'row');
  const links = (items: readonly { title: string; url: string }[]) => pdf.links(items, false, 'title');
  // Keep a whole borough comparison on one page. Where values are withheld, only
  // the table reports their status. The chart never substitutes a zero.
  const chapter = (item: { title: string }, description?: string) => pdf.section(item.title, description, 218);
  pdf.section(payroll.title, brief.cohort + ' · ' + NYC_QCEW_PERIOD + ' · U.S. Bureau of Labor Statistics');
  pdf.barChart({
    title: 'Where employers have locations',
    unit: 'Average number of establishments with payroll. One employer can have several locations.',
    points: rows.flatMap(r => r.establishments === null ? [] : [{ label: r.borough.name, value: r.establishments }]),
    insight: totals.establishments === null ? undefined : { display: count(totals.establishments), label: 'Locations across all five boroughs' },
  });
  pdf.table(['Borough', 'Locations', 'Payroll jobs', 'Annual wages (USD)'], [
    ...rows.map(r => {
      const missing = r.status === 'partly withheld' ? 'Withheld' : 'No row';
      return [r.borough.name, r.establishments === null ? 'No row' : count(r.establishments),
        r.jobs === null ? missing : count(r.jobs), r.annualWages === null ? missing : money(r.annualWages)];
    }),
    ['Five boroughs', count(totals.establishments), count(totals.jobs), money(totals.annualWages)],
  ], [23, 20, 21, 36]);
  pdf.caption('Jobs and locations are annual averages. Wages cover the full year. Each total requires five published values. Charts omit unavailable amounts.');
  links([NYC_SOURCES.qcew]);

  const trend = jobsTrendReading(jobsTrend);
  chapter(change, trend.scope);
  pdf.paragraph(trend.summary);
  pdf.barChart({
    title: 'Jobs gained or lost',
    unit: 'Change in reported jobs over 12 months. Values to the left of zero show a decline.',
    points: jobsTrend.rows.flatMap(r => typeof r.prior === 'number' && typeof r.current === 'number'
      ? [{ label: r.borough, value: r.current - r.prior }] : []),
  });
  pdf.table(['Borough', jobsTrendPriorLabel, jobsTrendCurrentLabel, 'Change in jobs'], [
    ...trend.rows.map(r => [r.borough, r.prior, r.current, r.change]),
    ['Five boroughs', trend.totals.prior, trend.totals.current, trend.totals.change],
  ], [22, 22, 22, 34]);
  pdf.caption(trend.note);
  links(jobsTrend.sources.slice(0, 3));

  if (includeBusinesses) {
    chapter(businesses, 'U.S. Census Bureau · ' + NYC_NES_YEAR + ' · Annual receipts in current USD');
    if (nonemployer.scope) pdf.paragraph(nonemployer.scope);
    const rowName = (fips: string) => NYC_BOROUGHS.find(b => b.fips === fips)!.name;
    pdf.barChart({
      title: 'Businesses by borough',
      unit: 'Businesses reporting receipts without paid employees',
      points: nonemployer.rows.flatMap(r => r.status === 'published' ? [{ label: rowName(r.countyFips), value: r.establishments }] : []),
    });
    pdf.table(['Borough', 'Businesses', 'Annual receipts', 'Receipts noise'], [
      ...nonemployer.rows.map(r => r.status !== 'published' ? [rowName(r.countyFips), 'No row', 'No row', 'Unavailable'] :
        [rowName(r.countyFips), count(r.establishments), money(r.annualReceiptsUsd), NYC_NES_NOISE[r.receiptsNoise]]),
      ['Five boroughs', count(nonemployer.totals.establishments), money(nonemployer.totals.annualReceiptsUsd), ''],
    ], [20, 19, 30, 31]);
    NYC_NES_NOTES.forEach(pdf.caption);
    links([NYC_NES_SOURCE]);
  }

  if (includeOpenings) {
    const dynamics = businessDynamicsReading(businessDynamics);
    const net = (open: number | null, close: number | null) =>
      open === null || close === null ? 'Unavailable' : signed.format(open - close);
    chapter(locations, 'U.S. Census Bureau · ' + businessDynamics.period + ' · Employer locations');
    pdf.paragraph(dynamics.summary);
    pdf.barChart({
      title: 'Net change in employer locations',
      unit: 'Openings minus closings, where both counts are available',
      points: businessDynamics.rows.flatMap(r => r.openings === null || r.closings === null
        ? [] : [{ label: r.borough.name, value: r.openings - r.closings }]),
    });
    pdf.table(['Borough', 'Openings', 'Closings', 'Net change'], [
      ...dynamics.rows.map((r, i) => [r.borough, r.openings, r.closings,
        net(businessDynamics.rows[i].openings, businessDynamics.rows[i].closings)]),
      ['Five boroughs', dynamics.totals.openings, dynamics.totals.closings,
        net(businessDynamics.totals.openings, businessDynamics.totals.closings)],
    ], [21, 28, 28, 23]);
    pdf.caption(businessDynamics.scope);
    businessDynamics.notes.forEach(pdf.caption);
    links(businessDynamics.sources.slice(0, 1));
  }

  chapter(households, 'U.S. Census Bureau · ' + NYC_HOUSEHOLD_PERIOD + ' · All households');
  pdf.caption('Income in inflation-adjusted 2025 USD. The ± ranges give 90% margins of error. Share margins are approximate and expressed in percentage points.');
  pdf.table(['Borough', 'Median income', 'Broadband share', 'Cellular only'],
    brief.households.map(h => [h.borough.name, '$' + interval(h.medianIncome), percent(h.broadbandPercent), percent(h.cellularOnlyPercent)]),
    [20, 30, 25, 25]);
  pdf.paragraph(NYC_HOUSEHOLD_NOTE);
  pdf.heading('Household counts and 90% margins', 83);
  pdf.table(['Borough and ID', 'All households', 'Broadband', 'Cellular only'],
    brief.households.map(h => [h.borough.name + '\n' + h.geoid, interval(h.totalHouseholds),
      interval(h.broadbandHouseholds), interval(h.cellularOnlyHouseholds)]), [29, 24, 24, 23]);
  pdf.caption('Cellular only · ' + NYC_CELLULAR_ONLY_NOTE);
  links([NYC_SOURCES.acsIncome, NYC_SOURCES.acsBroadband, NYC_SOURCES.acsPrecision]);

  chapter(pilot, 'Example · ' + brief.example);
  pdf.heading('Taxable sales and purchases');
  pdf.table(['Selected group', 'Period', 'NYC total (USD)', 'Status'], [
    [taxableSales.title + ' · NAICS ' + taxableSales.code, taxableSales.period, money(taxableSales.amount), taxableSales.status],
  ], [34, 23, 25, 18]);
  pdf.paragraph(brief.marketReading);
  pdf.caption('Only the indicated group in the New York City sales tax jurisdiction is covered. Taxable purchases include use tax transactions. Exempt transactions are excluded.');
  links([NYC_SOURCES.sales, NYC_SOURCES.salesMethods]);
  for (const [label, action] of [
    ['Local demand', brief.demand], ['Customers and buyers', brief.audience], ['Regulation', brief.regulation],
  ] as const) {
    pdf.heading(label, 23);
    pdf.paragraph(action.text);
  }
  pdf.heading('First test', 24);
  pdf.paragraph(brief.pilot);

  chapter(competitors);
  pdf.paragraph(brief.competition.text);
  pdf.heading(certifiedSuppliers.title, 28);
  pdf.paragraph(certifiedSuppliers.coverage);
  pdf.caption(certifiedSuppliers.scope);
  pdf.paragraph(certifiedSuppliers.instructions);
  links([certifiedSuppliers.example, certifiedSuppliers.directory]);
  pdf.caption(certifiedSuppliers.limit);
  pdf.heading('Where to check next', 25);
  const keys = new Set([...brief.demand.sources, ...brief.audience.sources, ...brief.competition.sources,
    ...brief.regulation.sources]);
  links([...keys].map(key => NYC_SOURCES[key]));
  if (brief.code === '52') {
    pdf.heading('Shariah-compliant investing', 24);
    links([
      { title: 'Compare investment products and fees', url: 'https://flowworkshop.vercel.app/nyc/investing#fi-products' },
      { title: 'Explore local programs and evidence by borough', url: 'https://flowworkshop.vercel.app/nyc/muslim-markets' },
    ]);
  }

  chapter(references, 'Sources checked ' + NYC_CHECKED_ON + ' · Select a title to open the original source.');
  if (!includeBusinesses && nonemployer.scope) pdf.paragraph(nonemployer.scope);
  if (!includeOpenings) pdf.paragraph(businessDynamics.scope);
  brief.limitations.forEach(pdf.paragraph);
  pdf.heading('Annual payroll files', 50);
  links(rows.map(({ borough, url }) => ({
    title: borough.name + ' · ' + borough.county + ' (' + borough.fips + ') · 2025 annual CSV', url,
  })));
  pdf.heading('Source directory', 38);
  for (const item of brief.sources) {
    pdf.sourceEntry({ title: item.title + ' · ' + item.publisher + ' · ' + item.use, scope: item.scope, url: item.url });
  }
  return pdf.finish();
}
