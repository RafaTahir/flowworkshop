import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';

export const boroughInvestingPlansFragment = 'borough-investing-plans';
export const boroughInvestingPlansPath = '/nyc/investing/launch-plans';
export const boroughInvestingChooser = {
  heading: 'Choose a borough for your investing launch',
  intro: 'Get a downloadable six-task, 90-day halal investing plan with local evidence and a volunteer screening test.',
} as const;

export function boroughInvestingPlanPath(borough: AtlasBoroughId) {
  return boroughInvestingPlansPath + '/' + borough;
}

export function readBoroughInvestingPath(pathname: string): AtlasBoroughId | null {
  const path = pathname.replace(/\/$/, '');
  return boroughGeography.find(({ id }) => boroughInvestingPlanPath(id) === path)?.id ?? null;
}

export function boroughInvestingFilename(borough: AtlasBoroughId) {
  return 'flow-nyc-' + borough + '-halal-investing-plan.txt';
}

export function boroughInvestingDownloadPath(borough: AtlasBoroughId) {
  return boroughInvestingPlansPath + '/' + boroughInvestingFilename(borough);
}
