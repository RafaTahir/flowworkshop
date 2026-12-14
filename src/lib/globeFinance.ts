import { cityHubPath } from '../data/cityReleases.ts';
import { businessAnchor } from '../features/cities/cityReportSections.ts';
import { atlasBasePath } from '../features/nyc/boroughAtlasRoute.ts';
import { screeningPilotPath } from '../features/pilot/screeningPilotRoute.ts';

export const financeShortcuts = [
  { key: 'research', label: 'Market research', href: '/nyc/investing' },
  { key: 'atlas', label: 'Borough map', href: atlasBasePath },
  { key: 'prices', label: 'Compare prices', href: cityHubPath('new-york') + '#' + businessAnchor('finance') + '-costs' },
  { key: 'pilot', label: 'Try the interview', href: screeningPilotPath() },
] as const;
export type FinanceShortcut = typeof financeShortcuts[number]['key'];
