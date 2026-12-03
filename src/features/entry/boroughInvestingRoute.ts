import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';

export const boroughInvestingPlansFragment = 'borough-investing-plans';
const boroughInvestingPlanBasePath = '/nyc/investing/launch-plans/';

export function boroughInvestingPlanPath(borough: AtlasBoroughId) {
  return boroughInvestingPlanBasePath + borough;
}

export function readBoroughInvestingPath(pathname: string): AtlasBoroughId | null {
  const path = pathname.replace(/\/$/, '');
  return boroughGeography.find(({ id }) => boroughInvestingPlanPath(id) === path)?.id ?? null;
}

export function boroughInvestingFilename(borough: AtlasBoroughId) {
  return 'flow-nyc-' + borough + '-halal-investing-plan.txt';
}

export function boroughInvestingDownloadPath(borough: AtlasBoroughId) {
  return boroughInvestingPlanBasePath + boroughInvestingFilename(borough);
}
