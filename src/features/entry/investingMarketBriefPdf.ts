import { createReportPdf } from '../../lib/reportPdf.ts';
import { screeningOptions } from '../pilot/screeningTally.ts';
import { boroughGeography } from '../nyc/boroughAtlasRoute.ts';
import { readPilotBorough } from '../pilot/screeningPilotRoute.ts';
import {
  forumBenchmarks, ownershipBenchmark, payingCustomers, subscriptionRevenue,
} from './investingBenchmarks.ts';

export function investingMarketBriefPdf(pilotPath: string): Uint8Array {
  const pdf = createReportPdf({
    title: 'Halal investing in New York',
    subtitle: 'NYC market brief · State survey, Manhattan forum and worldwide company figures',
    description: 'Would New Yorkers pay $5 a month for Shariah stock screening reports and alerts? Use these findings to identify potential partners and test the offer locally.',
  });

  pdf.section('Investors and potential partners');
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
  pdf.caption('The forum changed venues. Registrations show interest in the event. Attendance, completed introductions and demand for a retail app remain unknown.');
  pdf.links(forum.sources, false, 'title');

  pdf.section('Musaffa worldwide', undefined, 80);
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

  const borough = readPilotBorough(pilotPath);
  const location = boroughGeography.find(item => item.id === borough)?.name ?? 'NYC';
  pdf.section('Test the offer in ' + location);
  pdf.paragraph('Ask volunteers to pick one option. Track preferences separately from actual purchases.');
  pdf.table(['Choice', 'Description shown to volunteers'],
    screeningOptions.map(option => [option.label, option.detail]), [1, 3]);
  pdf.links([{
    title: 'Open the stock screening test in ' + location,
    url: new URL(pilotPath, 'https://flowworkshop.vercel.app').href,
  }], false, 'title');
  return pdf.finish();
}
