import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';

export const boroughInvestingPlansFragment = 'borough-investing-plans';
export const boroughInvestingPlansPath = '/nyc/investing/launch-plans';
export const homeInvestingPlanLink = {
  title: 'Get a halal investing launch plan',
  url: boroughInvestingPlansPath,
  description: 'Choose a borough for a 90-day checklist, local evidence and a stock-screening pilot.',
} as const;
export const boroughInvestingChooser = {
  heading: 'Choose a borough for your investing launch',
  intro: 'Get a downloadable six-task, 90-day halal investing plan with local evidence and a volunteer screening test.',
} as const;

export function boroughInvestingPlanPath(borough: AtlasBoroughId) {
  return boroughInvestingPlansPath + '/' + borough;
}

const planFraming = new Set((
  'i we am are would like want please can you get give open show take me us my our to a an the in for ' +
  'build building create start starting launch launching entry business market plan checklist mobile app platform'
).split(' '));

export function spokenBoroughInvestingPlan(text: string): string | null {
  let intent = text.normalize('NFKC').toLowerCase().replace(/\bqueen['’]s\b/g, 'queens')
    .replace(/\b(i|we)['’]d\b/g, '$1 would').replace(/\bi['’]m\b/g, 'i am').replace(/\bwe['’]re\b/g, 'we are')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(?:new york(?: city)?|nyc|the borough of)\b/g, ' ')
    .split(/\s+/).filter(word => word && !planFraming.has(word)).join(' ');
  let borough: AtlasBoroughId | undefined;
  for (const row of boroughGeography) {
    const pattern = new RegExp('\\b' + row.name.toLowerCase() + '\\b');
    if (pattern.test(intent)) {
      if (borough) return null;
      borough = row.id;
      intent = intent.replace(pattern, '').trim();
    }
  }
  if (!/^(halal|islamic|shariah? compliant) (investments?|(?:stock )?(?:investing|trading)|stock screening)$/.test(intent)) return null;
  return borough ? boroughInvestingPlanPath(borough) : boroughInvestingPlansPath;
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
