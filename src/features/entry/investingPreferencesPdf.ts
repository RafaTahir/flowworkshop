import { createReportPdf } from '../../lib/reportPdf.ts';
import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import {
  halalInvestingInterest, preferenceSources, preferenceStudy, productPreferences, topicShares,
} from '../nyc/halalInvestingInterest.ts';
import { screeningPilotPath } from '../pilot/screeningPilotRoute.ts';

export function investingPreferencesPdf(borough?: AtlasBoroughId) {
  const place = boroughGeography.find(row => row.id === borough)?.name ?? 'New York City';
  const pdf = createReportPdf({
    title: preferenceStudy.title, subtitle: place + ' · Customer research', compactHeader: true,
  });
  pdf.barChart({
    title: 'New York State · Three most selected topics',
    unit: 'Share of 39 responses (%) · ' + halalInvestingInterest.period,
    points: topicShares.slice(0, 3), scaleMax: 100,
  });
  pdf.caption('HalalWallet recorded eight topics. These percentages refer to the state, with no city or borough breakdown.');
  for (const group of productPreferences) {
    pdf.barChart({
      title: group.title, unit: 'Sitewide · Answers out of ' + group.total + ' · No state breakdown',
      points: group.points, scaleMax: group.total,
    });
  }
  pdf.caption(preferenceStudy.method + ' ' + preferenceStudy.caution);
  pdf.heading(place + ' · Try this with volunteers');
  pdf.paragraph(preferenceStudy.test);
  pdf.links([{ title: 'Test the $5 price separately in ' + (borough === 'bronx' ? 'the Bronx' : place),
    url: 'https://flowworkshop.vercel.app' + screeningPilotPath(borough) }], false, 'title');
  pdf.caption(preferenceStudy.credit);
  pdf.links(preferenceSources, false, 'title');
  return pdf.finish();
}
