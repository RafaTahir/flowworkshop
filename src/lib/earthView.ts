import { releasedCities } from '../data/cityReleases.ts';
import { globeHomeView } from './globeLandingState.ts';

export type Point = { lat: number; lng: number };
export type EarthView = Point & { range: number; bearing: number; flat: boolean };
export interface CityScene {
  id: string;
  arrival: EarthView;
  bounds: readonly [number, number, number, number] | null;
  landmarks: Record<string, Point>;
  imagery: 'regional' | 'aerial';
  models?: string[];
  credits: string[];
}
export const homeRange = 16_800_000;
export function homeView(): EarthView {
  const { lat, lng } = globeHomeView;
  return { lat, lng, range: homeRange, bearing: 0, flat: false };
}
export const skyline: CityScene = {
  id: 'new-york',
  arrival: { lat: 40.7077, lng: -74.0044, range: 4100, bearing: -39, flat: false },
  bounds: [-74.022, 40.697, -73.985, 40.7215],
  imagery: 'aerial', models: ['/earth/nyc/buildings/tileset.json', '/earth/nyc/bridges/tileset.json'],
  credits: ['/earth/regional/credits.txt', '/earth/nyc/aerial/credits.txt', '/earth/nyc/buildings/credits.txt'],
  landmarks: {
    'One World Trade Center': { lat: 40.7127, lng: -74.0134 },
    'Financial District': { lat: 40.7075, lng: -74.0105 },
    'Brooklyn Bridge': { lat: 40.7061, lng: -73.9969 },
    'Manhattan Bridge': { lat: 40.7075, lng: -73.9903 },
    'East River': { lat: 40.704, lng: -74.001 },
    'Brooklyn Bridge Park': { lat: 40.7016, lng: -73.9974 },
    'The Battery': { lat: 40.703, lng: -74.0169 },
    'Hudson River': { lat: 40.711, lng: -74.021 },
  },
};
export const cityScenes: CityScene[] = releasedCities.map(({ id, lat, lng }) => id === skyline.id ? skyline : {
  id, arrival: { lat, lng, range: 560_000, bearing: 0, flat: true },
  imagery: 'regional', bounds: null, landmarks: {}, credits: ['/earth/regional/credits.txt'],
});
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const wrap = (value: number) => value >= -180 && value < 180 ? value : ((value % 360 + 540) % 360) - 180;
export const ease = (t: number) => t * t * (3 - 2 * t);
export function tilt(view: EarthView) {
  return view.flat ? 0 : 52 * ease(clamp(Math.log(14000 / view.range) / Math.log(5), 0, 1))
    * (.45 + .55 * ease(clamp((view.range - 320) / 850, 0, 1)));
}
export function distanceToPilot({lat, lng}: Point) {
  const [w, s, e, n] = skyline.bounds!;
  return Math.hypot((lng - clamp(lng, w, e)) * 84500, (lat - clamp(lat, s, n)) * 111000);
}
// Limit detail by coverage, never change the geographic point to reach a city.
export function minRange(point: Point) {
  const nearTower = Math.hypot((point.lat - 40.7127) * 111000, (point.lng + 74.0134) * 84500);
  return Math.max(720 - nearTower * .65, Math.min(480000, 320 + distanceToPilot(point) * .94));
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
