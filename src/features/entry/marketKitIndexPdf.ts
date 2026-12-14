import { type MarketRegion, validateMarketRegion } from '../../data/marketRegions.ts';
import { createReportPdf } from '../../lib/reportPdf.ts';
import { cityPilotMeasures } from '../cities/cityPilotMeasures.ts';
import { shortlistMarkets } from './shortlistMarkets.ts';

export function marketKitIndexPdf(region: MarketRegion): Uint8Array {
  validateMarketRegion(region.ids, region.name);
  const cities = shortlistMarkets(region.ids);
  const single = cities.length === 1;
  const pdf = createReportPdf({
    title: region.name + ' market kit',
    subtitle: (single ? '1 city' : cities.length + ' cities') + '    /    From local research to one pilot',
  });

  pdf.heading(single ? '1    Choose where to test in ' + cities[0].name : '1    Pick one city');
  pdf.paragraph('Unzip the kit and read 01 Market brief.pdf. Open 02 Market tracker.xlsx and filter the Opportunities sheet by business type. Use the gold cells to record your decision.');
  pdf.heading('2    Open the folder named for your city');
  pdf.table(['Your next step', 'Read the PDF', 'Work in Excel'], [
    ['Check local demand, prices and rules.', '01 City guide.pdf', '02 City data.xlsx'],
    ['Compare two offers.', '03 Test an offer.pdf', '04 Test results.xlsx'],
    ['Plan the next 90 days and track progress.', '05 Launch plan.pdf', '06 Launch tracker.xlsx'],
  ], [42, 28, 30]);
  pdf.paragraph('For a specific business, open the Opportunities folder. Each brief has a matching Excel tracker for four rounds of testing.');

  pdf.heading('3    Decide whether to repeat the pilot');
  pdf.paragraph('Before you start, agree on the result that would justify a second test. Record what happened and the next step in the market tracker.');
  pdf.caption('Check dates, areas and what each figure measures. Totals in different currencies or covering different customers cannot be compared directly.');

  const links = cities.map(({ name, country, guideUrl }) => ({
    title: name === country ? name : name + ' · ' + country, url: guideUrl,
  }));
  const heading = single ? 'Open the city guide online' : 'Open a city guide online';
  if (cities.length > 5) {
    pdf.pairedLinks(links, heading);
  } else {
    pdf.heading(heading);
    cities.forEach(({ id, focus, opportunity }, i) => pdf.sourceEntry({
      ...links[i], scope: cities.length <= 3 ? opportunity.test : focus + '    /    ' + cityPilotMeasures[id].setup.join('   ·   '),
    }));
  }
  return pdf.finish();
}
