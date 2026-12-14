import { createReportPdf } from '../../lib/reportPdf.ts';
import { boroughInvestingPlanPath } from '../entry/boroughInvestingRoute.ts';
import { atlasLayers, atlasPath, type AtlasBoroughId, type AtlasLayer } from './boroughAtlasRoute.ts';
import { boroughLayerNote } from './boroughBrief.ts';
import { summerHalalMeals } from './summerHalalMeals.ts';
import {
  getNYCAtlasBrief, NYC_CELLULAR_ONLY_LABEL, NYC_CHECKED_ON, NYC_HOUSEHOLD_PERIOD,
  NYC_POPULATION_PERIOD, NYC_QCEW_PERIOD, type NYCHouseholdRow,
} from './index.ts';

const number = new Intl.NumberFormat('en-US');
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function count(value: number | null, formatter = number) {
  return value === null ? 'Unavailable' : formatter.format(value);
}

function estimate(label: string, { estimate, marginOfError }: NYCHouseholdRow['medianIncome'], unit: 'usd' | 'share' | 'count' = 'count') {
  if (unit === 'share') return [label, estimate.toFixed(1) + '%', '±' + marginOfError.toFixed(1) + ' percentage points'];
  const formatter = unit === 'usd' ? usd : number;
  return [label, formatter.format(estimate), '±' + formatter.format(marginOfError)];
}

export function boroughFieldPdf(boroughId: AtlasBoroughId, layer: AtlasLayer): Uint8Array {
  const atlas = getNYCAtlasBrief();
  const row = atlas.activity.find(item => item.borough.id === boroughId);
  if (!row || !atlasLayers.includes(layer)) {
    throw new Error('Choose a borough and supported map layer to download a field note.');
  }
  const { borough, finance, households, counseling, school, religionReport } = row;
  const note = boroughLayerNote(row, layer, atlas);
  const pdf = createReportPdf({
    title: borough.name + ' · ' + note.title,
    subtitle: 'NYC borough field note · ' + borough.county + ' · FIPS ' + borough.fips,
    compactHeader: true,
  });
  pdf.heading('Ask a potential customer');
  pdf.paragraph(note.question);

  switch (layer) {
    case 'finance': {
      const events = atlas.financeEvents.filter(event => event.boroughFips === borough.fips);
      pdf.heading(events.length ? note.evidence[0] : 'No program documented here in the atlas');
      pdf.table(['Program examples', 'Organizer evidence'], events.map(event => [
        [event.title, event.date, event.venue].join('\n'),
        [event.evidenceType, event.scope].join('\n'),
      ]), [2, 3]);
      pdf.caption('All covered private finance and insurance employers · NAICS 52 · ' + NYC_QCEW_PERIOD);
      pdf.table(['Establishments', 'Jobs', 'Total annual wages in USD'], [
        [count(finance.establishments), count(finance.jobs), count(finance.annualWages, usd)],
      ], [3, 2, 4]);
      break;
    }
    case 'households':
      pdf.caption('U.S. Census Bureau · ' + NYC_HOUSEHOLD_PERIOD + ' · Income in 2025 inflation-adjusted USD');
      pdf.table(['Household measure', 'Estimate', '90% margin of error'], [
        estimate('Median household income', households.medianIncome, 'usd'),
        estimate('All households', households.totalHouseholds),
        estimate('Households with broadband', households.broadbandHouseholds),
        estimate('Broadband share', households.broadbandPercent, 'share'),
        estimate('Households with cellular only', households.cellularOnlyHouseholds),
        estimate(NYC_CELLULAR_ONLY_LABEL, households.cellularOnlyPercent, 'share'),
      ], [5, 2, 3.5]);
      pdf.caption('Both shares use all households. Margins for the shares are approximate.');
      break;
    case 'restaurants': {
      const sectors = [
        { label: 'Restaurants and other eating places · 7225', value: row.restaurants },
        { label: 'Special food services · 7223', value: row.cateringGroup },
        { label: 'Grocery and convenience stores · 4451', value: row.grocery },
      ];
      pdf.barChart({
        title: 'Private establishments by NAICS group',
        unit: 'U.S. Bureau of Labor Statistics QCEW · ' + NYC_QCEW_PERIOD,
        points: sectors.flatMap(({ label, value }) => value === null ? [] : [{ label, value }]),
      });
      for (const sector of sectors) if (sector.value === null) pdf.caption(sector.label + ' · Unavailable');
      break;
    }
    case 'schools':
      pdf.caption(summerHalalMeals.period);
      pdf.table(['Borough', 'Listed summer halal meal locations'], [[borough.name, summerHalalMeals.counts[boroughId]]]);
      if (boroughId === 'queens') pdf.caption(summerHalalMeals.queensNote);
      pdf.heading('One NYC Public Schools menu · checked ' + NYC_CHECKED_ON);
      pdf.paragraph(school.name + ' · ' + school.address);
      pdf.caption('The published menu listed halal breakfast and lunch options.');
      break;
    case 'population':
      pdf.table(['Borough', 'Estimate date', 'Residents of all ages'], [
        [borough.name, NYC_POPULATION_PERIOD, count(borough.population)],
      ]);
      break;
    case 'counseling':
      pdf.caption(note.evidence[0]);
      pdf.table(['Listing', 'Details'], [
        ['Provider or host site', counseling.venue],
        ['Address', counseling.address],
        ['Service', counseling.offering],
      ], [1, 3]);
      break;
    case 'affiliation':
      pdf.paragraph(note.evidence[0]);
      pdf.caption(atlas.religion.reuse);
      break;
  }

  pdf.heading('How to read the evidence', 18);
  pdf.paragraph(note.limit);
  if (layer === 'schools' && note.related) {
    const [period, ...details] = note.related.values;
    pdf.section(note.related.title, period, 130);
    details.forEach(pdf.paragraph);
  }
  for (const item of note.localEvidence) {
    pdf.heading(item.title, 36 + item.sources.length * 7);
    pdf.caption(item.period);
    pdf.paragraph(item.finding);
    pdf.links(item.sources, false, 'title');
  }

  const sources = Array.from(new Map(note.sources.map(source => [source.url, source])).values());
  pdf.heading('Sources checked ' + NYC_CHECKED_ON, 46 + sources.length * 7);
  pdf.links(sources, false, 'title');
  pdf.heading('Optional demographic context');
  pdf.caption(religionReport.scope);
  const origin = 'https://flowworkshop.vercel.app';
  const links = [{ title: 'Open this borough map and layer', url: new URL(atlasPath({ borough: boroughId, layer }), origin).href }];
  if (layer === 'finance' || layer === 'affiliation') {
    links.unshift({ title: borough.name + ' · Open the investing launch plan', url: new URL(boroughInvestingPlanPath(boroughId), origin).href });
  }
  pdf.links([religionReport], false, 'title');
  pdf.links(links, false, 'title');
  return pdf.finish();
}
