import { createReportPdf } from '../../lib/reportPdf.ts';
import { bankAccessNotes, bankAccessReport, bankAccessSummary } from '../nyc/bankAccess.ts';
import { screeningOptions } from '../pilot/screeningTally.ts';
import { paidPilotRoute } from '../pilot/paidPilotGuide.ts';
import { readPilotBorough } from '../pilot/screeningPilotRoute.ts';
import { boroughMarketEvidence, cellularSource } from './boroughMarketEvidence.ts';
import {
  forumBenchmarks, ownershipBenchmark, payingCustomers, subscriptionRevenue,
} from './investingBenchmarks.ts';

export function investingMarketBriefPdf(pilotPath: string): Uint8Array {
  const borough = readPilotBorough(pilotPath);
  const local = boroughMarketEvidence.find(item => item.id === borough);
  const location = local?.id === 'bronx' ? 'the Bronx' : local?.name ?? 'NYC';
  const pdf = createReportPdf({
    title: 'Halal investing in New York',
    compactHeader: true,
    subtitle: local
      ? local.name + ' market brief · Testing a $5 monthly stock screening plan'
      : 'NYC market brief · Testing a $5 monthly stock screening plan',
  });

  if (local) {
    pdf.heading(local.name + ' · ' + local.period);
    pdf.paragraph(local.finding);
    pdf.caption('Cellular-only internet · 2025 ACS · ' + local.share.toFixed(1) + '% of households (90% margin ±' + local.margin.toFixed(1) + ' percentage points).');
    pdf.caption(bankAccessSummary(borough) + ' Both estimates cover all households, regardless of faith.');
    pdf.paragraph(bankAccessNotes.test);
    pdf.links([local.source, cellularSource, bankAccessReport], false, 'title');
  } else {
    pdf.paragraph('Would New Yorkers pay $5 a month for Shariah stock screening reports and alerts? Use these findings to identify potential partners and test the offer locally.');
    pdf.caption(bankAccessSummary() + ' This estimate covers all households, regardless of faith.');
    pdf.paragraph(bankAccessNotes.test);
    pdf.links([bankAccessReport], false, 'title');
    pdf.section('Investors and potential partners');
  }
  pdf.barChart({
    ...ownershipBenchmark,
    unit: 'Respondents reporting personal or household securities (%) · ' + ownershipBenchmark.period,
  });
  pdf.caption(ownershipBenchmark.note);
  pdf.links(ownershipBenchmark.sources, false, 'title');

  const forum = forumBenchmarks[0];
  pdf.heading(forum.scope);
  pdf.caption('Professional event · ' + forum.period);
  pdf.table(
    ['Organizer records', ...forum.points.map(point => point.label)],
    forumBenchmarks.map(series => [series.title, ...series.points.map(point => point.value)]),
    [3, 1, 1],
  );
  pdf.caption('The venue changed. Attendance, completed introductions and retail app demand remain unknown.');
  pdf.links(forum.sources, false, 'title');

  pdf.section('Competition and a local test', undefined, 80);
  pdf.paragraph('Musaffa reports worldwide totals. Its filings give no breakdown for New York City.');
  pdf.barChart({
    ...subscriptionRevenue,
    unit: subscriptionRevenue.unit + ' · ' + subscriptionRevenue.period,
  });
  pdf.caption(subscriptionRevenue.scope);
  pdf.links(subscriptionRevenue.sources, false, 'title');

  pdf.heading(payingCustomers.title);
  pdf.caption(payingCustomers.scope);
  pdf.table(
    ['SEC filing', payingCustomers.unit],
    payingCustomers.points.map(point => [point.label, 'Over ' + point.value.toLocaleString('en-US')]),
  );
  pdf.caption(payingCustomers.note);
  pdf.links(payingCustomers.sources, false, 'title');

  pdf.heading('Test the offer in ' + location, 56);
  pdf.paragraph((local?.check ?? 'Ask volunteers to pick one option.') + ' Track preferences separately from actual purchases.');
  pdf.table(['Choice', 'Description shown to volunteers'],
    screeningOptions.map(option => [option.label, option.detail]), [1, 3]);
  pdf.links([{
    title: 'Open the stock screening test in ' + location,
    url: new URL(pilotPath, 'https://flowworkshop.vercel.app').href,
  }, {
    title: 'Compare payments and renewals in ' + location + ' · See the Paid pilot folder in the kit',
    url: 'https://flowworkshop.vercel.app' + paidPilotRoute(borough).path,
  }], false, 'title');
  return pdf.finish();
}
