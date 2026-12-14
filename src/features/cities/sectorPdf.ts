import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { createReportPdf } from '../../lib/reportPdf.ts';
import { businessLabel, type Business } from './businessCatalog.ts';
import { cityHubPriorityEvidence } from './cityHubPresentation.ts';
import { buildBusinessPdf } from './cityReportPdf.ts';
import { sectorMarkets } from './sectorMarkets.ts';

export function buildSectorPdf(business: Business, ids: readonly ReleasedCityId[]): Uint8Array {
  const markets = sectorMarkets(business, ids);
  const count = markets.length;
  if (count === 1) return buildBusinessPdf(markets[0].id, business);

  const pdf = createReportPdf({
    title: businessLabel(business) + ' opportunities',
    subtitle: count + ' cities · One local test per city',
    compactHeader: (count > 2 && count <= 8) || count > 16,
    description: 'Choose a city to see the offer, local evidence and first test. Select a publisher to check the source or use Contents to return here.',
  });
  pdf.contents(markets.map(({ name, country }) => ({
    title: name, label: name === country ? name : name + ' · ' + country,
  })));

  if (count <= 4) {
    pdf.heading('Offers to explore');
    pdf.table(['City and offer', 'Where to start'], markets.map(({ name, priority }) =>
      [name + '\n' + priority.title, priority.scope]), [39, 61]);
  } else if (count <= 8) {
    pdf.heading('Offers to explore');
    pdf.table(['City', 'Local offer'], markets.map(({ name, priority }) => [name, priority.title]), [30, 70]);
  }

  const test = business === 'retail'
    ? 'Try one product range. Count paid baskets, returns and margin after stock, staffing and venue costs.'
    : business === 'food-service'
      ? 'Try one menu at a fixed time. Count paid portions, repeat orders and waste, then check margin per meal.'
      : 'Try one task with a willing business. Compare time and errors before and after, then ask for a paid trial.';
  pdf.heading('How to compare the offers');
  pdf.table(['Check', 'What to look for'], [
    ['Demand', 'Match the dates, area and audience. A citywide total cannot tell you how many customers would buy one offer.'],
    ['Competition', 'Compare the same product or service, quantity and sales channel. Verify each published price with the seller.'],
    ['Costs and rules', 'Keep costs in local currency and check the billing period. Confirm permissions for the operator and location.'],
    ['First test', test],
  ], [24, 76]);

  for (const [i, { name, priority, url }] of markets.entries()) {
    const brief = { ...priority, title: name + ' · ' + priority.title, rows: cityHubPriorityEvidence(priority) };
    if (!pdf.businessPage(brief, i + 1, count, { title: name, url })) {
      throw new RangeError('Business brief exceeds one page for ' + name);
    }
  }
  return pdf.finish();
}
