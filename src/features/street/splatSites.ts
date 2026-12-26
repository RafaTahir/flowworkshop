import locations from '../../data/splatLocations.json' with { type: 'json' };
import { cityScenes, shibuyaCrossing, type Point } from '../../lib/earthView.ts';

export const passage = { id: 'artillery', name: 'Artillery Passage', city: 'london', lat: 51.51814, lng: -.07738 };
export const shibuya = { id: 'shibuya', name: 'Shibuya Crossing', city: 'tokyo', ...shibuyaCrossing };
export const sites = [passage, shibuya, ...Object.entries(locations).map(([id, location]) => ({ id, ...location }))];
export type Site = typeof passage;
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
