import locations from '../../data/splatLocations.json' with { type: 'json' };
import { cityScenes, shibuyaCrossing, type Point } from '../../lib/earthView.ts';

export const passage = { id: 'artillery', name: 'Artillery Passage', city: 'london',
  sourceDate: 'Jun 2024', author: 'David Fletcher', lat: 51.51814, lng: -.07738 };
export const shibuya = { id: 'shibuya', name: 'Shibuya Crossing', city: 'tokyo',
  sourceDate: 'Oct 2014', author: '© PASCO CORPORATION', ...shibuyaCrossing };
export const tower = { id: 'saint-jacques', name: 'Saint-Jacques Tower', city: 'paris',
  sourceDate: 'Published Apr 2019', author: 'percapto', lat: 48.85797, lng: 2.34892 };
export const photoSites = Object.entries(locations).map(([id, location]) => ({ id, ...location }));
export const sites = [passage, shibuya, tower, ...photoSites];
export type Site = typeof passage;
export const hasOrbit = (site: Site) => site === tower || site === shibuya;
const byCity = new Map<string, Site[]>();
for (const site of sites) {
  const group = byCity.get(site.city);
  if (group) group.push(site);
  else byCity.set(site.city, [site]);
}

export const cityViews = (city: string): readonly Site[] => byCity.get(city) ?? [];
export const viewLabel = (city: string) => 'Explore ' + cityViews(city).length + ' landmark views';
// Two licensed photographs of the same towers have separate viewpoints.
export const viewName = (site: Site) => site.id === 'kuala-lumpur-vista' ? site.name + ' at dusk' : site.name;
export const viewKind = (site: Site) => site === passage ? '3D scan' :
  site === shibuya ? 'Aerial photogrammetry' : site === tower ? 'Ground photogrammetry' : 'Photo · Estimated depth';
export const viewMethod = (site: Site) => viewKind(site) + ' · ' + site.sourceDate;
export const viewCredit = (site: Site) => site === passage ? '3D scan · David Fletcher, 2024' :
  viewMethod(site) + (hasOrbit(site) ? ' · ' + site.author : '');
export const viewSource = (site: Site) =>
  (site === passage || hasOrbit(site) ? '/earth/credits.html#' : '/earth/scans/credits.html#') + site.id;

const centres = cityScenes.map(scene => ({
  ...scene.arrival, site: sites.find(s => s.id === (scene.id === 'london' ? 'tower-bridge' :
    scene.id === 'new-york' ? 'lower-manhattan' : scene.id))!,
}));

export function metresApart(a: Point, b: Point) {
  const dy = (a.lat - b.lat) * 111320;
  if (Math.abs(dy) > 30000) return Infinity;
  return Math.hypot(dy, (a.lng - b.lng) * 111320 * Math.cos(a.lat * Math.PI / 180));
}

// An arrival is a district introduction. A small target at its centre
// continues to the named featured view. Everywhere else require proximity
// to the actual landmark. Never redirect open country to the nearest city.
export function siteAt(point: Point): Site | undefined {
  for (const centre of centres) {
    if (metresApart(centre, point) < 115) return centre.site;
  }
  let best: Site | undefined;
  let radius = 245;
  for (const site of sites) {
    const d = metresApart(site, point);
    const reach = site === shibuya ? 165 : site === tower ? 95 : 245;
    if (d < radius && d < reach) { radius = d; best = site; }
  }
  return best;
}
