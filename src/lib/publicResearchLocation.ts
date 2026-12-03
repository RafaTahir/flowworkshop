import { investingFilterHref, isInvestingFilter, readAnnualBalance } from '../features/entry/investingFilters';
import { atlasBasePath, atlasPath, readAtlasSelection } from '../features/nyc/boroughAtlasRoute';
import { getNycResearchMetadata } from './nycResearchMetadata';

/** Only these public routes have a corresponding static document on Vercel. */
export function isPublicResearchPath(path: string) {
  return getNycResearchMetadata(path) !== null;
}

export function flowLocation(url: URL) {
  const hasRouteHash = url.hash.startsWith('#/') || url.hash === '#city-directory';
  const path = url.pathname.replace(/\/(?:index\.html)?$/, '');
  const fromFragment = hasRouteHash ? url.hash.slice(1).split('?') : null;
  const destination = fromFragment ? fromFragment[0].replace(/\/$/, '') : path;
  if (isPublicResearchPath(destination)) {
    const params = new URLSearchParams(fromFragment ? fromFragment[1] : url.search);
    const filter = params.get('filter');
    let address = destination;
    if (destination === atlasBasePath) address = atlasPath(readAtlasSelection(params));
    if (destination === '/nyc/investing') {
      address = investingFilterHref(isInvestingFilter(filter) ? filter : 'all', readAnnualBalance(params.get('balance'))).slice(1);
    }
    const anchor = !hasRouteHash && /^#[a-z][\w-]*$/i.test(url.hash) ? url.hash : '';
    return { route: '#' + address, address: address + anchor };
  }
  // Keep access links in the fragment when leaving a public research path.
  if (hasRouteHash && isPublicResearchPath(path)) return { route: url.hash, address: '/' + url.hash };
  return { route: url.hash, address: url.pathname + url.search + url.hash };
}
