import { atlasPath, type AtlasBoroughId, type AtlasLayer } from './boroughAtlasRoute.ts';
import { boroughInvestingPlanPath } from '../entry/boroughInvestingRoute.ts';
import { baruchMusaffa, baruchScreeningPractice } from './baruchScreeningPractice.ts';
import { affiliationComparison, affiliationLimit } from './boroughAffiliation.ts';
import { brooklynFinancialEducation } from './brooklynFinancialEducation.ts';
import { queensLanguageAccess } from './queensLanguageAccess.ts';
import { statenIslandFinancialEducation } from './statenIslandFinancialEducation.ts';
import { statenIslandInvestHalal } from './statenIslandInvestHalal.ts';
import { schoolFoodExample } from './schoolFoodPurchase.ts';
import { summerHalalMealCount, summerHalalMeals } from './summerHalalMeals.ts';
import {
  financeEventSources, formatNYCCellularOnly, getNYCAtlasBrief, NYC_CELLULAR_ONLY_LABEL, NYC_CELLULAR_ONLY_NOTE,
  NYC_CHECKED_ON, NYC_COUNSELING_SCOPE, NYC_HOUSEHOLD_PERIOD,
  NYC_POPULATION_PERIOD, NYC_QCEW_PERIOD, NYC_SOURCES, type NYCAtlasBrief,
  type NYCMarketActivity, type NYCSource,
} from './index.ts';

type SourceLink = Pick<NYCSource, 'title' | 'url'>;
type LocalEvidence = {
  title: string;
  period: string;
  finding: string;
  question: string;
  sources: readonly SourceLink[];
};
type LayerNote = {
  title: string;
  evidence: readonly string[];
  related?: { title: string; values: readonly string[] };
  limit: string;
  question: string;
  sources: readonly SourceLink[];
  localEvidence?: readonly LocalEvidence[];
};

const number = new Intl.NumberFormat('en-US');
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function amount(value: number | null, unit: string, formatter = number) {
  return value === null ? unit + ' unavailable' : formatter.format(value) + ' ' + unit;
}

function qcewSource(row: NYCMarketActivity): SourceLink {
  return { title: NYC_SOURCES.qcew.title + ' · ' + row.borough.county, url: row.finance.url };
}

const eventVenueSources = new Map([
  ['baruch', NYC_SOURCES.baruchVenue],
  ['usbcci', NYC_SOURCES.usbcciVenue],
  ['queens-museum-bilalian-night', NYC_SOURCES.queensMuseumMap],
]);
const financeResources: Partial<Record<AtlasBoroughId, readonly LocalEvidence[]>> = {
  brooklyn: [brooklynFinancialEducation],
  manhattan: [baruchScreeningPractice, baruchMusaffa],
  'staten-island': [statenIslandInvestHalal, statenIslandFinancialEducation],
};

