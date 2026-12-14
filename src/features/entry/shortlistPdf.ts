import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { validateMarketRegion } from '../../data/marketRegions.ts';
import { createReportPdf } from '../../lib/reportPdf.ts';
import { shortlistMarkets, type ShortlistMarket } from './shortlistMarkets.ts';
import { atlasBasePath } from '../nyc/boroughAtlasRoute.ts';

type Report = ReturnType<typeof createReportPdf>;

function directory(pdf: Report, markets: ShortlistMarket[]) {
  pdf.contents(markets.map(({ name, country }) => ({
    title: name, label: name === country ? name : name + ' · ' + country,
  })));
  if (markets.length <= 8) {
    pdf.heading('Markets to explore');
    if (markets.length <= 4) {
      pdf.table(['City and focus', 'What to test'], markets.map(city => [
        city.name + '\n' + city.focus, city.opportunity.hypothesis,
      ]), [34, 66]);
    } else {
      pdf.table(['City', 'Local focus'], markets.map(city => [city.name, city.focus]), [31, 69]);
    }
  }
  pdf.heading('How to read the evidence');
  pdf.table(['Look for', 'What to check'], [
    ['Demand', 'Visits and foot traffic can point to a place to test. Count paying customers separately.'],
    ['Spending', 'Check the currency, dates and area covered. A regional total can include many other purchases.'],
    ['Local test', 'Check competing offers and current prices. Decide how many paid orders would justify a second test.'],
  ], [24, 76]);
}

function marketPage(pdf: Report, city: ShortlistMarket) {
  const { name, demand, spending, rivals, opportunity, guideUrl } = city;
  // Leave room for the full caveats and citations as charts grow from four to eight bars.
  const bars = demand.points.length + spending.points.length;
  for (const [label, series] of [['Demand', demand], ['Spending', spending]] as const) {
    pdf.barChart({
      ...series,
      insight: bars <= 6 && series.points.length === 2 ? series.insight : undefined,
      title: label + ' · ' + series.title,
      unit: [series.unit, series.period, series.scope].join(' · '),
    }, bars >= 5 || city.id === 'new-york');
    pdf.caption(series.note);
  }

  pdf.heading('A local test');
  pdf.caption(opportunity.hypothesis);
  pdf.paragraph(opportunity.test);
  pdf.pairedLinks([
    ...rivals.map(rival => ({ title: rival.name, url: rival.source.url })),
    { title: 'Open the ' + name + ' guide', url: guideUrl },
  ], 'Competing offers and city guide');
  const sources = [...demand.sources, ...spending.sources];
  pdf.pairedLinks(sources.filter((item, i) => sources.findIndex(other => other.url === item.url) === i), 'Chart sources', 3.2);
  if (city.id === 'new-york') {
    pdf.pairedLinks([
      { title: 'Stock screening, pricing and launch checks', url: new URL('/nyc/investing', guideUrl).href },
      { title: 'Muslim markets by borough', url: new URL(atlasBasePath, guideUrl).href },
    ], 'Halal investing in New York', 2.5);
  }
}

export async function buildShortlistPdf(ids: readonly ReleasedCityId[], region?: string): Promise<Uint8Array> {
  if (region !== undefined) validateMarketRegion(ids, region);
  const markets = shortlistMarkets(ids);
  const single = markets.length === 1 ? markets[0] : undefined;
  const header = region !== undefined ? {
    title: region + ' markets',
    subtitle: single ? '1 city · ' + single.name + ', ' + single.country : markets.length + ' cities · Demand, spending and local tests',
  } : single ? {
    title: single.name, subtitle: single.country + ' · Saved city',
  } : {
    title: 'Saved cities', subtitle: markets.length + ' markets · In your saved order',
  };
  const pdf = createReportPdf({
    ...header, compactHeader: true,
    description: single?.focus ?? 'Select a city to see its local market and a first test. Each chart uses its own scale. Select Contents at the foot of any page to return here.',
  });
  if (!single) directory(pdf, markets);
  for (const market of markets) {
    // Reserve the full printable height so a new city always starts on a fresh page.
    if (!single) pdf.section(market.name, market.focus, 220);
    marketPage(pdf, market);
  }
  return pdf.finish();
}
