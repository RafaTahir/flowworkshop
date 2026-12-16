import frontages from '../data/earthFrontages.json' with { type: 'json' };
import { destinationView, minRange, tilt, type Destination } from './earthView.ts';

// Project the midpoint of the photographed floors onto the ground along the
// viewing ray. The ordinary camera controls can interrupt this flight too.
export function featuredBuilding(id: Destination) {
  if (!(id in frontages.cities)) return;
  const { name, lat, lng, panel, bearing } = frontages.cities[id as keyof typeof frontages.cities];
  const view = destinationView(id);
  view.bearing = bearing;
  view.range = Math.max(minRange({ lat, lng }), panel[3] * 2.05, panel[3] < 30 ? 135 : 345);
  const angle = Math.PI / 180;
  const offset = Math.tan(tilt(view) * angle) * (Math.max(0, panel[2]) + panel[3]) / 2;
  view.lat = lat + Math.cos(view.bearing * angle) * offset / 111320;
  view.lng = lng + Math.sin(view.bearing * angle) * offset / (111320 * Math.cos(lat * angle));
  view.range = Math.max(view.range, minRange(view));
  return { name, view };
}
