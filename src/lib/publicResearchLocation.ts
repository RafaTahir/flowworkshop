import { investingFilterHref, isInvestingFilter, readAnnualBalance, readInvestingArea } from '../features/entry/investingFilters';
import { entryHref, readPlanBorough } from '../features/entry/planBookmarks';
import { boroughInvestingPlanPath, readBoroughInvestingPath } from '../features/entry/boroughInvestingRoute';
import { atlasBasePath, atlasPath, readAtlasSelection } from '../features/nyc/boroughAtlasRoute';
import { industryMeasurePath, readIndustryMeasure } from '../features/nyc/sectorNames';
import { getNycResearchMetadata } from './nycResearchMetadata';
import { readPilotBorough } from '../features/pilot/screeningPilotRoute';
import { readPaidPilotBorough } from '../features/pilot/paidPilotGuide';
import { cityHubPath, readCityHubPath } from '../data/cityReleases.ts';

/** Only these public routes have a corresponding static document on Vercel. */
export function isPublicResearchPath(path: string) {
  return getNycResearchMetadata(path) !== null;
}

export function savedAtlasPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const [path, query] = value.split('?');
  if (path !== atlasBasePath) return null;
  const canonical = atlasPath(readAtlasSelection(new URLSearchParams(query)));
  return canonical === value ? canonical : null;
}

export function investingPlanBorough(value: unknown) {
  const path = savedAtlasPath(value);
  return path ? readAtlasSelection(new URLSearchParams(path.split('?')[1])).borough : undefined;
}

function boroughInPlanRoute(route: string) {
  const [path, query] = route.split('?');
  if (path !== '#/entry/new-york') return undefined;
  const params = new URLSearchParams(query);
  return readPlanBorough('new-york', params.get('industry') ?? '', params.get('borough'));
}

/** Remember the local evidence that led to an investing guide, pilot or borough plan. */
export function investingAtlasReturn(next: string, previous: string, previousMap: string | null, saved: unknown) {
  const path = next.split('?')[0];
  const map = savedAtlasPath(saved) ?? savedAtlasPath(previous.slice(1)) ?? savedAtlasPath(previousMap);
  const targetBorough = boroughInPlanRoute(next) ?? readPilotBorough(path.slice(1)) ?? readPaidPilotBorough(path.slice(1));
  if (targetBorough) return investingPlanBorough(map) === targetBorough ? map : atlasPath({ borough: targetBorough, layer: 'finance' });
  if (path !== '#/nyc/investing') return null;
  const scope = readInvestingArea(new URLSearchParams(next.split('?')[1]).get('borough'));
  if (scope === 'citywide') return null;
  if (scope) return investingPlanBorough(map) === scope ? map : atlasPath({ borough: scope, layer: 'finance' });
  // Back from a borough choice may restore the original unfiltered history entry.
  if (previous.split('?')[0] === path && readInvestingArea(new URLSearchParams(previous.split('?')[1]).get('borough'))) {
    return savedAtlasPath(saved);
  }
  const previousBorough = boroughInPlanRoute(previous);
  return map ?? (previousBorough ? atlasPath({ borough: previousBorough, layer: 'finance' }) : null);
}

export function flowLocation(url: URL) {
  const hasRouteHash = url.hash.startsWith('#/') || url.hash === '#city-directory';
  const path = url.pathname.replace(/\/(?:index\.html)?$/, '');
  const fromFragment = hasRouteHash ? url.hash.slice(1).split('?') : null;
  const destination = fromFragment ? fromFragment[0].replace(/\/$/, '') : path;
  const params = new URLSearchParams(fromFragment ? fromFragment[1] : url.search);
  const cityHub = readCityHubPath(destination);
  if (cityHub) {
    const address = cityHubPath(cityHub);
    const anchor = !hasRouteHash && /^#[a-z][\w-]*$/i.test(url.hash) ? url.hash : '';
    // Name validation belongs to the lazy city guide. Keep neighbourhood
    // datasets out of the router and ignore all unrelated search parameters.
    const areas = params.getAll('areas');
    const pair = areas.length === 1 && areas[0].length <= 160 &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*--[a-z0-9]+(?:-[a-z0-9]+)*$/.test(areas[0]) ? '?areas=' + areas[0] : '';
    const field = pair && params.get('field') === '1' ? '&field=1' : '';
    return { route: '#' + address, address: address + pair + field + anchor };
  }
  const borough = readBoroughInvestingPath(destination) ?? (fromFragment && destination === '/entry/new-york'
    ? readPlanBorough('new-york', params.get('industry') ?? '', params.get('borough')) : undefined);
  if (borough) {
    const day = params.get('day');
    const phase = day === '30' || day === '60' || day === '90' ? day : null;
    return {
      route: entryHref('new-york', '52', borough) + (phase ? '&day=' + phase : ''),
      address: boroughInvestingPlanPath(borough) + (phase ? '?day=' + phase : ''),
    };
  }
  if (isPublicResearchPath(destination)) {
    const filter = params.get('filter');
    let address = destination;
    if (destination === atlasBasePath) address = atlasPath(readAtlasSelection(params));
    if (destination === '/nyc/industries' || destination.startsWith('/nyc/industries/')) {
      address = industryMeasurePath(destination, readIndustryMeasure(params.get('measure')));
    }
    if (destination === '/nyc/investing') {
      address = investingFilterHref(isInvestingFilter(filter) ? filter : 'all', readAnnualBalance(params.get('balance')),
        readInvestingArea(params.get('borough'))).slice(1);
    }
    const anchor = !hasRouteHash && /^#[a-z][\w-]*$/i.test(url.hash) ? url.hash : '';
    return { route: '#' + address, address: address + anchor };
  }
  // Keep access links in the fragment when leaving a public research path.
  if (hasRouteHash && (isPublicResearchPath(path) || readCityHubPath(path))) return { route: url.hash, address: '/' + url.hash };
  return { route: url.hash, address: url.pathname + url.search + url.hash };
}
