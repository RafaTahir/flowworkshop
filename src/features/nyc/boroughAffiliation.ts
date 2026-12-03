import type { AtlasBoroughId } from './boroughAtlasRoute.ts';

// Compare the published county point estimates with PRRI’s rounded city estimate.
export const affiliationComparison = {
  bronx: 'Below',
  brooklyn: 'Above',
  manhattan: 'Below',
  queens: 'Above',
  'staten-island': 'Below',
} as const satisfies Record<AtlasBoroughId, 'Above' | 'Below'>;

export const affiliationSummary = 'Brooklyn and Queens were above PRRI’s 3% citywide estimate of Muslim adult affiliation in 2023. The Bronx, Manhattan and Staten Island were below it.';
export const affiliationLimit = 'The comparison uses rounded model estimates of how adults identify. The published differences have uncertainty. Uptake of an investing service requires a separate customer test.';
