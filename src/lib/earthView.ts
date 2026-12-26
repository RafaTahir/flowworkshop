import { releasedCities } from '../data/cityReleases.ts';
import destinations from '../data/earthDestinations.json' with { type: 'json' };
import frontages from '../data/earthFrontages.json' with { type: 'json' };
import { globeHomeView } from './globeLandingState.ts';

export type Point = { lat: number; lng: number };
export type EarthView = Point & { range: number; bearing: number; flat: boolean };
export interface CityScene {
  id: string;
  arrival: EarthView;
  bounds: readonly [number, number, number, number];
  landmarks: Record<string, Point>;
  imagery: 'satellite' | 'aerial';
  models: string[];
  credits: string[];
}
export const homeRange = 16_800_000;
export type Destination = keyof typeof destinations;
export const boroughStops = ['new-york', 'midtown', 'brooklyn', 'queens', 'bronx', 'staten-island'] as const;
export const districtNames: Record<typeof boroughStops[number], string> = {
  'new-york': 'Lower Manhattan', midtown: 'Midtown Manhattan', brooklyn: 'Brooklyn',
  queens: 'Queens', bronx: 'The Bronx', 'staten-island': 'Staten Island',
};
export function isDestination(id: string): id is Destination {
  return Object.prototype.hasOwnProperty.call(destinations, id);
}
export const destinationCity = (id: Destination) => boroughStops.some(stop => stop === id) ? 'new-york' : id;
export const destinationLabel = (id: Destination) => destinations[id].label;
export function destinationView(id: Destination): EarthView {
  const { lat, lng, range, bearing } = destinations[id];
  return { lat, lng, range, bearing, flat: false };
}
export const pilotBounds = [-74.022, 40.697, -73.985, 40.7215] as const;
const metres = (lat: number) => 111320 * Math.cos(lat * Math.PI / 180);
export const shibuyaCrossing = { lat: 35.65950, lng: 139.70056 };
export function homeView(): EarthView {
  const { lat, lng } = globeHomeView;
  return { lat, lng, range: homeRange, bearing: 0, flat: false };
}
export const skyline: CityScene = {
  id: 'new-york',
  arrival: destinationView('new-york'),
  bounds: [-74.265, 40.487, -73.695, 40.92],
  imagery: 'aerial', models: ['/earth/nyc/buildings/tileset.json', '/earth/nyc/bridges/tileset.json'],
  credits: ['/earth/regional/credits.txt', '/earth/nyc/aerial/credits.txt', '/earth/nyc/buildings/credits.txt',
    '/earth/nyc/bridges/credits.txt', '/earth/boroughs/credits.txt'],
  landmarks: {
    'One World Trade Center': { lat: 40.7127, lng: -74.0134 },
    'Financial District': { lat: 40.7075, lng: -74.0105 },
    'Brooklyn Bridge': { lat: 40.7061, lng: -73.9969 },
    'Manhattan Bridge': { lat: 40.7075, lng: -73.9903 },
    'East River': { lat: 40.704, lng: -74.001 },
    'Brooklyn Bridge Park': { lat: 40.7016, lng: -73.9974 },
    'The Battery': { lat: 40.703, lng: -74.0169 },
    'Hudson River': { lat: 40.711, lng: -74.021 },
    ...Object.fromEntries(boroughStops.slice(1).map(stop => [destinationLabel(stop), destinations[stop]])),
  },
};
export const cityScenes: CityScene[] = releasedCities.map(({ id }) => {
  if (id === skyline.id) return skyline;
  const arrival = destinationView(id);
  const { lat, lng } = arrival;
  const dx = 1550 / metres(lat), dy = 1550 / 111320;
  return {
    id, arrival, bounds: [lng - dx, lat - dy, lng + dx, lat + dy],
    imagery: 'satellite', landmarks: { [destinationLabel(id)]: { lat, lng } },
    models: ['/earth/world-buildings/' + id + '/tileset.json'],
    credits: ['/earth/world-imagery/credits.txt', '/earth/world-buildings/credits.txt',
      '/earth/roof-detail/credits.txt', '/earth/streets/credits.txt'],
  };
});
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const wrap = (value: number) => value >= -180 && value < 180 ? value : ((value % 360 + 540) % 360) - 180;
export const ease = (t: number) => t * t * (3 - 2 * t);
export function tilt(view: EarthView) {
  return view.flat ? 0 : 52 * ease(clamp(Math.log(14000 / view.range) / Math.log(5), 0, 1))
    * (.67 + .33 * ease(clamp((view.range - 320) / 850, 0, 1)));
}
export function distanceToBounds({lat, lng}: Point, [w,s,e,n]: CityScene['bounds']) {
  const x = wrap(lng - (w + e) / 2);
  return Math.hypot(Math.max(0, Math.abs(x) - (e - w) / 2) * metres((n+s)/2),
    (lat - clamp(lat, s, n)) * 111320);
}
export function localScene(point: Point) {
  let scene = skyline;
  let distance = Infinity;
  for (const candidate of cityScenes) {
    const d = distanceToBounds(point, candidate.bounds);
    if (d < distance) { distance = d; scene = candidate; }
  }
  return { scene, distance };
}
// Limit detail by coverage, never change the geographic point to reach a city.
export function minRange(point: Point) {
  const { scene, distance } = localScene(point);
  const minimum = Math.min(480000, 320 + distance * .94);
  // Shibuya is outside the main Tokyo model. Only lower the floor around
  // this small photographed area and blend back to the regional limit.
  if (scene.id === 'tokyo' && distance > 2000) {
    const d = Math.hypot((point.lat - shibuyaCrossing.lat) * 111320,
      (point.lng - shibuyaCrossing.lng) * metres(shibuyaCrossing.lat));
    if (d < 1500) return Math.min(minimum, 280 + Math.max(0, d - 100) * 4.5);
  }
  if (minimum > 1400) return minimum;
  // Allow room to orbit the tallest clusters without flying inside a tower.
  const clearance = scene.id === 'dubai' ? 1350 : scene.id === 'shanghai' ? 1100 :
    scene.id === 'kuala-lumpur' || scene.id === 'toronto' ? 800 : 0;
  const tower = scene === skyline ? skyline.landmarks['One World Trade Center'] : scene.arrival;
  const offset = Math.hypot((point.lat - tower.lat) * 111320, (point.lng - tower.lng) * metres(tower.lat));
  if (scene === skyline) {
    const midtown = distanceToBounds(point, [-74.006, 40.745, -73.967, 40.769]);
    return Math.max(minimum, 720 - offset * .65, 650 - midtown * .65);
  }
  const limit = Math.max(minimum, clearance - Math.max(0, offset - 650) * .7);
  const feature = frontages.cities[scene.id as keyof typeof frontages.cities];
  // Low-rise landmark blocks can be explored closer. Blend back into the
  // district clearance as the user pans away, without moving the anchor.
  if (feature.panel[3] < 30 || scene.id === 'dubai') {
    const distance = Math.hypot((point.lat - feature.lat) * 111320, (point.lng - feature.lng) * metres(feature.lat));
    return Math.min(limit, (scene.id === 'dubai' ? 480 : 120) + distance);
  }
  return limit;
}
export function readEarthView(value: unknown): EarthView | undefined {
  if (!value || typeof value !== 'object') return;
  const { lat, lng, bearing, range, flat } = value as EarthView;
  if (![lat, lng, bearing, range].every(Number.isFinite) || typeof flat !== 'boolean') return;
  const point = { lat: clamp(lat, -89.9, 89.9), lng: wrap(lng) };
  return { ...point, range: clamp(range, minRange(point), 26000000), bearing: wrap(bearing), flat };
}
export function closestCity(point: Point) {
  const rad = Math.PI / 180;
  const score = ({lat, lng}: Point) => Math.sin((lat - point.lat) * rad / 2) ** 2 +
    Math.cos(point.lat * rad) * Math.cos(lat * rad) * Math.sin((lng - point.lng) * rad / 2) ** 2;
  return releasedCities.reduce((best, city) => score(city) < score(best) ? city : best);
}
