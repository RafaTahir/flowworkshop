import locations from '../../data/splatLocations.json' with { type: 'json' };
import { cityScenes, shibuyaCrossing, type Point } from '../../lib/earthView.ts';

export const passage = { id: 'artillery', name: 'Artillery Passage', city: 'london', lat: 51.51814, lng: -.07738 };
export const shibuya = { id: 'shibuya', name: 'Shibuya Crossing', city: 'tokyo', ...shibuyaCrossing };
export const sites = [passage, shibuya, ...Object.entries(locations).map(([id, location]) => ({ id, ...location }))];
export type Site = typeof passage;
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
export const viewMethod = (site: Site) => site === passage ? '3D scan · Jun 2024' :
  site === shibuya ? 'Aerial photogrammetry · Oct 2014' : 'Photo · Estimated depth';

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
    if (d < radius && (site !== shibuya || d < 165)) { radius = d; best = site; }
  }
  return best;
}