const notes: Record<AtlasLayer, (row: NYCMarketActivity, atlas: NYCAtlasBrief) => LayerNote> = {
  affiliation({ borough }) {
    return {
      title: 'Muslim affiliation compared with NYC',
      evidence: [`PRRI’s 2023 estimate for adults identifying as Muslim in ${borough.name} was ${affiliationComparison[borough.id].toLowerCase()} the citywide estimate of 3%. Its model uses surveys from 2014 through 2023.`],
      limit: affiliationLimit,
      question: 'When you last looked for a Shariah-screened investment, where did you look first?',
      sources: [NYC_SOURCES.prri, NYC_SOURCES.prriMap],
      localEvidence: borough.id === 'queens' ? [queensLanguageAccess] : [],
    };
  },
  finance(row, atlas) {
    const events = atlas.financeEvents.filter(event => event.boroughFips === row.borough.fips);
    const { establishments, jobs, annualWages } = row.finance;
    return {
      title: 'Islamic finance programs',
      evidence: [
        events.length ? amount(events.length, events.length === 1 ? 'documented program in this atlas' : 'documented programs in this atlas')
          : 'Program coverage remains open in these atlas sources.',
        ...events.map(event => `${event.title} · ${event.date} · ${event.evidenceType}\n${event.venue}\n${event.scope}`),
        'Local finance employers · NAICS 52 · All covered private employers · ' + NYC_QCEW_PERIOD,
        [amount(establishments, 'establishments'), amount(jobs, 'jobs'), amount(annualWages, 'total annual wages in USD', usd)].join(' · '),
      ],
      limit: 'Programs identify where past activity took place. Participant residence and willingness to pay for an investing subscription require separate evidence. General finance and insurance employment covers the whole private NAICS 52 sector.',
      question: row.borough.id === 'brooklyn' ? brooklynFinancialEducation.question
        : 'The last time you checked whether an investment met your standards, what did you use and what did it cost?',
      sources: [
        ...events.flatMap(event => {
          const venue = eventVenueSources.get(event.id);
          const sources = financeEventSources(event);
          return venue ? [...sources, venue] : sources;
        }),
        qcewSource(row),
        NYC_SOURCES.qcewDisclosure,
      ],
      localEvidence: financeResources[row.borough.id],
    };
  },
  households({ households }) {
    const { medianIncome, totalHouseholds, broadbandHouseholds, broadbandPercent } = households;
    return {
      title: 'Household context',
      evidence: [
        NYC_HOUSEHOLD_PERIOD + ' · U.S. Census Bureau · 90% margins of error',
        `Median household income · ${usd.format(medianIncome.estimate)} ±${usd.format(medianIncome.marginOfError)} · 2025 inflation-adjusted USD`,
        `Broadband · ${broadbandPercent.estimate.toFixed(1)}% ±${broadbandPercent.marginOfError.toFixed(1)} percentage points (approximate margin)`,
        `${number.format(broadbandHouseholds.estimate)} ±${number.format(broadbandHouseholds.marginOfError)} households with broadband of ${number.format(totalHouseholds.estimate)} ±${number.format(totalHouseholds.marginOfError)} households`,
        NYC_CELLULAR_ONLY_LABEL + ' · ' + formatNYCCellularOnly(households),
      ],
      limit: 'The broadband share includes cellular data plans and uses all households as its denominator. ' + NYC_CELLULAR_ONLY_NOTE,
      question: 'When you last opened an account online, which device did you use and where, if anywhere, did you need help?',
      sources: [NYC_SOURCES.acsIncome, NYC_SOURCES.acsBroadband, NYC_SOURCES.acsSubscriptionDefinitions, NYC_SOURCES.acsPrecision],
    };
  },
  counseling({ counseling }) {
    return {
      title: 'Financial counseling',
      evidence: [
        'One free financial counseling listing · checked ' + NYC_CHECKED_ON,
        counseling.venue,
        counseling.address,
        counseling.offering,
      ],
      limit: NYC_COUNSELING_SCOPE + ' Use the listing as an example of available support.',
      question: 'Who did you turn to the last time you needed help with a budget or funding an account?',
      sources: [...counseling.sources, NYC_SOURCES.counseling],
    };
  },
  schools({ borough, school }) {
    return {
      title: 'Halal school meals',
      evidence: [
        'One NYC Public Schools menu example · checked ' + NYC_CHECKED_ON,
        school.name + ' · ' + school.address,
        'The published menu listed halal breakfast and lunch options.',
        summerHalalMeals.period,
        summerHalalMealCount(borough.id),
        ...(borough.id === 'queens' ? [summerHalalMeals.queensNote] : []),
      ],
      related: { title: 'Citywide purchasing example', values: [schoolFoodExample.period, schoolFoodExample.reading, schoolFoodExample.action] },
      limit: 'The menu records an offering at one school on the checked date. ' + summerHalalMeals.method + ' ' + summerHalalMeals.limit,
      question: 'What halal certification and weekly delivery volume did you require in your most recent school meal order?',
      sources: [{ title: school.name + ' meal listing', url: school.url }, NYC_SOURCES.meals, ...summerHalalMeals.sources, schoolFoodExample.source],
    };
  },
  restaurants(row) {
    return {
      title: 'Restaurant establishments',
      evidence: [
        'U.S. Bureau of Labor Statistics QCEW · Restaurants and Other Eating Places · NAICS 7225 · Private establishments · ' + NYC_QCEW_PERIOD,
        amount(row.restaurants, 'restaurant establishments'),
      ],
      related: {
        title: 'Related food businesses',
        values: [
          amount(row.cateringGroup, 'special food service establishments · NAICS 7223'),
          amount(row.grocery, 'grocery and convenience establishments · NAICS 4451'),
        ],
      },
      limit: 'This counts covered operating locations. Confirm menus and ordering activity directly before estimating the market for a halal offer.',
      question: 'For your last order of a comparable product, what quantity did your restaurant buy and what did it pay?',
      sources: [qcewSource(row), NYC_SOURCES.qcewDisclosure],
    };
  },
  population({ borough }) {
    return {
      title: 'Borough population',
      evidence: [amount(borough.population, 'residents of all ages') + ' · estimated population on ' + NYC_POPULATION_PERIOD],
      limit: 'The estimate covers all borough residents. A serviceable market also depends on buyer eligibility, travel distance, and purchasing behavior.',
      question: 'Where did you make your last comparable purchase, and how far did you travel to get it?',
      sources: [NYC_SOURCES.population],
    };
  },
};

