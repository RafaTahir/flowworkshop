import { createReportPdf } from '../../lib/reportPdf.ts';
import { bankAccessNotes, bankAccessReport, bankAccessSummary } from '../nyc/bankAccess.ts';
import { screeningOptions } from '../pilot/screeningTally.ts';
import { paidPilotRoute } from '../pilot/paidPilotGuide.ts';
import { readPilotBorough } from '../pilot/screeningPilotRoute.ts';
import { boroughMarketEvidence, cellularSource } from './boroughMarketEvidence.ts';
import {
  forumBenchmarks, marketEvidenceFile, ownershipBenchmark, payingCustomers, subscriptionEconomics, subscriptionLines,
  subscriptionRevenue, subscriptionUsd,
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
    pdf.links([local.source, ...(local.filing ? [local.filing] : []), cellularSource, bankAccessReport], false, 'title');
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
  pdf.heading(subscriptionRevenue.title + ' and costs');
  pdf.caption(subscriptionEconomics.scope + ' · ' + subscriptionRevenue.period);
  pdf.table(
    ['Year · USD', ...subscriptionLines.map(line => line.label)],
    subscriptionEconomics.rows.map(row => [row.year, ...subscriptionLines.map(line => subscriptionUsd(row[line.key]))]),
    [18, 26, 30, 26],
  );
  pdf.caption(subscriptionEconomics.note);

  pdf.heading(payingCustomers.title);
  pdf.caption(payingCustomers.scope + ' · ' + payingCustomers.unit + ' at each SEC filing');
  pdf.table(
    payingCustomers.points.map(point => point.label),
    [payingCustomers.points.map(point => 'Over ' + point.value.toLocaleString('en-US'))],
  );
  pdf.caption(payingCustomers.note);
  pdf.pairedLinks([...subscriptionEconomics.sources, ...payingCustomers.sources], 'Musaffa filings');

  pdf.heading('Test the offer in ' + location, 56);
  pdf.paragraph((local?.check ?? 'Ask volunteers to pick one option.') + ' Track preferences separately from actual purchases.');
  pdf.table(['Choice', 'Description shown to volunteers'],
    screeningOptions.map(option => [option.label, option.detail]), [1, 3]);
  pdf.caption(subscriptionEconomics.test);
  pdf.links([{
    title: 'Download market data with the Pilot expenses tab (Excel)',
    url: new URL(marketEvidenceFile.url, 'https://flowworkshop.vercel.app').href,
  }, {
    title: 'Open the stock screening test in ' + location,
    url: new URL(pilotPath, 'https://flowworkshop.vercel.app').href,
  }, {
    title: 'Compare payments and renewals in ' + location + ' · See the Paid pilot folder in the kit',
    url: 'https://flowworkshop.vercel.app' + paidPilotRoute(borough).path,
  }], false, 'title');
  return pdf.finish();
}
