import { boroughInvestingChooser, boroughInvestingPlanPath, boroughInvestingPlansPath, readBoroughInvestingPath } from '../features/entry/boroughInvestingRoute.ts';
import { boroughGeography } from '../features/nyc/boroughAtlasRoute.ts';
import { isNYCSectorCode, NYC_SECTOR_NAMES } from '../features/nyc/sectorNames.ts';
import { paidPilotPath, paidPilotRoute, readPaidPilotBorough } from '../features/pilot/paidPilotGuide.ts';
import { readPilotBorough, screeningPilotPath } from '../features/pilot/screeningPilotRoute.ts';
import { buyerBriefPath } from '../features/resources/procurement.ts';

const productionOrigin = 'https://flowworkshop.vercel.app';
const shareImage = productionOrigin + '/cities/nyc-east-river.webp';
const screeningPilotHeading = 'Test a $5 screening subscription';
const paidPilotHeading = 'Compare paid pilots';

export const FLOW_DEFAULT_DESCRIPTION = 'Choose a city on the globe to explore local market evidence, compare industries and download a 90-day entry plan.';

export type NycResearchMetadata = {
  path: string;
  heading: string;
  title: string;
  description: string;
  imagePath?: string;
};

const hubs = [
  {
    path: paidPilotPath,
    heading: paidPilotHeading,
    description: 'Compare first payments, acquisition cost and month-two renewals for two NYC screening pilots. Enter aggregate totals in this tab and download the comparison.',
  },
  {
    path: screeningPilotPath(),
    heading: screeningPilotHeading,
    description: 'Ask NYC volunteers one question about free stock screening and a proposed $5 monthly plan. Collect their choices in this tab and download the totals.',
  },
  {
    path: '/nyc/investing',
    heading: 'Halal investing in New York City',
    description: 'Compare halal investing services available in the United States, with a New York focus on costs, screening methods, and who provides advice or handles trades.',
  },
  {
    path: boroughInvestingPlansPath,
    heading: boroughInvestingChooser.heading,
    description: boroughInvestingChooser.intro,
  },
  {
    path: '/nyc/muslim-markets',
    heading: 'Muslim markets in New York',
    description: 'Explore documented Islamic finance programs, halal school meals, and household context across New York City’s five boroughs.',
  },
  {
    path: '/nyc/industries',
    heading: 'New York City industry research',
    description: 'Choose one of 20 industries to see business activity by borough, check local requirements, and download a brief with a first pilot to try.',
  },
  {
    path: buyerBriefPath,
    heading: 'New York City buyers',
    description: 'Research what NYC agencies buy. Compare fiscal year 2026 awards by category, trace a goods award to an agency, and find published contracts and solicitations.',
  },
] as const;

export function getNycResearchMetadata(route: string): NycResearchMetadata | null {
  const [pathname, query] = route.replace(/^#/, '').split('#', 1)[0].split('?', 2);
  const path = pathname.replace(/\/$/, '');
  const hub = hubs.find(candidate => candidate.path === path);
  if (hub) return { ...hub, title: hub.heading + ' · Flow' };

  const paidBoroughId = readPaidPilotBorough(path);
  const paidBorough = boroughGeography.find(({ id }) => id === paidBoroughId);
  if (paidBorough) {
    const location = paidBorough.id === 'bronx' ? 'the Bronx' : paidBorough.name;
    return {
      path: paidPilotRoute(paidBorough.id).path,
      heading: paidPilotHeading,
      title: paidBorough.name + ' paid pilot comparison · Flow',
      description: `Compare first payments, acquisition cost and month-two renewals using pilot results collected in ${location}. Enter aggregate totals or download a blank worksheet.`,
    };
  }

  const pilotBoroughId = readPilotBorough(path);
  const pilotBorough = boroughGeography.find(({ id }) => id === pilotBoroughId);
  if (pilotBorough) {
    const location = pilotBorough.id === 'bronx' ? 'the Bronx' : pilotBorough.name;
    return {
      path: screeningPilotPath(pilotBorough.id),
      heading: screeningPilotHeading,
      title: pilotBorough.name + ' screening pilot · Flow',
      description: `Ask volunteers interviewed in ${location} one question about free stock screening and a proposed $5 monthly plan. Collect their choices or save the blank field card for offline use.`,
    };
  }

  let boroughId: string | null = readBoroughInvestingPath(pathname);
  if (path === '/entry/new-york') {
    const params = new URLSearchParams(query);
    if (params.get('industry') === '52') boroughId = params.get('borough');
  }
  const borough = boroughGeography.find(({ id }) => id === boroughId);
  if (borough) {
    const heading = borough.name + ' halal investing launch plan';
    return {
      path: boroughInvestingPlanPath(borough.id),
      heading,
      title: heading + ' · Flow',
      description: `Read the 30-, 60-, and 90-day halal investing launch checklist for ${borough.name}. Explore local evidence, test a screening offer, and review pilot results.`,
    };
  }

  const code = /^\/nyc\/industries\/([^/]+)$/.exec(path)?.[1];
  if (!code || !isNYCSectorCode(code)) return null;
  const name = NYC_SECTOR_NAMES[code];
  const heading = name + ' in New York City';
  return {
    path,
    heading,
    title: heading + ' · Flow',
    description: `NYC research for ${name} (NAICS ${code}) with borough business activity, local requirements, and a market-entry pilot.`,
  };
}

type HeadTag = {
  tag: 'meta' | 'link';
  keyAttribute: 'name' | 'property' | 'rel';
  key: string;
  valueAttribute: 'content' | 'href';
  value: string;
};

export function getNycResearchHeadTags(metadata: NycResearchMetadata | null): HeadTag[] {
  const title = metadata?.title ?? '';
  const description = metadata?.description ?? '';
  const canonical = metadata ? productionOrigin + metadata.path : '';
  const image = metadata?.imagePath ? productionOrigin + metadata.imagePath : metadata ? shareImage : '';
  const graph = {
    'og:type': metadata ? 'website' : '',
    'og:site_name': metadata ? 'Flow' : '',
    'og:title': title,
    'og:description': description,
    'og:url': canonical,
    'og:image': image,
  };
  const twitter = {
    'twitter:card': metadata ? 'summary_large_image' : '',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
  };
  return [
    { tag: 'meta', keyAttribute: 'name', key: 'description', valueAttribute: 'content', value: description || FLOW_DEFAULT_DESCRIPTION },
    { tag: 'link', keyAttribute: 'rel', key: 'canonical', valueAttribute: 'href', value: canonical },
    ...Object.entries(graph).map(([key, value]) => ({
      tag: 'meta' as const, keyAttribute: 'property' as const, key, valueAttribute: 'content' as const, value,
    })),
    ...Object.entries(twitter).map(([key, value]) => ({
      tag: 'meta' as const, keyAttribute: 'name' as const, key, valueAttribute: 'content' as const, value,
    })),
  ];
}