export function boroughLayerNote(activity: NYCMarketActivity, layer: AtlasLayer, atlas: NYCAtlasBrief) {
  const note = notes[layer](activity, atlas);
  return { ...note, localEvidence: note.localEvidence ?? [] };
}

export function formatBoroughBrief(boroughId: AtlasBoroughId, layer: AtlasLayer): string {
  const atlas = getNYCAtlasBrief();
  const activity = atlas.activity.find(row => row.borough.id === boroughId);
  if (!activity || !Object.prototype.hasOwnProperty.call(notes, layer)) {
    throw new Error('Choose a borough and supported map layer to download a field note.');
  }
  const { borough, religionReport } = activity;
  const note = boroughLayerNote(activity, layer, atlas);
  const sources = new Map(note.sources.map(source => [source.url, source.title]));
  return [
    'FLOW / NYC BOROUGH FIELD NOTE',
    `${borough.name} · ${borough.county} (${borough.fips})`,
    note.title,
    '',
    'EVIDENCE',
    ...note.evidence,
    ...(note.related ? [note.related.title, ...note.related.values] : []),
    '',
    'HOW TO READ IT',
    note.limit,
    '',
    'BUYER RESEARCH QUESTION',
    note.question,
    '',
    'SOURCES',
    'Sources checked ' + NYC_CHECKED_ON,
    ...Array.from(sources, ([url, title]) => `${title} · ${url}`),
    ...note.localEvidence.flatMap(evidence => [
      '', evidence.title, evidence.period, evidence.finding,
      ...evidence.sources.map(source => source.title + ' · ' + source.url),
    ]),
    '',
    'OPTIONAL DEMOGRAPHIC CONTEXT',
    `${religionReport.title} · ${religionReport.url}`,
    religionReport.scope,
    '',
    ...(layer === 'finance' || layer === 'affiliation' ? [
      'OPEN THE BOROUGH INVESTING LAUNCH PLAN',
      new URL(boroughInvestingPlanPath(boroughId), 'https://flowworkshop.vercel.app').href, '',
    ] : []),
    'OPEN THE ATLAS',
    new URL(atlasPath({ borough: boroughId, layer }), 'https://flowworkshop.vercel.app').href,
  ].join('\n');
}
