import { createReportPdf } from '../lib/reportPdf.ts';
import { buildMarketPlanExport, type MarketPlansState } from './marketPlans.ts';

export async function buildMarketPlanPdf(plans: MarketPlansState, selected: readonly string[]): Promise<Uint8Array> {
  const { markets, exportedAt, limitation } = buildMarketPlanExport(plans, selected);
  if (!markets.length) throw new RangeError('Select a market before downloading your plan.');
  const single = markets.length === 1;
  const pdf = createReportPdf({
    title: 'Your market plan',
    subtitle: `${markets.length} selected ${single ? 'market' : 'markets'} · Exported ${exportedAt.slice(0, 10)} UTC`,
    compactHeader: !single,
  });
  if (markets.length > 3) pdf.contents(markets.map(({ country }) => ({ title: country, label: country })), 'row');
  if (!single) pdf.caption(limitation);
  for (const { country, cityResearchStartingPoint, userNextStep, noteEditedAt, sources } of markets) {
    // Keep notes in flowing paragraphs so even a multi-page step stays with its country.
    const note = userNextStep.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/\n{3,}/g, '\n\n').trim();
    const edited = noteEditedAt ? 'Edited ' + noteEditedAt.slice(0, 10) + ' at ' + noteEditedAt.slice(11, 16) + ' UTC' : 'Edit date unknown';
    const city = 'City starting point · ' + cityResearchStartingPoint;
    pdf.section(country, single || !note ? city : city + '   /   Next step · ' + edited, 36);
    if (single) pdf.heading(note ? 'Your next step · ' + edited : 'Your next step');
    pdf.noteParagraph(note || 'No next step saved.');
    const links = [
      { title: 'Business setup · ' + sources.businessSetup.name, url: sources.businessSetup.url },
      { title: 'Country statistics · ' + sources.countryStatistics.name, url: sources.countryStatistics.url },
      { title: 'City and location · ' + sources.cityAndLocation.name, url: sources.cityAndLocation.url },
    ];
    if (single) pdf.heading('Official starting points', 33);
    pdf.links(links, false, single ? 'full' : 'title');
  }
  if (single) {
    pdf.heading('About this plan', 24);
    pdf.caption(limitation);
  }
  return pdf.finish();
}
